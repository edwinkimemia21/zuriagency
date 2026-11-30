"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, PackageCheck } from "lucide-react";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    order: { orderNumber: string; status: string; total: number; buyerName: string; buyerCounty?: string | null; createdAt: string; items: { name: string; quantity: number; price: number }[] };
    timeline: { key: string; label: string; done: boolean }[];
    cancelled: boolean;
  } | null>(null);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!orderNumber.trim()) {
      setError("Enter your order number (e.g. ZA-123456)");
      return;
    }
    setLoading(true);
    try {
      const r = await fetch(`/api/shop/track?orderNumber=${encodeURIComponent(orderNumber.trim().toUpperCase())}&phone=${encodeURIComponent(phone)}`);
      const d = await r.json();
      if (!r.ok) {
        setError(d.error || "Order not found");
      } else {
        setResult(d);
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-lux-cream">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Link href="/shop" className="text-sm text-lux-text-light hover:text-lux-navy">← Back to shop</Link>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-lux-navy mt-2 flex items-center gap-2">
          <PackageCheck className="h-7 w-7 text-lux-gold" /> Track Your Order
        </h1>
        <p className="text-sm text-lux-text-light">Enter the order number from your receipt (e.g. ZA-123456).</p>

        <Card className="mt-6">
          <CardContent className="p-5">
            <form onSubmit={lookup} className="space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}
              <div className="space-y-1.5">
                <Label>Order Number</Label>
                <Input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} placeholder="ZA-123456" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone used at checkout (optional, for verification)</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XX XXX XXX" />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-lux-navy text-white font-bold">
                {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Tracking...</> : "Track Order"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {result && (
          <Card className="mt-6 border-lux-gold/20">
            <CardHeader>
              <CardTitle className="font-heading text-lux-navy">Order {result.order.orderNumber} — <span className="uppercase">{result.order.status}</span></CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                {result.timeline.map((t) => (
                  <div key={t.key} className="flex items-center gap-3">
                    <span className={`h-4 w-4 rounded-full ${t.done ? "bg-green-500" : "bg-gray-200"}`} />
                    <span className={`text-sm ${t.done ? "font-semibold text-lux-navy" : "text-gray-400"}`}>{t.label}</span>
                  </div>
                ))}
              </div>
              {result.cancelled && <p className="text-sm text-red-600 font-semibold">This order was cancelled. Contact support for a refund.</p>}
              <div className="border-t pt-3 text-sm space-y-1">
                {result.order.items.map((i, idx) => (
                  <div key={idx} className="flex justify-between"><span>{i.name} × {i.quantity}</span><span>KES {(i.price * i.quantity).toLocaleString()}</span></div>
                ))}
                <div className="flex justify-between font-bold text-lux-navy pt-1"><span>Total paid / due</span><span>KES {result.order.total.toLocaleString()}</span></div>
              </div>
              <Link href={`/shop/order/${result.order.orderNumber}`}>
                <Button variant="outline" className="w-full mt-2">View Receipt</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
