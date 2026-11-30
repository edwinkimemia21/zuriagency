"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, Printer, Smartphone, AlertCircle } from "lucide-react";

type OrderInfo = {
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  deliveryFee: number;
  buyerName: string;
  buyerCounty?: string | null;
  createdAt: string;
  items: { name: string; quantity: number; price: number }[];
};

export default function OrderReceiptPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderNumber = (params.orderNumber as string)?.toUpperCase();
  const phone = searchParams.get("phone") || "";
  const initialCheckout = searchParams.get("checkout") || "";

  const [data, setData] = useState<{ order: OrderInfo } | null>(null);
  const [error, setError] = useState("");
  const [checkoutId, setCheckoutId] = useState(initialCheckout);
  const [payState, setPayState] = useState<"unknown" | "pending" | "completed" | "failed">("unknown");
  const [payMsg, setPayMsg] = useState("");
  const [resending, setResending] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshOrder = async () => {
    const r = await fetch(
      `/api/shop/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`
    );
    const d = await r.json();
    if (r.ok) setData(d);
  };

  useEffect(() => {
    if (!orderNumber) return;
    fetch(`/api/shop/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) setError(d.error || "Order not found");
        else {
          setData(d);
          if (d.order.status !== "pending") setPayState("completed");
          else if (checkoutId) setPayState("pending");
        }
      })
      .catch(() => setError("Network error"));
  }, [orderNumber, phone]);

  // Poll M-Pesa status while the order is unpaid
  const orderStatus = data?.order.status || "pending";
  useEffect(() => {
    if (!checkoutId || payState === "completed" || payState === "failed") return;
    if (orderStatus !== "pending") return;
    const poll = async () => {
      try {
        const r = await fetch(
          `/api/mpesa/status?checkoutRequestId=${encodeURIComponent(checkoutId)}`,
          { cache: "no-store" }
        );
        const d = await r.json();
        if (d.status === "completed") {
          if (pollRef.current) clearInterval(pollRef.current);
          setPayState("completed");
          refreshOrder();
        } else if (d.status === "failed") {
          if (pollRef.current) clearInterval(pollRef.current);
          setPayState("failed");
          setPayMsg(d.resultDesc || "Payment failed.");
        } else {
          setPayState("pending");
        }
      } catch {
        // ignore polling errors
      }
    };
    poll();
    pollRef.current = setInterval(poll, 4000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [checkoutId, payState, orderStatus]);

  const resend = async () => {
    setResending(true);
    setPayMsg("");
    try {
      const r = await fetch("/api/shop/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const d = await r.json();
      if (!r.ok) {
        setPayMsg(d.error || "Could not resend prompt.");
      } else {
        setCheckoutId(d.checkoutRequestId);
        setPayState("pending");
        setPayMsg("New M-Pesa prompt sent — enter your PIN.");
      }
    } catch {
      setPayMsg("Network error. Try again.");
    } finally {
      setResending(false);
    }
  };

  const isPaid = data ? data.order.status !== "pending" && data.order.status !== "cancelled" : false;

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
              {isPaid ? (
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
              ) : (
                <Smartphone className="h-12 w-12 text-lux-gold mx-auto" />
              )}
              <h1 className="font-heading font-extrabold text-2xl text-lux-navy mt-2">
                {isPaid ? "Payment Confirmed!" : "Complete Your Payment"}
              </h1>
              <p className="text-sm text-lux-text-light">
                {isPaid
                  ? "Show this receipt when picking up or receiving delivery."
                  : "Enter your M-Pesa PIN on your phone to confirm this order."}
              </p>
            </div>

            {!isPaid && (
              <Card className="mb-4 border-lux-gold/30">
                <CardContent className="p-4 sm:p-5">
                  {payState === "failed" ? (
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                      <div className="flex-1 text-sm">
                        <p className="font-bold text-red-700">Payment not completed</p>
                        <p className="text-lux-text-light mt-0.5">{payMsg || "The M-Pesa prompt was not completed."}</p>
                        <Button onClick={resend} disabled={resending} className="mt-3 bg-lux-gold text-lux-navy font-bold" size="sm">
                          {resending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Smartphone className="h-4 w-4 mr-2" />}
                          {resending ? "Sending…" : "Resend M-Pesa Prompt"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <Loader2 className="h-5 w-5 text-lux-gold animate-spin shrink-0 mt-0.5" />
                      <div className="flex-1 text-sm">
                        <p className="font-bold text-lux-navy">Waiting for M-Pesa PIN…</p>
                        <p className="text-lux-text-light mt-0.5">
                          {payMsg || "Check your phone and enter your M-Pesa PIN. This page updates automatically."}
                        </p>
                        <button onClick={resend} disabled={resending} className="mt-2 text-xs font-semibold text-lux-gold hover:text-lux-gold-dark underline">
                          {resending ? "Sending…" : "Didn't get the prompt? Resend it"}
                        </button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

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
                  7-day replacement for dead-on-arrival + manufacturer warranty (12–24 months). Keep this order number for warranty claims. Support: info@zuriagency.co.ke Mon–Sat 8am–8pm.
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
