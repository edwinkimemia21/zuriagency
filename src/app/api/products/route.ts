import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const featured = searchParams.get("featured");

    const where: Record<string, unknown> = { isActive: true };
    if (category && category !== "all") where.category = category;
    if (featured === "true") where.featured = true;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const products = await db.product.findMany({
      where: where as never,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 100,
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Products list error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
