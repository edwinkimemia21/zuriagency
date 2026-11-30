"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

type Order = {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerPhone: string;
  buyerCounty?: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  paymentMethod: string;
  commissionAmount: number;
  commissionStatus: string;
  createdAt: string;
  items: { quantity: number; priceAtPurchase: number; productName: string }[];
  referrer?: { name?: string | null; phone: string } | null;
};

const STATUSES = ["all", "pending", "paid", "confirmed", "shipped", "delivered", "cancelled"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ revenue: 0, commissionOwed: 0 });

  const load = (s = status) => {
    setLoading(true);
    fetch(`/api/admin/orders?status=${s}&limit=50`)
      .then((r) => r.json())
      .then((d) => {
        setOrders(d.orders || []);
        setTotals(d.totals || { revenue: 0, commissionOwed: 0 });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [status]);

  const setOrderStatus = async (id: string, next: string) => {
    if (!confirm(`Mark order as ${next}?`)) return;
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-lux-navy">Shop Orders</h1>
        <p className="text-sm text-lux-text-light">
          Revenue (active): <strong>KES {totals.revenue.toLocaleString()}</strong> · Commission owed: <strong>KES {totals.commissionOwed.toLocaleString()}</strong>
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold capitalize ${status === s ? "bg-lux-navy text-white" : "bg-white border text-lux-navy"}`}
          >
            {s}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-lux-navy/5">
                  <TableHead>Order</TableHead>
                  <TableHead>Buyer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Promoter</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8">No orders</TableCell></TableRow>
                ) : orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell><p className="font-bold text-sm">{o.orderNumber}</p><p className="text-xs text-gray-400">{new Date(o.createdAt).toLocaleString()} · {o.paymentMethod}</p></TableCell>
                    <TableCell><p className="text-sm font-semibold">{o.buyerName}</p><p className="text-xs text-gray-500">{o.buyerPhone} · {o.buyerCounty}</p></TableCell>
                    <TableCell className="text-xs max-w-[200px]">{o.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}</TableCell>
                    <TableCell className="font-bold">KES {o.total.toLocaleString()}<br /><span className="text-xs font-normal text-gray-500">Comm: KES {o.commissionAmount.toLocaleString()} ({o.commissionStatus})</span></TableCell>
                    <TableCell className="text-xs">{o.referrer ? `${o.referrer.name || o.referrer.phone}` : "—"}</TableCell>
                    <TableCell><Badge className="uppercase text-[11px]">{o.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end flex-wrap">
                        {o.status === "pending" && <Button size="sm" variant="outline" onClick={() => setOrderStatus(o.id, "paid")}>Paid</Button>}
                        {["paid", "pending"].includes(o.status) && <Button size="sm" variant="outline" onClick={() => setOrderStatus(o.id, "confirmed")}>Confirm</Button>}
                        {o.status === "confirmed" && <Button size="sm" variant="outline" onClick={() => setOrderStatus(o.id, "shipped")}>Ship</Button>}
                        {o.status === "shipped" && <Button size="sm" className="bg-green-600 text-white" onClick={() => setOrderStatus(o.id, "delivered")}>Deliver ✓</Button>}
                        {o.status !== "cancelled" && o.status !== "delivered" && <Button size="sm" variant="destructive" onClick={() => setOrderStatus(o.id, "cancelled")}>Cancel</Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-lux-text-light">Marking <strong>Delivered</strong> approves the promoter&apos;s commission into their withdrawable balance. Cancelling voids the commission and restores stock.</p>
    </div>
  );
}
