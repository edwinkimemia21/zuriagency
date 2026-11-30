import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const product = await db.product.findUnique({ where: { slug } });
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const related = await db.product.findMany({
      where: { isActive: true, category: product.category, id: { not: product.id } },
      take: 4,
      orderBy: { featured: "desc" },
    });

    return NextResponse.json({ product, related });
  } catch (error) {
    console.error("Product detail error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
