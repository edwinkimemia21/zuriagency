import { db } from "@/lib/db";

/** Order statuses that prove M-Pesa payment was received. */
export const PAID_ORDER_STATUSES = ["paid", "confirmed", "shipped", "delivered"] as const;

/**
 * Create the promoter's product commission when payment is confirmed.
 * Idempotent: safe to call on every pending -> paid transition (callback,
 * status poll, or manual admin verification).
 */
export async function createProductCommission(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return null;
  if (!order.referrerId || !order.commissionAmount || order.commissionAmount <= 0) return null;
  if (order.commissionId) return null;
  if (!PAID_ORDER_STATUSES.includes(order.status as (typeof PAID_ORDER_STATUSES)[number])) {
    return null;
  }

  // Whole shillings only — round up (also normalizes quotes written
  // before whole-number rounding was enforced).
  const amount = Math.ceil(order.commissionAmount);

  const commission = await db.commission.create({
    data: {
      userId: order.referrerId,
      amount,
      type: "product_sale",
      status: "pending",
      description: `Product sale commission - Order ${order.orderNumber} (paid, pending delivery)`,
    },
  });
  await db.transaction.create({
    data: {
      userId: order.referrerId,
      type: "product_commission",
      amount: commission.amount,
      status: "pending",
      reference: `PRD-${commission.id}`,
      description: `Shop commission - Order ${order.orderNumber} - KES ${commission.amount.toFixed(2)}`,
    },
  });
  await db.order.update({
    where: { id: orderId },
    data: { commissionId: commission.id, commissionStatus: "pending", commissionAmount: amount },
  });
  return commission;
}

/**
 * Approve product commission when order is delivered.
 * Only paid orders count: refuses unless the order is delivered AND went
 * through payment (paid-chain status), so unpaid orders never release money.
 * Called from admin order status update.
 */
export async function approveProductCommission(orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
  });
  if (!order) return null;
  if (order.status !== "delivered") return null;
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
