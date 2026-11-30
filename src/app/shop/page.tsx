"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShoppingCart, BadgePercent, Truck, ShieldCheck, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  price: number;
  compareAtPrice?: number | null;
  imageUrl?: string | null;
  stock: number;
  featured: boolean;
  commissionRate: number;
  warranty?: string | null;
};

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "phones", label: "Phones" },
  { key: "audio", label: "Audio" },
  { key: "accessories", label: "Accessories" },
  { key: "tv", label: "TV" },
  { key: "wearables", label: "Wearables" },
  { key: "computing", label: "Computing" },
];

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [refCode, setRefCode] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return (params.get("ref") || localStorage.getItem("zuri_ref") || "").toUpperCase();
  });

  useEffect(() => {
    if (refCode) localStorage.setItem("zuri_ref", refCode);
  }, [refCode]);

  useEffect(() => {
    const q = new URLSearchParams();
    if (category !== "all") q.set("category", category);
    if (search.trim()) q.set("search", search.trim());
    fetch(`/api/products?${q.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setProducts(d.products || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [category, search]);

  const featured = useMemo(() => products.filter((p) => p.featured).slice(0, 3), [products]);

  return (
    <div className="min-h-screen bg-lux-cream">
      {/* Header with image backdrop */}
      <div className="relative overflow-hidden bg-lux-navy text-white">
        <img src="https://images.unsplash.com/photo-1498049794561-7780e7231661?q=80&w=1600&auto=format&fit=crop" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-r from-lux-navy via-lux-navy/90 to-lux-navy/60" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <Badge className="mb-3 bg-lux-gold text-lux-navy font-bold">ZURI ELECTRONICS SHOP</Badge>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl">
            Genuine Electronics. <span className="text-lux-gold">M-Pesa Checkout.</span>
          </h1>
          <p className="mt-2 text-white/70 max-w-2xl">
            Phones, audio, TV & accessories with warranty and receipt. Members earn{" "}
            <strong className="text-lux-gold">5–9% commission</strong> on every product they promote.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1 bg-white/10 rounded-full px-3 py-1.5"><Truck className="h-3.5 w-3.5 text-lux-gold" /> Nairobi KES 200 · Upcountry KES 300</span>
            <span className="inline-flex items-center gap-1 bg-white/10 rounded-full px-3 py-1.5"><ShieldCheck className="h-3.5 w-3.5 text-lux-gold" /> Warranty + Receipt on every order</span>
            <span className="inline-flex items-center gap-1 bg-white/10 rounded-full px-3 py-1.5"><BadgePercent className="h-3.5 w-3.5 text-lux-gold" /> Promote & earn commission</span>
          </div>
          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <Link href="/shop/track"><Button variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white hover:text-lux-navy">Track Order</Button></Link>
            <Link href="/dashboard/shop"><Button className="bg-lux-gold text-lux-navy font-bold hover:bg-lux-gold-dark">Promote & Earn</Button></Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Search phones, earbuds, TV..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${category === c.key ? "bg-lux-navy text-white" : "bg-white text-lux-navy border border-gray-200 hover:border-lux-gold"}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 text-lux-text-light">No products found. Try another search.</div>
        ) : (
          <>
            {featured.length > 0 && category === "all" && !search && (
              <div className="mb-8">
                <h2 className="font-heading font-bold text-xl text-lux-navy mb-4 flex items-center gap-2"><Star className="h-5 w-5 text-lux-gold" /> Best Sellers</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {featured.map((p) => (
                    <ProductCard key={p.id} product={p} refCode={refCode} />
                  ))}
                </div>
              </div>
            )}
            <h2 className="font-heading font-bold text-xl text-lux-navy mb-4">All Products ({products.length})</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} refCode={refCode} />
              ))}
            </div>
          </>
        )}

        {/* Trust strip */}
        <div className="mt-12 grid sm:grid-cols-3 gap-4">
          {[
            { t: "Pay with M-Pesa", d: "STK push to your phone. Pay on delivery available outside Nairobi." },
            { t: "Warranty + Receipt", d: "Every order gets an invoice, warranty card and order tracking number." },
            { t: "Real business, real stock", d: "Nairobi pickup available. WhatsApp support Mon–Sat 8am–8pm." },
          ].map((x) => (
            <Card key={x.t} className="border-lux-gold/15">
              <CardContent className="p-5">
                <p className="font-heading font-bold text-lux-navy flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-lux-gold" /> {x.t}</p>
                <p className="text-sm text-lux-text-light mt-1">{x.d}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, refCode }: { product: Product; refCode: string }) {
  const commission = Math.round(product.price * product.commissionRate);
  const discount = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;
  const href = refCode ? `/shop/${product.slug}?ref=${refCode}` : `/shop/${product.slug}`;

  return (
    <Card className="overflow-hidden border-0 shadow-md hover:shadow-xl transition-all card-lift group">
      <Link href={href}>
        <div className="relative h-44 bg-gray-100 overflow-hidden">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-lux-navy to-lux-navy-light flex items-center justify-center">
              <span className="text-5xl">📦</span>
            </div>
          )}
          {discount > 0 && (
            <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">-{discount}%</span>
          )}
          {product.featured && (
            <span className="absolute top-3 right-3 bg-lux-gold text-lux-navy text-xs font-bold px-2 py-1 rounded-full">★ BEST SELLER</span>
          )}
          <span className="absolute bottom-3 right-3 bg-white/90 text-lux-navy text-[11px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
            <ShoppingCart className="h-3 w-3" /> Earn KES {commission.toLocaleString()}
          </span>
        </div>
      </Link>
      <CardContent className="p-4">
        <p className="text-[11px] uppercase tracking-wider text-lux-text-light font-semibold">{product.category}</p>
        <Link href={href}>
          <h3 className="font-heading font-bold text-lux-navy text-[15px] leading-snug mt-1 group-hover:text-lux-gold-dark line-clamp-2 min-h-[42px]">{product.name}</h3>
        </Link>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-heading font-extrabold text-lg text-lux-navy">KES {product.price.toLocaleString()}</span>
          {product.compareAtPrice && (
            <span className="text-xs text-gray-400 line-through">KES {product.compareAtPrice.toLocaleString()}</span>
          )}
        </div>
        <p className="text-xs text-green-700 font-semibold mt-1">Promoters earn KES {commission.toLocaleString()} ({Math.round(product.commissionRate * 100)}%)</p>
        <p className="text-xs text-lux-text-light mt-1">{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"} · {product.warranty}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href={href}><Button variant="outline" className="w-full text-sm">Details</Button></Link>
          <Link href={refCode ? `/shop/checkout?product=${product.slug}&qty=1&ref=${refCode}` : `/shop/checkout?product=${product.slug}&qty=1`}>
            <Button className="w-full bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-bold text-sm">Buy Now</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
