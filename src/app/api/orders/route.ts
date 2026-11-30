import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getDeliveryFee, getShopSettings, generateOrderNumber } from "@/lib/shop";
import { stkPush, normalizePhone, isValidKenyanPhone } from "@/services/mpesa";

type OrderItemInput = { productId: string; quantity: number };

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      items,
      buyerName,
      buyerPhone,
      buyerCounty,
      buyerTown,
      deliveryAddress,
      paymentMethod,
      referralCode,
    } = body as {
      items: OrderItemInput[];
      buyerName: string;
      buyerPhone: string;
      buyerCounty?: string;
      buyerTown?: string;
      deliveryAddress?: string;
      paymentMethod?: string;
      referralCode?: string;
    };

    if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
      return NextResponse.json({ error: "Add at least one product to order" }, { status: 400 });
    }
    if (!buyerName || buyerName.trim().length < 2) {
      return NextResponse.json({ error: "Enter your full name" }, { status: 400 });
    }
    if (!buyerPhone || !isValidKenyanPhone(buyerPhone)) {
      return NextResponse.json({ error: "Enter a valid M-Pesa phone (07XX / 01XX)" }, { status: 400 });
    }

    const method = paymentMethod === "cod" ? "cod" : "mpesa";

    const productIds = [...new Set(items.map((i) => i.productId))];
    const products = await db.product.findMany({ where: { id: { in: productIds }, isActive: true } });
    if (products.length !== productIds.length) {
      return NextResponse.json({ error: "One or more products are unavailable" }, { status: 400 });
    }
    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of items) {
      const qty = Math.floor(Number(item.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 10) {
        return NextResponse.json({ error: "Quantity must be 1-10 per product" }, { status: 400 });
      }
      const p = productMap.get(item.productId);
      if (!p) return NextResponse.json({ error: "Product not found" }, { status: 400 });
      if (p.stock < qty) {
        return NextResponse.json({ error: `${p.name} is out of stock (only ${p.stock} left)` }, { status: 400 });
      }
    }

    const settings = await getShopSettings();
    if (!settings.shopEnabled) {
      return NextResponse.json({ error: "Shop is temporarily closed" }, { status: 503 });
    }

    const normalizedPhone = normalizePhone(buyerPhone);
    const session = await auth().catch(() => null);
    const buyerUserId = (session?.user as { id?: string } | undefined)?.id ?? null;

    // Resolve promoter
    let referrerId: string | null = null;
    let cleanReferralCode: string | null = null;
    if (referralCode && typeof referralCode === "string" && referralCode.trim()) {
      const code = referralCode.trim().toUpperCase();
      const referrer = await db.user.findUnique({ where: { referralCode: code } });
      // Prevent self-commission
      if (referrer && referrer.status === "active" && referrer.id !== buyerUserId) {
        referrerId = referrer.id;
        cleanReferralCode = code;
      }
    }

    let subtotal = 0;
    let commissionTotal = 0;
    const itemRows = items.map((item) => {
      const p = productMap.get(item.productId)!;
      const qty = Math.floor(Number(item.quantity));
      const rate = p.commissionRate > 0 && p.commissionRate < 1 ? p.commissionRate : settings.defaultCommissionRate;
      subtotal += p.price * qty;
      if (referrerId) commissionTotal += p.price * qty * rate;
      return {
        productId: p.id,
        quantity: qty,
        priceAtPurchase: p.price,
        commissionRateAtPurchase: rate,
        productName: p.name,
      };
    });

    const deliveryFee = getDeliveryFee(buyerCounty, settings.nairobiFee, settings.upcountryFee);
    const total = subtotal + deliveryFee;
    const orderNumber = generateOrderNumber();

    // Create order + items + decrement stock
    const order = await db.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          buyerName: buyerName.trim().slice(0, 80),
          buyerPhone: normalizedPhone,
          buyerCounty: (buyerCounty || "").slice(0, 60) || null,
          buyerTown: (buyerTown || "").slice(0, 60) || null,
          deliveryAddress: (deliveryAddress || "").slice(0, 300) || null,
          buyerUserId,
          referralCode: cleanReferralCode,
          referrerId,
          subtotal,
          deliveryFee,
          total,
          status: "pending",
          paymentMethod: method,
          commissionAmount: referrerId ? Math.round(commissionTotal * 100) / 100 : 0,
          commissionStatus: referrerId ? "pending" : "none",
        },
      });
      for (const row of itemRows) {
        await tx.orderItem.create({ data: { ...row, orderId: created.id } });
        await tx.product.update({
          where: { id: row.productId },
          data: { stock: { decrement: row.quantity } },
        });
      }
      return created;
    });

    // Create promoter commission (pending until delivered)
    let commissionId: string | null = null;
    if (referrerId && commissionTotal > 0) {
      const commission = await db.commission.create({
        data: {
          userId: referrerId,
          amount: Math.round(commissionTotal * 100) / 100,
          type: "product_sale",
          status: "pending",
          description: `Product sale commission - Order ${orderNumber} (pending delivery)`,
        },
      });
      commissionId = commission.id;
      await db.transaction.create({
        data: {
          userId: referrerId,
          type: "product_commission",
          amount: commission.amount,
          status: "pending",
          reference: `PRD-${commission.id}`,
          description: `Shop commission - Order ${orderNumber} - KES ${commission.amount.toFixed(2)}`,
        },
      });
      await db.order.update({
        where: { id: order.id },
        data: { commissionId },
      });
    }

    // M-Pesa STK push for mpesa orders
    let checkoutRequestId: string | null = null;
    let stkMessage: string | null = null;
    if (method === "mpesa") {
      const stk = await stkPush(normalizedPhone, Math.round(total), orderNumber.replace("-", "").slice(0, 12));
      if (stk.success && stk.checkoutRequestId) {
        checkoutRequestId = stk.checkoutRequestId;
        await db.order.update({
          where: { id: order.id },
          data: { checkoutRequestId, paymentRef: stk.merchantRequestId || null },
        });
        await db.mpesaTransaction.create({
          data: {
            userId: buyerUserId,
            phone: normalizedPhone,
            amount: Math.round(total),
            reference: `SHOP-${orderNumber}`,
            merchantRequestId: stk.merchantRequestId || null,
            checkoutRequestId,
            status: "pending",
            type: "shop_order",
            metadata: JSON.stringify({ orderId: order.id, orderNumber }),
          },
        });
        stkMessage = stk.responseDescription || "STK push sent to your phone";
      } else {
        // Keep order as pending; buyer can retry with COD or STK
        stkMessage = stk.error || "Could not send M-Pesa prompt";
      }
    }

    return NextResponse.json({
      order: {
        id: order.id,
        orderNumber,
        total,
        subtotal,
        deliveryFee,
        status: order.status,
        paymentMethod: method,
        checkoutRequestId,
      },
      commission: referrerId
        ? { promoter: true, amount: Math.round(commissionTotal * 100) / 100 }
        : { promoter: false, amount: 0 },
      stkMessage,
    });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const view = searchParams.get("view"); // "promoted" | "purchased"

    if (view === "promoted") {
      const orders = await db.order.findMany({
        where: { referrerId: userId },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { items: true },
      });
      const agg = await db.order.aggregate({
        where: { referrerId: userId, status: { not: "cancelled" } },
        _sum: { commissionAmount: true, total: true },
      });
      return NextResponse.json({
        orders,
        totals: {
          salesVolume: agg._sum.total || 0,
          commissionEarned: agg._sum.commissionAmount || 0,
          salesCount: orders.length,
        },
      });
    }

    const orders = await db.order.findMany({
      where: { buyerUserId: userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { items: true },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Orders GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
