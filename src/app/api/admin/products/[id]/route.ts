import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const { id } = await params;
    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = String(body.name).slice(0, 120);
    if (body.description !== undefined) data.description = String(body.description).slice(0, 2000);
    if (body.category !== undefined) data.category = String(body.category).slice(0, 40).toLowerCase();
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p <= 0) return NextResponse.json({ error: "Invalid price" }, { status: 400 });
      data.price = Math.round(p * 100) / 100;
    }
    if (body.compareAtPrice !== undefined) {
      data.compareAtPrice = body.compareAtPrice ? Math.round(Number(body.compareAtPrice) * 100) / 100 : null;
    }
    if (body.stock !== undefined) data.stock = Math.max(0, parseInt(String(body.stock)) || 0);
    if (body.commissionRate !== undefined) {
      let rate = Number(body.commissionRate);
      if (rate >= 1 && rate <= 50) rate = rate / 100;
      if (!Number.isFinite(rate) || rate < 0 || rate > 0.5) {
        return NextResponse.json({ error: "Commission rate must be 0-50%" }, { status: 400 });
      }
      data.commissionRate = rate;
    }
    if (body.warranty !== undefined) data.warranty = String(body.warranty).slice(0, 120);
    if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl ? String(body.imageUrl).slice(0, 500) : null;
    if (body.featured !== undefined) data.featured = body.featured === true;
    if (body.isActive !== undefined) data.isActive = body.isActive === true;

    const product = await db.product.update({ where: { id }, data: data as never });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Admin product update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const { id } = await params;
    // Soft-delete: deactivate so past orders keep history
    const product = await db.product.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Admin product delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
