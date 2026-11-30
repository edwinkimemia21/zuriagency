import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { approveProductCommission, cancelProductCommission } from "@/lib/product-commission";

const ALLOWED = ["pending", "paid", "confirmed", "shipped", "delivered", "cancelled"] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const { id } = await params;
    const body = await request.json();
    const status = String(body.status || "");
    if (!ALLOWED.includes(status as (typeof ALLOWED)[number])) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const order = await db.order.findUnique({ where: { id } });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    // Restore stock on cancel
    if (status === "cancelled" && order.status !== "cancelled") {
      const items = await db.orderItem.findMany({ where: { orderId: id } });
      await db.$transaction([
        ...items.map((it) =>
          db.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } })
        ),
        db.order.update({ where: { id }, data: { status } }),
      ]);
      await cancelProductCommission(id);
    } else {
      await db.order.update({ where: { id }, data: { status } });
      if (status === "delivered") await approveProductCommission(id);
    }

    const updated = await db.order.findUnique({
      where: { id },
      include: { items: true, referrer: { select: { name: true, phone: true } } },
    });
    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("Admin order update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
