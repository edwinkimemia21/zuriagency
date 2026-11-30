import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { approveProductCommission, cancelProductCommission, createProductCommission } from "@/lib/product-commission";

const ALLOWED = ["pending", "paid", "confirmed", "shipped", "delivered", "cancelled"] as const;

// Forward flow is strictly payment-first: only M-Pesa-paid orders move
// beyond pending, so unpaid orders can never release commission.
const NEXT_FROM: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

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

    if (status !== order.status && !NEXT_FROM[order.status]?.includes(status)) {
      return NextResponse.json(
        {
          error:
            order.status === "pending"
              ? "Only M-Pesa-paid orders can move forward. Verify payment, mark Paid, then continue."
              : `Cannot move order from ${order.status} to ${status}.`,
        },
        { status: 400 }
      );
    }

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
      // Manual "Paid" = admin verified the M-Pesa receipt: create the
      // promoter commission now (idempotent; callback path does the same).
      if (status === "paid") await createProductCommission(id);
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
