"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Search,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Banknote,
  Wallet,
  Package,
} from "lucide-react";

type OrderItem = {
  quantity: number;
  priceAtPurchase: number;
  productName: string;
};

type Order = {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerPhone: string;
  buyerCounty?: string | null;
  buyerTown?: string | null;
  deliveryAddress?: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  paymentMethod: string;
  paymentRef?: string | null;
  commissionAmount: number;
  commissionStatus: string;
  createdAt: string;
  items: OrderItem[];
  referrer?: { name?: string | null; phone: string } | null;
};

const STATUSES = ["all", "pending", "paid", "confirmed", "shipped", "delivered", "cancelled"];
const PAGE_SIZE = 20;

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  paid: "bg-blue-100 text-blue-800 border-blue-200",
  confirmed: "bg-indigo-100 text-indigo-800 border-indigo-200",
  shipped: "bg-purple-100 text-purple-800 border-purple-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const NEXT_ACTIONS: Record<string, { label: string; next: string; primary?: boolean }[]> = {
  // STK-only: an order must be marked Paid (payment verified) before it
  // can be confirmed, shipped or delivered.
  pending: [{ label: "Paid", next: "paid" }],
  paid: [{ label: "Confirm", next: "confirmed" }],
  confirmed: [{ label: "Ship", next: "shipped" }],
  shipped: [{ label: "Deliver ✓", next: "delivered", primary: true }],
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [totals, setTotals] = useState({ revenue: 0, commissionOwed: 0 });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(
    async (s: string, p: number) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/orders?status=${s}&limit=${PAGE_SIZE}&page=${p}`);
        const d = await res.json();
        setOrders(d.orders || []);
        setTotals(d.totals || { revenue: 0, commissionOwed: 0 });
        setTotal(d.pagination?.total || 0);
        setTotalPages(d.pagination?.totalPages || 1);
      } catch {
        // keep previous data on network error
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(status, page);
  }, [status, page, load]);

  const setOrderStatus = async (id: string, next: string) => {
    if (!confirm(`Mark order as ${next}?`)) return;
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const d = await res.json();
      if (!res.ok) {
        setActionError(d.error || "Could not update order.");
      } else {
        await load(status, page);
      }
    } finally {
      setBusyId(null);
    }
  };

  const filtered = debouncedSearch
    ? orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(debouncedSearch) ||
          o.buyerName.toLowerCase().includes(debouncedSearch) ||
          o.buyerPhone.replace(/\D/g, "").includes(debouncedSearch.replace(/\D/g, ""))
      )
    : orders;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-lux-navy">Shop Orders</h1>
        <p className="text-sm text-lux-text-light">
          STK-only: orders move pending → <strong>paid</strong> (auto on M-Pesa confirm, or verify manually) → confirmed → shipped → <strong>delivered</strong>, which releases the
          promoter&apos;s commission. Only paid orders count — unpaid orders can only be cancelled; <strong>cancelling</strong> voids the commission and restores stock.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100">
              <Banknote className="h-5 w-5 text-green-700" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-lux-text-light">Revenue (active)</p>
              <p className="truncate font-heading text-lg font-bold text-lux-navy">
                KES {totals.revenue.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
              <Wallet className="h-5 w-5 text-amber-700" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-lux-text-light">Commission owed</p>
              <p className="truncate font-heading text-lg font-bold text-lux-navy">
                KES {totals.commissionOwed.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lux-navy/10">
              <Package className="h-5 w-5 text-lux-navy" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-lux-text-light">Orders ({status})</p>
              <p className="truncate font-heading text-lg font-bold text-lux-navy">
                {total.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, buyer name or phone…"
              className="pl-9"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => load(status, page)} title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatus(s);
                setPage(1);
                setExpandedId(null);
              }}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${
                status === s
                  ? "bg-lux-navy text-white"
                  : "border bg-white text-lux-navy hover:border-lux-navy/40"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        {actionError && (
          <p className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {actionError}
          </p>
        )}
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <div className="min-w-[880px]">
              {loading ? (
                <div className="flex justify-center p-10">
                  <Loader2 className="h-6 w-6 animate-spin text-lux-gold" />
                </div>
              ) : filtered.length === 0 ? (
                <p className="py-10 text-center text-sm text-lux-text-light">
                  {debouncedSearch ? "No orders match your search." : "No orders found."}
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-lux-navy/5">
                      <TableHead className="w-8" />
                      <TableHead className="w-44">Order</TableHead>
                      <TableHead className="w-44">Buyer</TableHead>
                      <TableHead className="w-40">Items</TableHead>
                      <TableHead className="w-32">Total</TableHead>
                      <TableHead className="w-28">Promoter</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      <TableHead className="w-40 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((o) => {
                      const expanded = expandedId === o.id;
                      const itemCount = o.items.reduce((n, i) => n + i.quantity, 0);
                      return (
                        <Fragment key={o.id}>
                          <TableRow className="align-top">
                            <TableCell className="pr-0">
                              <button
                                onClick={() => setExpandedId(expanded ? null : o.id)}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-lux-navy"
                                title={expanded ? "Collapse" : "Expand details"}
                              >
                                {expanded ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </button>
                            </TableCell>
                            <TableCell>
                              <p className="truncate text-sm font-bold text-lux-navy" title={o.orderNumber}>
                                {o.orderNumber}
                              </p>
                              <p className="whitespace-nowrap text-xs text-gray-400">
                                {new Date(o.createdAt).toLocaleDateString()} · {o.paymentMethod}
                              </p>
                            </TableCell>
                            <TableCell>
                              <p className="truncate text-sm font-semibold" title={o.buyerName}>
                                {o.buyerName}
                              </p>
                              <p className="whitespace-nowrap text-xs text-gray-500">
                                {o.buyerPhone}
                                {o.buyerCounty ? ` · ${o.buyerCounty}` : ""}
                              </p>
                            </TableCell>
                            <TableCell className="text-xs text-gray-600">
                              <span className="font-semibold text-lux-navy">{itemCount}</span> item
                              {itemCount === 1 ? "" : "s"}
                              <span className="block max-w-[160px] truncate text-gray-400">
                                {o.items.map((i) => i.productName).join(", ")}
                              </span>
                            </TableCell>
                            <TableCell>
                              <p className="whitespace-nowrap font-bold text-lux-navy">
                                KES {o.total.toLocaleString()}
                              </p>
                              <p className="whitespace-nowrap text-xs text-gray-500">
                                Comm {o.commissionStatus}
                              </p>
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="block max-w-[110px] truncate" title={o.referrer ? `${o.referrer.name || ""} ${o.referrer.phone}` : ""}>
                                {o.referrer ? o.referrer.name || o.referrer.phone : "—"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={`border text-[11px] uppercase ${STATUS_STYLES[o.status] || ""}`}
                              >
                                {o.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {busyId === o.id ? (
                                <Loader2 className="ml-auto h-4 w-4 animate-spin" />
                              ) : (
                                <div className="flex flex-wrap justify-end gap-1">
                                  {(NEXT_ACTIONS[o.status] || []).map((a) => (
                                    <Button
                                      key={a.next}
                                      size="sm"
                                      variant={a.primary ? "default" : "outline"}
                                      className={`h-7 px-2 text-xs ${a.primary ? "bg-green-600 text-white hover:bg-green-700" : ""}`}
                                      onClick={() => setOrderStatus(o.id, a.next)}
                                    >
                                      {a.label}
                                    </Button>
                                  ))}
                                  {o.status !== "cancelled" && o.status !== "delivered" && (
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      className="h-7 px-2 text-xs"
                                      onClick={() => setOrderStatus(o.id, "cancelled")}
                                    >
                                      Cancel
                                    </Button>
                                  )}
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                          {expanded && (
                            <TableRow className="bg-gray-50/70">
                              <TableCell colSpan={8} className="px-6 py-3">
                                <div className="grid gap-3 text-sm sm:grid-cols-2">
                                  <div>
                                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-400">
                                      Items
                                    </p>
                                    <ul className="space-y-1">
                                      {o.items.map((i, idx) => (
                                        <li key={idx} className="flex justify-between gap-2 text-xs">
                                          <span className="min-w-0 truncate">
                                            {i.productName} ×{i.quantity}
                                          </span>
                                          <span className="shrink-0 font-semibold">
                                            KES {(i.priceAtPurchase * i.quantity).toLocaleString()}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                    <div className="mt-2 space-y-0.5 border-t pt-2 text-xs text-gray-500">
                                      <p>Subtotal: KES {o.subtotal.toLocaleString()}</p>
                                      <p>Delivery: KES {o.deliveryFee.toLocaleString()}</p>
                                      <p className="font-bold text-lux-navy">
                                        Total: KES {o.total.toLocaleString()}
                                      </p>
                                      <p>
                                        Commission: KES {Math.ceil(o.commissionAmount).toLocaleString()} (
                                        {o.commissionStatus})
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-xs text-gray-600">
                                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-400">
                                      Delivery & payment
                                    </p>
                                    <p>
                                      <strong>{o.buyerName}</strong> · {o.buyerPhone}
                                    </p>
                                    {[o.deliveryAddress, o.buyerTown, o.buyerCounty]
                                      .filter(Boolean)
                                      .join(", ") && (
                                      <p>
                                        {[o.deliveryAddress, o.buyerTown, o.buyerCounty]
                                          .filter(Boolean)
                                          .join(", ")}
                                      </p>
                                    )}
                                    <p className="mt-1">
                                      {o.paymentMethod}
                                      {o.paymentRef ? ` · Ref ${o.paymentRef}` : ""}
                                    </p>
                                    <p className="text-gray-400">
                                      {new Date(o.createdAt).toLocaleString()}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-lux-text-light">
        <p>
          Page {page} of {totalPages} · {total.toLocaleString()} order{total === 1 ? "" : "s"}
          {debouncedSearch ? ` · ${filtered.length} match search` : ""}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
