"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, Printer, Smartphone, AlertCircle, XCircle } from "lucide-react";

type OrderInfo = {
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  deliveryFee: number;
  buyerName: string;
  buyerCounty?: string | null;
  buyerPhone?: string;
  paymentMethod?: string;
  paymentRef?: string | null;
  createdAt: string;
  items: { name: string; quantity: number; price: number }[];
};

function Stamp({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <span className="inline-block rotate-[-6deg] rounded-lg border-4 border-red-600 px-4 py-1 font-heading text-xl font-extrabold uppercase tracking-widest text-red-600">
        Cancelled
      </span>
    );
  }
  const paid = status !== "pending";
  return (
    <span
      className={`inline-block rotate-[-6deg] rounded-lg border-4 px-4 py-1 font-heading text-xl font-extrabold uppercase tracking-widest ${
        paid ? "border-green-600 text-green-600" : "border-amber-500 text-amber-500"
      }`}
    >
      {paid ? "Paid" : "Not Paid"}
    </span>
  );
}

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
    <div className="min-h-screen bg-lux-cream print:bg-white">
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #fff !important;
          }
          .invoice-card {
            box-shadow: none !important;
            border: 1px solid #e5e7eb !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-2xl px-4 py-10 print:max-w-none print:p-0">
        {error ? (
          <Card><CardContent className="p-8 text-center">{error} <Link href="/shop/track" className="underline ml-2">Track order</Link></CardContent></Card>
        ) : !data ? (
          <div className="text-center py-20">Loading receipt...</div>
        ) : (
          <>
            <div className="text-center mb-6 no-print">
              {isPaid ? (
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
              ) : data.order.status === "cancelled" ? (
                <XCircle className="h-12 w-12 text-red-500 mx-auto" />
              ) : (
                <Smartphone className="h-12 w-12 text-lux-gold mx-auto" />
              )}
              <h1 className="font-heading font-extrabold text-2xl text-lux-navy mt-2">
                {isPaid ? "Payment Confirmed!" : data.order.status === "cancelled" ? "Order Cancelled" : "Complete Your Payment"}
              </h1>
              <p className="text-sm text-lux-text-light">
                {isPaid
                  ? "Show this receipt when picking up or receiving delivery."
                  : data.order.status === "cancelled"
                    ? "This order was cancelled. No payment was collected."
                    : "Enter your M-Pesa PIN on your phone to confirm this order."}
              </p>
            </div>

            {!isPaid && data.order.status !== "cancelled" && (
              <Card className="mb-4 border-lux-gold/30 no-print">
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

            {/* ===== Invoice (this is what prints / saves to PDF) ===== */}
            <Card className="invoice-card overflow-hidden border-0 shadow-2xl">
              {/* Brand header */}
              <div className="bg-gradient-to-r from-lux-navy-dark via-lux-navy to-lux-navy-dark px-6 py-5 text-white">
                <div className="flex items-center justify-between gap-4">
                  <img src="/logo.png" alt="Zuri Agency" className="h-10 w-auto object-contain brightness-0 invert" />
                  <div className="text-right">
                    <p className="font-heading text-lg font-extrabold tracking-wide text-lux-gold">INVOICE</p>
                    <p className="text-xs text-white/70">{data.order.orderNumber}</p>
                  </div>
                </div>
                <div className="mt-3 h-1 w-full rounded-full bg-gradient-to-r from-lux-gold via-lux-gold-light to-lux-gold" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
                  <span>Nairobi, Kenya · Mon–Sat 8am–8pm</span>
                  <span>info@zuriagency.co.ke</span>
                </div>
              </div>

              <CardContent className="p-6 sm:p-8">
                {/* Stamp + meta */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <Stamp status={data.order.status} />
                  <div className="text-right text-sm">
                    <p><span className="text-lux-text-light">Date: </span><strong>{new Date(data.order.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</strong></p>
                    <p className="mt-0.5"><span className="text-lux-text-light">Status: </span><strong className="uppercase text-lux-navy">{data.order.status}</strong></p>
                  </div>
                </div>

                {/* Bill to */}
                <div className="mt-5 grid gap-4 rounded-xl border border-lux-gold/20 bg-lux-gold-pale/50 p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-lux-gold-dark">Billed To</p>
                    <p className="mt-1 font-heading font-bold text-lux-navy">{data.order.buyerName}</p>
                    {data.order.buyerCounty && <p className="text-xs text-lux-text-light">{data.order.buyerCounty}</p>}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-lux-gold-dark">Payment</p>
                    <p className="mt-1 text-sm font-semibold text-lux-navy">
                      {(data.order.paymentMethod || "mpesa").toUpperCase()} · M-Pesa STK
                    </p>
                    <p className="text-xs text-lux-text-light">
                      {data.order.paymentRef ? `Ref: ${data.order.paymentRef}` : "Awaiting confirmation"}
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="mt-5 overflow-hidden rounded-xl border border-gray-200">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-lux-navy text-left text-xs uppercase tracking-wider text-white">
                        <th className="px-4 py-3 font-semibold">Item</th>
                        <th className="px-4 py-3 text-center font-semibold">Qty</th>
                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.order.items.map((i, idx) => (
                        <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-lux-cream/60"}>
                          <td className="px-4 py-3 font-medium text-lux-navy">{i.name}</td>
                          <td className="px-4 py-3 text-center text-lux-text-light">× {i.quantity}</td>
                          <td className="px-4 py-3 text-right font-semibold">KES {(i.price * i.quantity).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="ml-auto mt-4 w-full max-w-xs space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-lux-text-light">Subtotal</span><span className="font-semibold">KES {data.order.subtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-lux-text-light">Delivery</span><span className="font-semibold">KES {data.order.deliveryFee.toLocaleString()}</span></div>
                  <div className="flex justify-between rounded-lg bg-lux-navy px-3 py-2.5 font-heading text-base font-extrabold text-white">
                    <span>Total</span><span className="text-lux-gold">KES {data.order.total.toLocaleString()}</span>
                  </div>
                </div>

                <p className="mt-5 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-lux-text-light">
                  7-day replacement for dead-on-arrival + manufacturer warranty (12–24 months). Keep order number <strong>{data.order.orderNumber}</strong> for warranty claims. Support: info@zuriagency.co.ke Mon–Sat 8am–8pm.
                </p>

                <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-200 pt-4 text-[11px] text-gray-400">
                  <span>Generated by Zuri Agency Electronics Shop</span>
                  <span>Thank you for shopping with us!</span>
                </div>

                <div className="no-print mt-5 flex gap-3">
                  <Button onClick={() => window.print()} variant="outline" className="flex-1"><Printer className="h-4 w-4 mr-2" /> Print / Save PDF</Button>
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
