import { db } from "@/lib/db";

/**
 * Approve product commission when order is delivered.
 * Called from admin order status update.
 */
export async function approveProductCommission(orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
  });
  if (!order) return null;
  if (!order.referrerId || !order.commissionId) return null;
  if (order.commissionStatus === "approved" || order.commissionStatus === "paid") return null;

  await db.$transaction(async (tx) => {
    await tx.commission.update({
      where: { id: order.commissionId as string },
      data: { status: "pending", description: `Product sale commission - Order ${order.orderNumber} (delivered)` },
    });
    await tx.transaction.updateMany({
      where: { reference: `PRD-${order.commissionId}` },
      data: { status: "pending", description: `Product commission - Order ${order.orderNumber} approved` },
    });
    await tx.order.update({
      where: { id: orderId },
      data: { commissionStatus: "approved" },
    });
  });
}

export async function cancelProductCommission(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || !order.commissionId) return null;
  if (order.commissionStatus === "cancelled" || order.commissionStatus === "none") return null;

  await db.$transaction(async (tx) => {
    await tx.commission.updateMany({
      where: { id: order.commissionId as string },
      data: { status: "cancelled" },
    });
    await tx.transaction.updateMany({
      where: { reference: `PRD-${order.commissionId}` },
      data: { status: "cancelled" },
    });
    await tx.order.update({
      where: { id: orderId },
      data: { commissionStatus: "cancelled", commissionAmount: 0 },
    });
  });
}
