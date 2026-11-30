"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Check, Store, TrendingUp, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

type Stats = {
  referralCode: string;
  baseUrl: string;
  totals: { productEarnings: number; directEarnings: number; overrideEarnings: number; quizEarnings: number; salesCount: number; salesVolume: number };
  orders: { id: string; orderNumber: string; total: number; commissionAmount: number; commissionStatus: string; status: string; createdAt: string; itemCount: number }[];
};

export default function DashboardShopPage() {
  const [data, setData] = useState<Stats | null>(null);
  const [products, setProducts] = useState<{ id: string; name: string; slug: string; price: number; commissionRate: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/shop/stats").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ])
      .then(([s, p]) => {
        if (s.referralCode) setData(s);
        setProducts((p.products || []).slice(0, 10));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(""), 2000);
  };

  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-lux-gold" /></div>;
  if (!data) return <div className="text-center py-20">Could not load shop stats.</div>;

  const cards = [
    { label: "Product Earnings", value: `KES ${data.totals.productEarnings.toLocaleString()}`, icon: Store },
    { label: "Sales Volume", value: `KES ${data.totals.salesVolume.toLocaleString()}`, icon: TrendingUp },
    { label: "Sales Count", value: String(data.totals.salesCount), icon: Package },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-lux-navy">Shop & Promote</h1>
        <p className="text-lux-text-light mt-1">Share product links with your code <strong>{data.referralCode}</strong> and earn 5–9% per sale after delivery.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Card key={c.label} className="border-lux-gold/10">
            <CardContent className="p-5">
              <c.icon className="h-5 w-5 text-lux-gold mb-2" />
              <p className="font-heading font-bold text-xl text-lux-navy">{c.value}</p>
              <p className="text-xs text-lux-text-light">{c.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-lux-gold/15 bg-lux-gold-pale/30">
        <CardHeader><CardTitle className="font-heading text-lux-navy text-lg">Your Promo Links (Top Products)</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {products.map((p) => {
            const link = `${data.baseUrl}/shop/${p.slug}?ref=${data.referralCode}`;
            const earn = Math.ceil(p.price * p.commissionRate);
            return (
              <div key={p.id} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white rounded-xl border px-4 py-2.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-lux-navy truncate">{p.name}</p>
                  <code className="text-xs text-lux-text-light truncate block">{link}</code>
                  <p className="text-xs text-green-700 font-semibold">Earn KES {earn.toLocaleString()} per sale</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => copy(link)} className="flex-shrink-0">
                  {copied === link ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} Copy
                </Button>
              </div>
            );
          })}
          <Link href="/shop"><Button className="mt-2 bg-lux-navy text-white">Open Full Shop</Button></Link>
        </CardContent>
      </Card>

      <Card className="border-lux-gold/10">
        <CardHeader><CardTitle className="font-heading text-lux-navy text-lg">My Promoted Sales</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-lux-navy/5">
                <TableHead>Order</TableHead>
                <TableHead>Total</TableHead>
                <TableHead className="text-right">My Commission</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.orders.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-lux-text-light">No promoted sales yet. Copy a link above and share on WhatsApp!</TableCell></TableRow>
              ) : data.orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="text-sm">{o.orderNumber}<br /><span className="text-xs text-gray-400">{new Date(o.createdAt).toLocaleDateString()} · {o.itemCount} items · {o.status}</span></TableCell>
                  <TableCell className="font-semibold">KES {o.total.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-bold text-green-700">KES {Math.ceil(o.commissionAmount).toLocaleString()}</TableCell>
                  <TableCell className="text-right"><Badge variant="secondary" className="capitalize">{o.commissionStatus}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
