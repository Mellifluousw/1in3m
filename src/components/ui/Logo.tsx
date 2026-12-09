/** Wordmark: "1in3M" with the "1" as the single lit dot among many. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`} aria-label="1in3M">
      <svg viewBox="0 0 24 24" className="h-[1.1em] w-[1.1em]" aria-hidden="true">
        <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="4" fill="var(--color-ember)" />
      </svg>
      <span>
        1<span className="text-mist font-normal">in</span>3M
      </span>
    </span>
  )
}
