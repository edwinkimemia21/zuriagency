import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { slugify } from "@/lib/shop";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const products = await db.product.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ products });
  } catch (error) {
    console.error("Admin products GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const body = await request.json();
    const { name, description, category, price, compareAtPrice, stock, commissionRate, warranty, imageUrl, featured, isActive } = body;

    if (!name || typeof name !== "string" || name.trim().length < 3) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      return NextResponse.json({ error: "Valid price is required" }, { status: 400 });
    }

    let slugBase = slugify(name);
    if (!slugBase) slugBase = `product-${Date.now()}`;
    let slug = slugBase;
    let n = 2;
    while (await db.product.findUnique({ where: { slug } })) {
      slug = `${slugBase}-${n++}`;
    }

    let rate = Number(commissionRate);
    if (!Number.isFinite(rate)) rate = 0.08;
    if (rate >= 1 && rate <= 50) rate = rate / 100;
    if (rate < 0 || rate > 0.5) rate = 0.08;

    const product = await db.product.create({
      data: {
        name: name.trim().slice(0, 120),
        slug,
        description: String(description || "").slice(0, 2000),
        category: String(category || "general").slice(0, 40).toLowerCase(),
        price: Math.round(priceNum * 100) / 100,
        compareAtPrice: compareAtPrice ? Math.round(Number(compareAtPrice) * 100) / 100 : null,
        stock: Math.max(0, parseInt(String(stock ?? "100")) || 0),
        commissionRate: rate,
        warranty: String(warranty || "12 months warranty").slice(0, 120),
        imageUrl: imageUrl ? String(imageUrl).slice(0, 500) : null,
        featured: featured === true,
        isActive: isActive !== false,
      },
    });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Admin product create error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
