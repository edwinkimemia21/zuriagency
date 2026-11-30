import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";

export async function GET(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")));

    const where: Record<string, unknown> = {};
    if (status && status !== "all") where.status = status;

    const [orders, total, revenueAgg, commissionAgg] = await Promise.all([
      db.order.findMany({
        where: where as never,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          items: { include: { product: { select: { name: true, imageUrl: true } } } },
          referrer: { select: { id: true, name: true, phone: true, referralCode: true } },
        },
      }),
      db.order.count({ where: where as never }),
      // Revenue counts M-Pesa-paid orders only — unpaid pending orders excluded
      db.order.aggregate({
        where: { status: { in: ["paid", "confirmed", "shipped", "delivered"] } },
        _sum: { total: true },
      }),
      // Owed = released (approved) commissions awaiting payout. Pending
      // commissions on unpaid orders never count.
      db.order.aggregate({
        where: { commissionStatus: "approved" },
        _sum: { commissionAmount: true },
      }),
    ]);

    return NextResponse.json({
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      totals: {
        revenue: revenueAgg._sum.total || 0,
        commissionOwed: commissionAgg._sum.commissionAmount || 0,
      },
    });
  } catch (error) {
    console.error("Admin orders GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
