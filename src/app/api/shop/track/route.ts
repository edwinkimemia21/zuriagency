import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = (searchParams.get("orderNumber") || "").trim().toUpperCase();
    const phone = (searchParams.get("phone") || "").replace(/\D/g, "");

    if (!orderNumber) return NextResponse.json({ error: "Order number required" }, { status: 400 });

    const order = await db.order.findUnique({
      where: { orderNumber },
      include: { items: { include: { product: { select: { name: true, imageUrl: true } } } } },
    });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    // Require phone match (last 9 digits) for privacy
    if (phone && !order.buyerPhone.endsWith(phone.slice(-9))) {
      return NextResponse.json({ error: "Phone number does not match this order" }, { status: 403 });
    }

    const timeline = [
      { key: "pending", label: "Order received", done: true },
      { key: "paid", label: "Payment confirmed", done: ["paid", "confirmed", "shipped", "delivered"].includes(order.status) },
      { key: "confirmed", label: "Packed", done: ["confirmed", "shipped", "delivered"].includes(order.status) },
      { key: "shipped", label: "Shipped / out for delivery", done: ["shipped", "delivered"].includes(order.status) },
      { key: "delivered", label: "Delivered", done: order.status === "delivered" },
    ];

    return NextResponse.json({
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.total,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        buyerName: order.buyerName,
        buyerCounty: order.buyerCounty,
        createdAt: order.createdAt,
        items: order.items.map((i) => ({
          name: i.productName || i.product?.name,
          quantity: i.quantity,
          price: i.priceAtPurchase,
        })),
      },
      timeline,
      cancelled: order.status === "cancelled",
    });
  } catch (error) {
    console.error("Track order error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
