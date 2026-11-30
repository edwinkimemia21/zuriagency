"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, Plus, Pencil, Search, ImagePlus, Trash2 } from "lucide-react";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  commissionRate: number;
  featured: boolean;
  isActive: boolean;
  description?: string | null;
  warranty?: string | null;
  imageUrl?: string | null;
};

const EMPTY_FORM = {
  name: "",
  category: "audio",
  price: "",
  compareAtPrice: "",
  stock: "100",
  commissionRate: "8",
  warranty: "12 months warranty",
  description: "",
  imageUrl: "",
  featured: false,
  isActive: true,
};

function ImageField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const upload = async (f: File) => {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Upload failed");
      } else {
        onChange(d.url);
      }
    } catch {
      setError("Upload failed. Check your connection.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label>Product image</Label>
      <div className="flex items-start gap-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-gray-50">
          {value ? (
            <img src={value} alt="Product preview" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-gray-300" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://… or upload a file"
          />
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {uploading ? "Uploading…" : "Upload image"}
            </Button>
            {value && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
                Clear
              </Button>
            )}
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <p className="text-xs text-gray-400">JPG, PNG, WebP or GIF · max 5MB</p>
        </div>
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products");
      const d = await res.json();
      setProducts(d.products || []);
    } catch {
      // keep previous data
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, search]);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const setEdit = (k: string, v: string | boolean) =>
    setEditForm((f) => ({ ...f, [k]: v }));

  const payloadOf = (f: typeof EMPTY_FORM) => ({
    name: f.name,
    price: Number(f.price),
    compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : null,
    category: f.category,
    stock: Number(f.stock),
    commissionRate: Number(f.commissionRate),
    warranty: f.warranty,
    description: f.description,
    imageUrl: f.imageUrl || null,
    featured: f.featured,
    isActive: f.isActive,
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadOf(form)),
      });
      const d = await res.json();
      if (!res.ok) setMsg(d.error || "Failed");
      else {
        setMsg(`Created ${d.product.slug}`);
        setForm(EMPTY_FORM);
        load();
      }
    } catch {
      setMsg("Network error");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setEditError("");
    setEditForm({
      name: p.name,
      category: p.category,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
      stock: String(p.stock),
      commissionRate: String(Math.round(p.commissionRate * 100)),
      warranty: p.warranty || "",
      description: p.description || "",
      imageUrl: p.imageUrl || "",
      featured: p.featured,
      isActive: p.isActive,
    });
  };

  const saveEdit = async () => {
    if (!editing) return;
    setEditSaving(true);
    setEditError("");
    try {
      const res = await fetch(`/api/admin/products/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadOf(editForm)),
      });
      const d = await res.json();
      if (!res.ok) {
        setEditError(d.error || "Update failed");
      } else {
        setEditing(null);
        load();
      }
    } catch {
      setEditError("Network error");
    } finally {
      setEditSaving(false);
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

  const deactivate = async (p: Product) => {
    if (!confirm(`Deactivate "${p.name}"? It will be hidden from the shop.`)) return;
    await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    load();
  };

  if (loading)
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-lux-gold" />
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-lux-navy">
            Shop Products ({products.length})
          </h1>
          <p className="text-sm text-lux-text-light">
            Add electronics members can promote. Commission % is paid to the promoter after
            delivery.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lux-navy">
            <Plus className="h-5 w-5" /> Add Product
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
            {msg && (
              <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700 sm:col-span-2">
                {msg}
              </p>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Oraimo FreePods Pro"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Price (KES)</Label>
              <Input
                type="number"
                min="1"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Was price (KES, optional)</Label>
              <Input
                type="number"
                min="0"
                value={form.compareAtPrice}
                onChange={(e) => set("compareAtPrice", e.target.value)}
                placeholder="e.g. 4999"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                placeholder="phones / audio / tv / accessories / wearables"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Stock</Label>
              <Input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => set("stock", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Commission % (e.g. 8)</Label>
              <Input
                type="number"
                step="0.5"
                min="0"
                max="50"
                value={form.commissionRate}
                onChange={(e) => set("commissionRate", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Warranty</Label>
              <Input value={form.warranty} onChange={(e) => set("warranty", e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Key specs, warranty, sealed…"
                rows={2}
              />
            </div>
            <div className="sm:col-span-2">
              <ImageField value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
            </div>
            <div className="flex items-center gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.featured} onCheckedChange={(v) => set("featured", v)} />
                Featured
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} />
                Active
              </label>
              <Button
                type="submit"
                disabled={saving}
                className="ml-auto bg-lux-gold font-bold text-lux-navy"
              >
                {saving ? "Saving…" : "Add Product"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <div className="min-w-[860px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-lux-navy/5">
                    <TableHead className="w-64">Product</TableHead>
                    <TableHead className="w-28">Price</TableHead>
                    <TableHead className="w-20">Comm</TableHead>
                    <TableHead className="w-24">Stock</TableHead>
                    <TableHead className="w-20">Active</TableHead>
                    <TableHead className="w-24">Featured</TableHead>
                    <TableHead className="w-32 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-8 text-center text-sm text-gray-400">
                        No products match.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((p) => (
                      <TableRow key={p.id} className="align-middle">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-gray-50">
                              {p.imageUrl ? (
                                <img
                                  src={p.imageUrl}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <ImagePlus className="h-4 w-4 text-gray-300" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[220px] truncate text-sm font-semibold" title={p.name}>
                                {p.name}
                              </p>
                              <p className="truncate text-xs text-gray-400">
                                {p.slug} · {p.category}
                                {!p.isActive && (
                                  <Badge className="ml-1 border-red-200 bg-red-50 text-[10px] text-red-600">
                                    hidden
                                  </Badge>
                                )}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="whitespace-nowrap text-sm font-bold">
                            KES {p.price.toLocaleString()}
                          </p>
                          <p className="whitespace-nowrap text-xs text-green-700">
                            Earn KES {Math.round(p.price * p.commissionRate).toLocaleString()}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm">{Math.round(p.commissionRate * 100)}%</TableCell>
                        <TableCell className="text-sm">{p.stock}</TableCell>
                        <TableCell>
                          <Switch checked={p.isActive} onCheckedChange={() => toggle(p, "isActive")} />
                        </TableCell>
                        <TableCell>
                          <Switch checked={p.featured} onCheckedChange={() => toggle(p, "featured")} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => openEdit(p)}>
                              <Pencil className="h-3 w-3" /> Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs text-red-600 hover:bg-red-50"
                              onClick={() => deactivate(p)}
                              title="Hide from shop"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lux-navy">Edit product</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {editError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
                {editError}
              </p>
            )}
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={editForm.name} onChange={(e) => setEdit("name", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Price (KES)</Label>
                <Input
                  type="number"
                  min="1"
                  value={editForm.price}
                  onChange={(e) => setEdit("price", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Was price (KES)</Label>
                <Input
                  type="number"
                  min="0"
                  value={editForm.compareAtPrice}
                  onChange={(e) => setEdit("compareAtPrice", e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input value={editForm.category} onChange={(e) => setEdit("category", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Stock</Label>
                <Input
                  type="number"
                  min="0"
                  value={editForm.stock}
                  onChange={(e) => setEdit("stock", e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Commission %</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={editForm.commissionRate}
                  onChange={(e) => setEdit("commissionRate", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Warranty</Label>
                <Input value={editForm.warranty} onChange={(e) => setEdit("warranty", e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={editForm.description}
                onChange={(e) => setEdit("description", e.target.value)}
                rows={3}
              />
            </div>
            <ImageField value={editForm.imageUrl} onChange={(url) => setEdit("imageUrl", url)} />
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={editForm.featured}
                  onCheckedChange={(v) => setEdit("featured", v)}
                />
                Featured
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={editForm.isActive}
                  onCheckedChange={(v) => setEdit("isActive", v)}
                />
                Active
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={editSaving}>
              Cancel
            </Button>
            <Button
              onClick={saveEdit}
              disabled={editSaving}
              className="bg-lux-gold font-bold text-lux-navy"
            >
              {editSaving ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
