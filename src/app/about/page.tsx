import Link from "next/link";
import { ArrowLeft, ShieldCheck, Receipt, Truck, Store, Phone, Mail } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-lux-cream">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-lux-text-light hover:text-lux-gold transition-colors mb-8">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>

        <span className="inline-block mb-4 px-4 py-1.5 rounded-full text-sm font-bold bg-lux-navy text-white">A real business, not just a link</span>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-lux-navy mb-4">About Zuri Agency</h1>
        <p className="text-lux-text leading-relaxed">
          Zuri Agency is a Kenyan referral-income platform with a real product arm: the{" "}
          <Link href="/shop" className="text-lux-gold-dark font-bold underline">Zuri Electronics Shop</Link>. Members earn two ways —
          referral commissions (KES 350 direct + KES 150 override) and <strong>5–9% commission on every electronics sale</strong> they promote.
          Every shop order comes with an M-Pesa receipt, order tracking number, and warranty.
        </p>

        <div className="mt-8 grid sm:grid-cols-2 gap-4">
          {[
            { icon: Store, t: "Real products, real stock", d: "Phones, audio, TV, accessories. Nairobi pickup available, countrywide delivery." },
            { icon: Receipt, t: "Receipt on every order", d: "Order number (ZA-XXXXXX), M-Pesa record, printable invoice for warranty claims." },
            { icon: Truck, t: "Trackable delivery", d: "Track at /shop/track with your order number. Nairobi KES 200, upcountry KES 300." },
            { icon: ShieldCheck, t: "Warranty & returns", d: "7-day replacement for dead-on-arrival + 12–24 month manufacturer warranty. See Refund Policy." },
          ].map((x) => (
            <div key={x.t} className="bg-white rounded-xl p-5 border border-lux-gold/10 shadow-sm">
              <x.icon className="h-5 w-5 text-lux-gold mb-2" />
              <p className="font-heading font-bold text-lux-navy">{x.t}</p>
              <p className="text-sm text-lux-text-light mt-1">{x.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-white rounded-2xl border border-lux-gold/10 p-6">
          <h2 className="font-heading text-xl font-bold text-lux-navy mb-3">Business & support</h2>
          <ul className="text-sm text-lux-text space-y-2">
            <li><strong>Business:</strong> Zuri Agency — Nairobi, Kenya</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> info@zuriagency.co.ke</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> <a href="tel:+254753728292" className="text-lux-gold-dark font-semibold">+254 753 728292</a> (Mon–Sat 8am–8pm EAT)</li>
            <li><strong>Payments:</strong> M-Pesa STK Push only (no cash on delivery). Payouts to member M-Pesa.</li>
            <li><strong>How promoters earn:</strong> share your link like <code className="bg-gray-100 px-1 rounded">/shop/[product]?ref=YOURCODE</code>. Commission approves after delivery and becomes withdrawable with other earnings.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/shop" className="inline-flex items-center justify-center rounded-full bg-lux-gold px-6 h-11 font-bold text-lux-navy hover:bg-lux-gold-dark">Browse Shop</Link>
            <Link href="/refund" className="inline-flex items-center justify-center rounded-full border px-6 h-11 font-semibold text-lux-navy hover:border-lux-gold">Returns & Warranty</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
