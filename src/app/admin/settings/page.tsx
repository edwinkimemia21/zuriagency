"use client"

import { useEffect, useState } from "react"
import { Save, Settings as SettingsIcon, Loader2, AlertCircle, CheckCircle2, Lock, Sparkles } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState("")
  const [error, setError] = useState("")
  const [membershipFee, setMembershipFee] = useState("1000")
  const [directCommission, setDirectCommission] = useState("35")
  const [uplineOverride, setUplineOverride] = useState("15")
  const [minPayout, setMinPayout] = useState("1000")
  const [signupBonus, setSignupBonus] = useState("500")
  const [bonusRequired, setBonusRequired] = useState("5")
  const [quizEnabled, setQuizEnabled] = useState(true)
  const [quizReward, setQuizReward] = useState("10")
  const [quizDailyLimit, setQuizDailyLimit] = useState("5")
  const [quizReferralRequirement, setQuizReferralRequirement] = useState("5")
  const [productCommission, setProductCommission] = useState("8")
  const [deliveryNairobi, setDeliveryNairobi] = useState("200")
  const [deliveryUpcountry, setDeliveryUpcountry] = useState("300")
  const [shopEnabled, setShopEnabled] = useState(true)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordMsg, setPasswordMsg] = useState("")
  const [passwordError, setPasswordError] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); return d })
      .then((d) => {
        if (d.settings) {
          setMembershipFee(d.settings.membership_fee || "1000")
          setDirectCommission(d.settings.direct_commission || "35")
          setUplineOverride(d.settings.upline_override || "15")
          setMinPayout(d.settings.minimum_payout || d.settings.min_payout || "1000")
          setSignupBonus(d.settings.signup_bonus || "500")
          setBonusRequired(d.settings.signup_bonus_required || d.settings.bonus_required_referrals || "5")
          const enabledValue = String(d.settings.quiz_enabled || "true").toLowerCase()
          setQuizEnabled(!["false", "0", "off", "no"].includes(enabledValue))
          setQuizReward(d.settings.quiz_reward || "10")
          setQuizDailyLimit(d.settings.quiz_daily_limit || "5")
          setQuizReferralRequirement(d.settings.quiz_referral_requirement || "5")
          setProductCommission(d.settings.product_commission_default ? String(Number(d.settings.product_commission_default) > 1 ? d.settings.product_commission_default : Number(d.settings.product_commission_default) * 100) : "8")
          setDeliveryNairobi(d.settings.delivery_fee_nairobi || "200")
          setDeliveryUpcountry(d.settings.delivery_fee_upcountry || "300")
          const shopRaw = String(d.settings.shop_enabled ?? "true").toLowerCase()
          setShopEnabled(!["false", "0", "off", "no"].includes(shopRaw))
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg("")
    setError("")
    setSaving(true)
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            membership_fee: membershipFee,
            direct_commission: directCommission,
            upline_override: uplineOverride,
            minimum_payout: minPayout,
            min_payout: minPayout, // keep alias for backward compat
            signup_bonus: signupBonus,
            signup_bonus_required: bonusRequired,
            bonus_required_referrals: bonusRequired,
            quiz_enabled: quizEnabled ? "true" : "false",
            quiz_reward: quizReward,
            quiz_daily_limit: quizDailyLimit,
            quiz_referral_requirement: quizReferralRequirement,
            product_commission_default: String(Number(productCommission) > 1 ? Number(productCommission) / 100 : Number(productCommission)),
            delivery_fee_nairobi: deliveryNairobi,
            delivery_fee_upcountry: deliveryUpcountry,
            shop_enabled: shopEnabled ? "true" : "false",
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error || "Failed to save")
      else setMsg("Settings saved successfully")
    } catch {
      setError("Network error")
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMsg("")
    setPasswordError("")
    if (!currentPassword) { setPasswordError("Current password is required"); return }
    if (!newPassword) { setPasswordError("New password is required"); return }
    if (newPassword.length < 6) { setPasswordError("Password must be at least 6 characters"); return }
    if (newPassword !== confirmPassword) { setPasswordError("Passwords do not match"); return }
    setPasswordSaving(true)
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json()
      if (!res.ok) setPasswordError(data.error || "Failed to update password")
      else { setPasswordMsg("Admin password updated successfully"); setCurrentPassword(""); setNewPassword(""); setConfirmPassword("") }
    } catch { setPasswordError("Network error") }
    finally { setPasswordSaving(false) }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="h-8 w-8 animate-spin text-lux-gold" /></div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-lux-navy">Platform Settings</h1>
        <p className="text-lux-text-light mt-1">Configure platform fees, commissions, and payout rules.</p>
      </div>

      <Card className="border-lux-gold/10 shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-lg text-lux-navy flex items-center gap-2">
            <SettingsIcon className="h-5 w-5 text-lux-gold" />
            Commission & Fee Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6 max-w-lg">
            {msg && <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"><CheckCircle2 className="h-4 w-4 flex-shrink-0" />{msg}</div>}
            {error && <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"><AlertCircle className="h-4 w-4 flex-shrink-0" />{error}</div>}

            <div className="space-y-2">
              <Label htmlFor="membership-fee" className="text-lux-text">Membership Fee (KES)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-lux-text-light">KES</span>
                <Input id="membership-fee" type="number" className="pl-12 input-glow" value={membershipFee} onChange={(e) => setMembershipFee(e.target.value)} />
              </div>
              <p className="text-xs text-lux-text-light">One-time fee new members pay to join.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="direct-commission" className="text-lux-text">Direct Commission (%)</Label>
              <div className="relative">
                <Input id="direct-commission" type="number" className="pr-10 input-glow" value={directCommission} onChange={(e) => setDirectCommission(e.target.value)} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-lux-text-light">%</span>
              </div>
              <p className="text-xs text-lux-text-light">Percentage the direct referrer earns per membership.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="upline-override" className="text-lux-text">Upline Override (%)</Label>
              <div className="relative">
                <Input id="upline-override" type="number" className="pr-10 input-glow" value={uplineOverride} onChange={(e) => setUplineOverride(e.target.value)} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-lux-text-light">%</span>
              </div>
              <p className="text-xs text-lux-text-light">Percentage earned by upline on their downline&apos;s referrals.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="min-payout" className="text-lux-text">Minimum Payout (KES)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-lux-text-light">KES</span>
                <Input id="min-payout" type="number" className="pl-12 input-glow" value={minPayout} onChange={(e) => setMinPayout(e.target.value)} />
              </div>
              <p className="text-xs text-lux-text-light">Minimum amount a member can request for payout.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="signup-bonus" className="text-lux-text">Signup Bonus (KES)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-lux-text-light">KES</span>
                  <Input id="signup-bonus" type="number" className="pl-12 input-glow" value={signupBonus} onChange={(e) => setSignupBonus(e.target.value)} />
                </div>
                <p className="text-xs text-lux-text-light">Locked until 5 referrals.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bonus-required" className="text-lux-text">Bonus Unlock Referrals</Label>
                <Input id="bonus-required" type="number" className="input-glow" value={bonusRequired} onChange={(e) => setBonusRequired(e.target.value)} />
                <p className="text-xs text-lux-text-light">Referrals needed to unlock.</p>
              </div>
            </div>

            <Separator className="bg-lux-gold/10" />

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-lux-gold" />
                <h3 className="font-heading font-semibold text-lux-navy">Daily Fun Questions</h3>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-lux-gold/15 bg-lux-cream/50 p-4">
                <div>
                  <Label htmlFor="quiz-enabled" className="text-lux-text">Enable fun questions</Label>
                  <p className="text-xs text-lux-text-light mt-1">Members can answer daily trivia and earn the reward below.</p>
                </div>
                <Switch id="quiz-enabled" checked={quizEnabled} onCheckedChange={setQuizEnabled} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quiz-reward" className="text-lux-text">Reward per Correct Answer (KES)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-lux-text-light">KES</span>
                    <Input id="quiz-reward" type="number" min="0" step="1" className="pl-12 input-glow" value={quizReward} onChange={(e) => setQuizReward(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quiz-daily-limit" className="text-lux-text">Questions per Day</Label>
                  <Input id="quiz-daily-limit" type="number" min="1" max="20" step="1" className="input-glow" value={quizDailyLimit} onChange={(e) => setQuizDailyLimit(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quiz-referral-requirement" className="text-lux-text">Monthly Referrals to Unlock Earnings</Label>
                  <Input id="quiz-referral-requirement" type="number" min="0" max="50" step="1" className="input-glow" value={quizReferralRequirement} onChange={(e) => setQuizReferralRequirement(e.target.value)} />
                </div>
              </div>
              <p className="text-xs text-lux-text-light">
                Maximum daily payout: KES {(Math.max(0, Number(quizReward) || 0) * Math.max(0, Number(quizDailyLimit) || 0)).toLocaleString()}.
                Members need {(Math.max(0, Number(quizReferralRequirement) || 0)).toLocaleString()} active referral{(Number(quizReferralRequirement) || 0) === 1 ? "" : "s"} this month to unlock quiz earnings.
                Set to 0 to open to everyone.
              </p>
            </div>

            <Separator className="bg-lux-gold/10" />

            <div className="space-y-4">
              <h3 className="font-heading font-semibold text-lux-navy">Electronics Shop</h3>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-lux-gold/15 bg-lux-cream/50 p-4">
                <div>
                  <Label htmlFor="shop-enabled" className="text-lux-text">Shop open</Label>
                  <p className="text-xs text-lux-text-light mt-1">Turn off to temporarily close checkout (products stay visible to admins).</p>
                </div>
                <Switch id="shop-enabled" checked={shopEnabled} onCheckedChange={setShopEnabled} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="product-commission" className="text-lux-text">Default Product Commission (%)</Label>
                  <Input id="product-commission" type="number" min="0" max="50" step="0.5" className="input-glow" value={productCommission} onChange={(e) => setProductCommission(e.target.value)} />
                  <p className="text-xs text-lux-text-light">Paid to promoter after delivery. Per-product rate overrides this.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="delivery-nairobi" className="text-lux-text">Delivery Nairobi (KES)</Label>
                  <Input id="delivery-nairobi" type="number" min="0" step="10" className="input-glow" value={deliveryNairobi} onChange={(e) => setDeliveryNairobi(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="delivery-upcountry" className="text-lux-text">Delivery Upcountry (KES)</Label>
                  <Input id="delivery-upcountry" type="number" min="0" step="10" className="input-glow" value={deliveryUpcountry} onChange={(e) => setDeliveryUpcountry(e.target.value)} />
                </div>
              </div>
            </div>

            <Button type="submit" disabled={saving} className="bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-heading font-bold">
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-lux-gold/10 shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-lg text-lux-navy flex items-center gap-2">
            <Lock className="h-5 w-5 text-lux-gold" />
            Admin Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
            {passwordMsg && <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"><CheckCircle2 className="h-4 w-4 flex-shrink-0" />{passwordMsg}</div>}
            {passwordError && <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"><AlertCircle className="h-4 w-4 flex-shrink-0" />{passwordError}</div>}
            <div className="space-y-2">
              <Label htmlFor="current-password" className="text-lux-text">Current Password</Label>
              <Input id="current-password" type="password" className="input-glow" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <Separator className="bg-lux-gold/10" />
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-lux-text">New Password</Label>
              <Input id="new-password" type="password" className="input-glow" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-lux-text">Confirm New Password</Label>
              <Input id="confirm-password" type="password" className="input-glow" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            <Button type="submit" disabled={passwordSaving} className="bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-heading font-bold">
              {passwordSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Update Admin Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
