"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Printer } from "lucide-react";

export default function OrderReceiptPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderNumber = (params.orderNumber as string)?.toUpperCase();
  const phone = searchParams.get("phone") || "";

  const [data, setData] = useState<{
    order: { orderNumber: string; status: string; total: number; subtotal: number; deliveryFee: number; buyerName: string; buyerCounty?: string | null; createdAt: string; items: { name: string; quantity: number; price: number }[] };
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderNumber) return;
    fetch(`/api/shop/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) setError(d.error || "Order not found");
        else setData(d);
      })
      .catch(() => setError("Network error"));
  }, [orderNumber, phone]);

  return (
    <div className="min-h-screen bg-lux-cream">
      <div className="mx-auto max-w-2xl px-4 py-10">
        {error ? (
          <Card><CardContent className="p-8 text-center">{error} <Link href="/shop/track" className="underline ml-2">Track order</Link></CardContent></Card>
        ) : !data ? (
          <div className="text-center py-20">Loading receipt...</div>
        ) : (
          <>
            <div className="text-center mb-6">
              <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
              <h1 className="font-heading font-extrabold text-2xl text-lux-navy mt-2">Order Received!</h1>
              <p className="text-sm text-lux-text-light">Show this receipt when picking up or receiving delivery.</p>
            </div>
            <Card className="overflow-hidden">
              <div className="bg-lux-navy text-white px-6 py-4">
                <p className="font-heading font-bold">ZURI AGENCY — ELECTRONICS SHOP</p>
                <p className="text-xs text-white/70">Nairobi, Kenya · Mon–Sat 8am–8pm · Receipt + Warranty included</p>
              </div>
              <CardContent className="p-6 space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-lux-text-light">Order</span><strong>{data.order.orderNumber}</strong></div>
                <div className="flex justify-between"><span className="text-lux-text-light">Date</span><span>{new Date(data.order.createdAt).toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-lux-text-light">Customer</span><span>{data.order.buyerName}</span></div>
                <div className="flex justify-between"><span className="text-lux-text-light">Status</span><span className="uppercase font-bold">{data.order.status}</span></div>
                <div className="border-t pt-3 space-y-1.5">
                  {data.order.items.map((i, idx) => (
                    <div key={idx} className="flex justify-between"><span>{i.name} × {i.quantity}</span><span>KES {(i.price * i.quantity).toLocaleString()}</span></div>
                  ))}
                </div>
                <div className="border-t pt-3 space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span>KES {data.order.subtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span>Delivery</span><span>KES {data.order.deliveryFee.toLocaleString()}</span></div>
                  <div className="flex justify-between font-heading font-extrabold text-lg text-lux-navy"><span>Total</span><span>KES {data.order.total.toLocaleString()}</span></div>
                </div>
                <p className="text-xs text-lux-text-light bg-gray-50 rounded-lg p-3">
                  7-day replacement for dead-on-arrival + manufacturer warranty (12–24 months). Keep this order number for warranty claims. Support: WhatsApp Mon–Sat 8am–8pm.
                </p>
                <div className="flex gap-3 pt-2">
                  <Button onClick={() => window.print()} variant="outline" className="flex-1"><Printer className="h-4 w-4 mr-2" /> Print Receipt</Button>
                  <Link href="/shop/track" className="flex-1"><Button className="w-full bg-lux-navy text-white">Track Order</Button></Link>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
