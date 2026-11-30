"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

function CheckoutInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const productSlug = searchParams.get("product");
  const qtyParam = parseInt(searchParams.get("qty") || "1");
  const refParam = searchParams.get("ref");

  const [items, setItems] = useState<{ slug: string; name: string; price: number; qty: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [county, setCounty] = useState("Nairobi");
  const [town, setTown] = useState("");
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState<"mpesa" | "cod">("mpesa");
  const [refCode, setRefCode] = useState(() => refParam?.toUpperCase() || (typeof window !== "undefined" ? (localStorage.getItem("zuri_ref") || "") : ""));

  useEffect(() => {
    if (refParam) localStorage.setItem("zuri_ref", refParam.toUpperCase());
    else if (refCode) localStorage.setItem("zuri_ref", refCode);

    const load = async () => {
      if (!productSlug) {
        setLoading(false);
        return;
      }
      try {
        const r = await fetch(`/api/products/${productSlug}`);
        const d = await r.json();
        if (d.product) {
          setItems([{ slug: d.product.slug, name: d.product.name, price: d.product.price, qty: Math.min(10, Math.max(1, qtyParam || 1)), id: d.product.id } as never]);
        }
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const delivery = county.trim().toLowerCase() === "nairobi" ? 200 : 300;
  const total = subtotal + delivery;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (items.length === 0) {
      setError("No products in order");
      return;
    }
    setSubmitting(true);
    try {
      // Resolve product IDs
      const detailed: { productId: string; quantity: number }[] = [];
      for (const it of items) {
        const r = await fetch(`/api/products/${(it as { slug: string }).slug}`);
        const d = await r.json();
        if (!d.product) throw new Error("Product unavailable");
        detailed.push({ productId: d.product.id, quantity: it.qty });
      }
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: detailed,
          buyerName: name,
          buyerPhone: phone,
          buyerCounty: county,
          buyerTown: town,
          deliveryAddress: address,
          paymentMethod: method,
          referralCode: refCode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order failed");
        setSubmitting(false);
        return;
      }
      router.push(`/shop/order/${data.order.orderNumber}?phone=${encodeURIComponent(phone)}`);
    } catch {
      setError("Network error. Try again.");
      setSubmitting(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-lux-gold" /></div>;

  return (
    <div className="min-h-screen bg-lux-cream">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link href="/shop" className="text-sm text-lux-text-light hover:text-lux-navy">← Back to shop</Link>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-lux-navy mt-2">Checkout</h1>
        <p className="text-sm text-lux-text-light">Pay with M-Pesa STK push or cash on delivery. Receipt + tracking number issued instantly.</p>

        <div className="mt-6 grid gap-6">
          <Card>
            <CardHeader><CardTitle className="font-heading text-lux-navy">Order Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {items.length === 0 ? (
                <p className="text-sm text-lux-text-light">No items. <Link href="/shop" className="underline">Browse products</Link></p>
              ) : items.map((i, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>{i.name} × {i.qty}</span>
                  <span className="font-bold">KES {(i.price * i.qty).toLocaleString()}</span>
                </div>
              ))}
              <div className="border-t pt-2 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>KES {subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Delivery ({county || "—"})</span><span>KES {delivery.toLocaleString()}</span></div>
                <div className="flex justify-between font-heading font-extrabold text-lg text-lux-navy"><span>Total</span><span>KES {total.toLocaleString()}</span></div>
              </div>
              {refCode && <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">Promoter <strong>{refCode}</strong> earns commission on this order. You pay the same price.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-heading text-lux-navy">Delivery & Payment</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mary Wanjiku" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>M-Pesa Phone</Label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XX XXX XXX" required />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>County</Label>
                    <Input value={county} onChange={(e) => setCounty(e.target.value)} placeholder="Nairobi" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Town / Area</Label>
                    <Input value={town} onChange={(e) => setTown(e.target.value)} placeholder="e.g. CBD, Westlands" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Delivery Address / Landmark (optional)</Label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, building, landmark" />
                </div>
                <div className="space-y-1.5">
                  <Label>Promoter Code (optional)</Label>
                  <Input value={refCode} onChange={(e) => setRefCode(e.target.value.toUpperCase())} placeholder="e.g. ZURI123" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setMethod("mpesa")} className={`rounded-xl border-2 p-4 text-left ${method === "mpesa" ? "border-lux-gold bg-lux-gold-pale/50" : "border-gray-200"}`}>
                    <p className="font-bold text-sm">M-Pesa STK</p>
                    <p className="text-xs text-lux-text-light">Prompt sent to your phone</p>
                  </button>
                  <button type="button" onClick={() => setMethod("cod")} className={`rounded-xl border-2 p-4 text-left ${method === "cod" ? "border-lux-gold bg-lux-gold-pale/50" : "border-gray-200"}`}>
                    <p className="font-bold text-sm">Cash on Delivery</p>
                    <p className="text-xs text-lux-text-light">Pay rider on arrival</p>
                  </button>
                </div>
                <Button type="submit" disabled={submitting} className="w-full bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-bold h-12">
                  {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Placing order...</> : `Place Order — KES ${total.toLocaleString()}`}
                </Button>
                <p className="text-xs text-lux-text-light text-center">By ordering you agree to our <Link href="/refund" className="underline">Returns & Warranty</Link> and <Link href="/terms" className="underline">Terms</Link>.</p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <CheckoutInner />
    </Suspense>
  );
}
