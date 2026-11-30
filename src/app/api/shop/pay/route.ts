import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { stkPush, normalizePhone } from "@/services/mpesa";

/**
 * Resend the M-Pesa STK push for a pending shop order (prompt expired,
 * phone was off, buyer entered wrong PIN, ...). Ownership is verified by
 * matching the buyer phone number.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderNumber = String(body.orderNumber || "").trim().toUpperCase();
    const phone = normalizePhone(String(body.phone || ""));

    if (!orderNumber) {
      return NextResponse.json({ error: "Order number is required" }, { status: 400 });
    }
    if (!/^254[17]\d{8}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid M-Pesa phone" }, { status: 400 });
    }

    const order = await db.order.findUnique({ where: { orderNumber } });
    if (!order || !order.buyerPhone.endsWith(phone.slice(-9))) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.status !== "pending") {
      return NextResponse.json(
        { error: `Order is already ${order.status}. No payment needed.` },
        { status: 400 }
      );
    }

    const stk = await stkPush(phone, Math.round(order.total), orderNumber.replace("-", "").slice(0, 12));
    if (!stk.success || !stk.checkoutRequestId) {
      return NextResponse.json(
        { error: stk.error || "Could not send M-Pesa prompt. Try again." },
        { status: 502 }
      );
    }

    await db.order.update({
      where: { id: order.id },
      data: { checkoutRequestId: stk.checkoutRequestId, paymentRef: stk.merchantRequestId || order.paymentRef },
    });
    await db.mpesaTransaction.create({
      data: {
        phone,
        amount: Math.round(order.total),
        reference: `SHOP-${orderNumber}-${Date.now().toString().slice(-4)}`,
        merchantRequestId: stk.merchantRequestId || null,
        checkoutRequestId: stk.checkoutRequestId,
        status: "pending",
        type: "shop_order",
        metadata: JSON.stringify({ orderId: order.id, orderNumber }),
      },
    });

    return NextResponse.json({
      checkoutRequestId: stk.checkoutRequestId,
      message: stk.responseDescription || "STK push sent to your phone",
    });
  } catch (error) {
    console.error("Shop pay retry error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
