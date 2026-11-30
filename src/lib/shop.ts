import { db } from "@/lib/db";

export const DEFAULT_PRODUCT_COMMISSION_RATE = 0.08;
export const NAIROBI_DELIVERY_FEE = 200;
export const UPCOUNTRY_DELIVERY_FEE = 300;

const NAIROBI_ALIASES = ["nairobi", "nairobi county"];

export async function getShopSettings(): Promise<{
  defaultCommissionRate: number;
  nairobiFee: number;
  upcountryFee: number;
  shopEnabled: boolean;
}> {
  try {
    const rows = await db.setting.findMany({
      where: {
        key: {
          in: [
            "product_commission_default",
            "delivery_fee_nairobi",
            "delivery_fee_upcountry",
            "shop_enabled",
          ],
        },
      },
    });
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value;
    const defRate = parseFloat(map.product_commission_default ?? "");
    const nairobiFee = parseFloat(map.delivery_fee_nairobi ?? "");
    const upcountryFee = parseFloat(map.delivery_fee_upcountry ?? "");
    const enabledRaw = (map.shop_enabled ?? "true").trim().toLowerCase();
    return {
      defaultCommissionRate:
        Number.isFinite(defRate) && defRate > 0 && defRate < 1
          ? defRate
          : defRate >= 1 && defRate <= 50
            ? defRate / 100
            : DEFAULT_PRODUCT_COMMISSION_RATE,
      nairobiFee:
        Number.isFinite(nairobiFee) && nairobiFee >= 0
          ? Math.round(nairobiFee)
          : NAIROBI_DELIVERY_FEE,
      upcountryFee:
        Number.isFinite(upcountryFee) && upcountryFee >= 0
          ? Math.round(upcountryFee)
          : UPCOUNTRY_DELIVERY_FEE,
      shopEnabled: !["false", "0", "off", "no"].includes(enabledRaw),
    };
  } catch {
    return {
      defaultCommissionRate: DEFAULT_PRODUCT_COMMISSION_RATE,
      nairobiFee: NAIROBI_DELIVERY_FEE,
      upcountryFee: UPCOUNTRY_DELIVERY_FEE,
      shopEnabled: true,
    };
  }
}

export function getDeliveryFee(county: string | undefined | null, nairobiFee: number, upcountryFee: number): number {
  const c = (county || "").trim().toLowerCase();
  if (NAIROBI_ALIASES.includes(c)) return nairobiFee;
  return upcountryFee;
}

export function generateOrderNumber(): string {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `ZA-${rand}`;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function productPromoLink(baseUrl: string, slug: string, referralCode: string): string {
  const base = baseUrl.replace(/\/$/, "");
  return `${base}/shop/${slug}?ref=${referralCode}`;
}
