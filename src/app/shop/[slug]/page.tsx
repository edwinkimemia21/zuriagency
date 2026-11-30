"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ShoppingCart, ShieldCheck, Truck, Copy, Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  commissionRate: number;
  warranty?: string | null;
  featured: boolean;
};

export default function ProductDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const refFromUrl = searchParams.get("ref");

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [refCode, setRefCode] = useState(() => {
    const fromUrl = searchParams.get("ref");
    if (fromUrl) return fromUrl.toUpperCase();
    if (typeof window !== "undefined") return (localStorage.getItem("zuri_ref") || "").toUpperCase();
    return "";
  });
  const [myCode, setMyCode] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (refFromUrl) localStorage.setItem("zuri_ref", refFromUrl.toUpperCase());
    else if (refCode) localStorage.setItem("zuri_ref", refCode);
    fetch("/api/shop/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.referralCode) setMyCode(d.referralCode);
      })
      .catch(() => {});
  }, [refFromUrl]);

  useEffect(() => {
    fetch(`/api/products/${slug}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.product) {
          setProduct(d.product);
          setRelated(d.related || []);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="min-h-screen bg-lux-cream flex items-center justify-center">Loading...</div>;
  if (!product) return <div className="min-h-screen bg-lux-cream flex items-center justify-center">Product not found. <Link href="/shop" className="ml-2 underline">Back to shop</Link></div>;

  const commission = Math.round(product.price * product.commissionRate * qty);
  const total = product.price * qty;
  const promoLink = typeof window !== "undefined" && myCode
    ? `${window.location.origin}/shop/${product.slug}?ref=${myCode}`
    : "";

  const copyPromo = () => {
    if (!promoLink) return;
    navigator.clipboard?.writeText(promoLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-lux-cream">
      {/* Breadcrumb with gradient + product image backdrop */}
      <div className="relative overflow-hidden bg-lux-navy">
        {product.imageUrl && (
          <img src={product.imageUrl} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-25" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-lux-navy via-lux-navy/85 to-lux-gold-dark/70" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6">
          <nav className="flex items-center gap-1.5 text-xs sm:text-sm text-white/70 font-medium" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-lux-gold transition-colors">Home</Link>
            <span className="text-white/40">/</span>
            <Link href="/shop" className="hover:text-lux-gold transition-colors">Shop</Link>
            <span className="text-white/40">/</span>
            <span className="capitalize">{product.category}</span>
            <span className="text-white/40">/</span>
            <span className="text-white font-semibold truncate max-w-[40vw] sm:max-w-none">{product.name}</span>
          </nav>
          <Link href="/shop" className="mt-2 inline-block text-xs text-lux-gold hover:text-white transition-colors">← Back to shop</Link>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        {refCode && (
          <div className="mt-3 bg-green-50 border border-green-200 rounded-xl px-4 py-2.5 text-sm text-green-800">
            Referred by <strong>{refCode}</strong> — they earn commission when you buy. You pay the same price.
          </div>
        )}

        <div className="mt-4 grid lg:grid-cols-2 gap-8">
          <div className="rounded-2xl bg-gray-100 h-72 sm:h-96 flex items-center justify-center relative overflow-hidden">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-8xl">📦</span>
            )}
            {product.featured && <span className="absolute top-4 left-4 bg-lux-gold text-lux-navy text-xs font-bold px-3 py-1.5 rounded-full">★ BEST SELLER</span>}
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-lux-text-light font-semibold">{product.category}</p>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-lux-navy mt-1">{product.name}</h1>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-heading font-extrabold text-3xl text-lux-navy">KES {product.price.toLocaleString()}</span>
              {product.compareAtPrice && <span className="text-gray-400 line-through">KES {product.compareAtPrice.toLocaleString()}</span>}
            </div>
            <p className="mt-2 text-sm text-green-700 font-bold bg-green-50 border border-green-200 rounded-lg px-3 py-2 inline-block">
              Promote this & earn KES {commission.toLocaleString()} ({Math.round(product.commissionRate * 100)}%)
            </p>
            <p className="mt-4 text-lux-text leading-relaxed text-sm sm:text-base">{product.description}</p>
            <p className="mt-2 text-xs text-lux-text-light">{product.stock} in stock · {product.warranty} · Receipt included</p>

            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm font-semibold">Qty:</span>
              <div className="flex items-center border rounded-full overflow-hidden">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-2 font-bold">−</button>
                <span className="px-2 font-bold min-w-[2rem] text-center">{qty}</span>
                <button onClick={() => setQty(Math.min(10, qty + 1))} className="px-4 py-2 font-bold">+</button>
              </div>
              <span className="font-heading font-bold text-lux-navy">Total: KES {total.toLocaleString()}</span>
            </div>

            <div className="mt-5 grid sm:grid-cols-2 gap-3">
              <Link href={`/shop/checkout?product=${product.slug}&qty=${qty}${refCode ? `&ref=${refCode}` : ""}`}>
                <Button className="w-full bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-bold h-12">
                  <ShoppingCart className="h-4 w-4 mr-2" /> Buy Now — KES {total.toLocaleString()}
                </Button>
              </Link>
              <Link href="/shop/track">
                <Button variant="outline" className="w-full h-12">Track Order</Button>
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-xs text-lux-text-light">
              <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" /> Nairobi KES 200 · Upcountry KES 300</span>
              <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> {product.warranty}</span>
            </div>

            {/* Promoter box */}
            <Card className="mt-6 border-lux-gold/20 bg-lux-gold-pale/40">
              <CardContent className="p-4">
                {myCode ? (
                  <>
                    <p className="font-heading font-bold text-lux-navy flex items-center gap-2"><Share2 className="h-4 w-4" /> Your promo link for this product</p>
                    <p className="text-xs text-lux-text-light mt-1">Share it — you earn KES {Math.round(product.price * product.commissionRate).toLocaleString()} per sale after delivery.</p>
                    <div className="mt-2 flex items-center gap-2 bg-white rounded-lg border px-3 py-2">
                      <code className="flex-1 text-xs truncate">{promoLink}</code>
                      <button onClick={copyPromo} className="flex h-8 w-8 items-center justify-center rounded-lg bg-lux-navy text-white">
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-heading font-bold text-lux-navy">Want to earn promoting this?</p>
                    <p className="text-xs text-lux-text-light mt-1">Join Zuri Agency and get your own promo link. Earn {Math.round(product.commissionRate * 100)}% per sale.</p>
                    <Link href="/register"><Button className="mt-2 bg-lux-navy text-white text-sm">Join & Promote</Button></Link>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="font-heading font-bold text-xl text-lux-navy mb-4">You may also like</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((r) => (
                <Link key={r.id} href={`/shop/${r.slug}${refCode ? `?ref=${refCode}` : ""}`}>
                  <Card className="hover:shadow-lg transition-shadow overflow-hidden">
                    <CardContent className="p-4">
                      {r.imageUrl ? (
                        <img src={r.imageUrl} alt={r.name} loading="lazy" className="h-24 w-full rounded-xl object-cover" />
                      ) : (
                        <div className="h-24 rounded-xl bg-lux-navy/5 flex items-center justify-center text-4xl">📦</div>
                      )}
                      <p className="mt-2 font-semibold text-sm text-lux-navy line-clamp-2 min-h-[40px]">{r.name}</p>
                      <p className="font-bold text-lux-navy">KES {r.price.toLocaleString()}</p>
                      <Badge className="mt-1 bg-green-100 text-green-800 border-green-200 text-[11px]">Earn KES {Math.round(r.price * r.commissionRate).toLocaleString()}</Badge>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
