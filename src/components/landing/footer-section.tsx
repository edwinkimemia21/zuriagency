"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Mail, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const footerNav = [
  { label: "Home", href: "/" },
  { label: "Electronics Shop", href: "/shop" },
  { label: "Track Order", href: "/shop/track" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Earnings", href: "/earnings" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "About Us", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
]

export function SiteFooter() {
  const pathname = usePathname()
  const isDashboard = pathname.startsWith("/dashboard") || pathname.startsWith("/admin")
  const isLandingPage = pathname.startsWith("/offer") || pathname.startsWith("/go") || pathname.startsWith("/lp")
  const [email, setEmail] = useState("")
  const [subscribed, setSubscribed] = useState(false)

  if (isDashboard || isLandingPage) return null

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    setSubscribed(true)
    setTimeout(() => { setSubscribed(false); setEmail("") }, 3000)
  }

  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <img src="/logo.png" alt="Zuri Agency" className="h-10 w-auto object-contain" />
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">Refer. Earn. Grow. Your Network, Your Income. Built for Kenyans, by Kenyans.</p>
            <div className="mt-5">
              <p className="text-sm text-gray-400 mb-3">Get referral tips &amp; platform updates</p>
              {subscribed ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-lux-gold">
                  <Check className="h-4 w-4" /> Subscribed!
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-10 rounded-lg bg-white/10 border-white/10 text-white placeholder:text-gray-500 text-sm flex-1 focus:ring-lux-gold focus:border-lux-gold"
                  />
                  <Button type="submit" className="bg-lux-gold hover:bg-lux-gold-dark text-white font-semibold text-sm h-10 px-4 rounded-lg flex-shrink-0 transition-colors">
                    Subscribe
                  </Button>
                </form>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-heading font-bold text-white mb-4">Quick Links</h4>
            <ul className="space-y-3">
              {footerNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-sm text-gray-400 hover:text-lux-gold transition-colors hover:translate-x-1 inline-block">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-white mb-4">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm text-gray-400"><Mail className="h-4 w-4 flex-shrink-0" /> info@zuriagency.co.ke</li>
              <li className="text-xs text-gray-500 pt-1">Nairobi, Kenya · Mon–Sat 8am–8pm EAT<br />M-Pesa Till · Receipts on every order</li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-white mb-4">Legal</h4>
            <ul className="space-y-3">
              <li><Link href="/terms" className="text-sm text-gray-400 hover:text-lux-gold transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy" className="text-sm text-gray-400 hover:text-lux-gold transition-colors">Privacy Policy</Link></li>
              <li><Link href="/refund" className="text-sm text-gray-400 hover:text-lux-gold transition-colors">Refund Policy</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">&copy; {new Date().getFullYear()} Zuri Agency. All Rights Reserved.</p>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-4 bg-lux-navy rounded-sm" />
            <div className="h-1.5 w-4 bg-lux-gold rounded-sm" />
            <div className="h-1.5 w-4 bg-lux-navy-dark rounded-sm" />
            <span className="text-xs text-gray-500 ml-1">100% Kenyan</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
