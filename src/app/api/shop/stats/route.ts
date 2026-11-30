import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({ where: { id: userId }, select: { referralCode: true } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const [orders, paidAgg, paidCount, directAgg, overrideAgg, quizAgg] = await Promise.all([
      db.order.findMany({
        where: { referrerId: userId },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { items: true },
      }),
      // Only M-Pesa-paid orders count for commission/volume
      db.order.aggregate({
        where: { referrerId: userId, status: { in: ["paid", "confirmed", "shipped", "delivered"] } },
        _sum: { commissionAmount: true, total: true },
      }),
      db.order.count({
        where: { referrerId: userId, status: { in: ["paid", "confirmed", "shipped", "delivered"] } },
      }),
      db.commission.aggregate({ where: { userId, type: "direct" }, _sum: { amount: true } }),
      db.commission.aggregate({ where: { userId, type: "override" }, _sum: { amount: true } }),
      db.commission.aggregate({ where: { userId, type: "quiz" }, _sum: { amount: true } }),
    ]);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://zuriagency.co.ke";

    return NextResponse.json({
      referralCode: user.referralCode,
      baseUrl: baseUrl.replace(/\/$/, ""),
      totals: {
        productEarnings: paidAgg._sum.commissionAmount || 0,
        directEarnings: directAgg._sum.amount || 0,
        overrideEarnings: overrideAgg._sum.amount || 0,
        quizEarnings: quizAgg._sum.amount || 0,
        salesCount: paidCount,
        salesVolume: paidAgg._sum.total || 0,
      },
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        total: o.total,
        commissionAmount: o.commissionAmount,
        commissionStatus: o.commissionStatus,
        status: o.status,
        createdAt: o.createdAt,
        itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
      })),
    });
  } catch (error) {
    console.error("Shop stats error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
