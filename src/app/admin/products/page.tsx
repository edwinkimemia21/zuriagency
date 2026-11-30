"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus } from "lucide-react";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  stock: number;
  commissionRate: number;
  featured: boolean;
  isActive: boolean;
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", price: "", category: "audio", stock: "100", commissionRate: "8", warranty: "12 months warranty", description: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((d) => {
        setProducts(d.products || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(load, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          price: Number(form.price),
          category: form.category,
          stock: Number(form.stock),
          commissionRate: Number(form.commissionRate),
          warranty: form.warranty,
          description: form.description,
        }),
      });
      const d = await res.json();
      if (!res.ok) setMsg(d.error || "Failed");
      else {
        setMsg(`Created ${d.product.slug}`);
        setForm({ name: "", price: "", category: "audio", stock: "100", commissionRate: "8", warranty: "12 months warranty", description: "" });
        load();
      }
    } catch {
      setMsg("Network error");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p: Product, field: "isActive" | "featured") => {
    await fetch(`/api/admin/products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !p[field] }),
    });
    load();
  };

  const updatePrice = async (p: Product, price: string) => {
    const n = Number(price);
    if (!Number.isFinite(n) || n <= 0) return;
    await fetch(`/api/admin/products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ price: n }),
    });
    load();
  };

  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-lux-gold" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-lux-navy">Shop Products ({products.length})</h1>
        <p className="text-lux-text-light text-sm">Add electronics members can promote. Commission % is paid to the promoter after delivery.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-lux-navy"><Plus className="h-5 w-5" /> Add Product</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid sm:grid-cols-2 gap-4 max-w-3xl">
            {msg && <p className="sm:col-span-2 text-sm bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-2">{msg}</p>}
            <div className="space-y-1.5 sm:col-span-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Oraimo FreePods Pro" required /></div>
            <div className="space-y-1.5"><Label>Price (KES)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
            <div className="space-y-1.5"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="phones / audio / tv / accessories / wearables" /></div>
            <div className="space-y-1.5"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Commission % (e.g. 8)</Label><Input type="number" step="0.5" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Key specs, warranty, sealed..." /></div>
            <Button type="submit" disabled={saving} className="bg-lux-gold text-lux-navy font-bold sm:col-span-2 w-fit">{saving ? "Saving..." : "Add Product"}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-lux-navy/5">
                <TableHead>Product</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Comm%</TableHead>
                <TableHead>Earn</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Featured</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell><p className="font-semibold text-sm max-w-[220px] truncate">{p.name}</p><p className="text-xs text-gray-400">{p.slug} · {p.category}</p></TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      defaultValue={p.price}
                      className="w-24 h-8"
                      onBlur={(e) => { if (Number(e.target.value) !== p.price) updatePrice(p, e.target.value); }}
                    />
                  </TableCell>
                  <TableCell>{Math.round(p.commissionRate * 100)}%</TableCell>
                  <TableCell className="text-green-700 font-bold text-sm">KES {Math.round(p.price * p.commissionRate).toLocaleString()}</TableCell>
                  <TableCell>{p.stock}</TableCell>
                  <TableCell><Switch checked={p.isActive} onCheckedChange={() => toggle(p, "isActive")} /></TableCell>
                  <TableCell><Switch checked={p.featured} onCheckedChange={() => toggle(p, "featured")} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
