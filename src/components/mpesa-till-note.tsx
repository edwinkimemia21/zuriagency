export const MPESA_TILL_NAME = "PRISM BYTEPRO SOLUTIONS"

export function MpesaTillNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11px] leading-relaxed ${className}`}>
      You&apos;ll see <span className="font-semibold">{MPESA_TILL_NAME}</span> on the M-Pesa prompt
    </p>
  )
}
