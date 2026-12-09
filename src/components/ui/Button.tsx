import type { ComponentProps, ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'quiet'
const base =
  'inline-flex min-h-12 items-center justify-center gap-3 rounded-full px-7 text-label font-semibold tracking-[0.06em] transition-[background,color,border-color,transform] duration-300 ease-cine active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100'
const variants: Record<Variant, string> = {
  primary: 'bg-ember text-ink hover:bg-paper',
  ghost: 'border border-paper/25 text-paper hover:border-paper hover:bg-paper/5',
  quiet: 'px-0 text-paper/80 hover:text-ember tracking-normal font-medium',
}

type Common = { variant?: Variant; children: ReactNode; className?: string; arrow?: boolean }
const Arrow = () => (
  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function LinkButton({ variant = 'primary', children, className = '', arrow, ...rest }: Common & ComponentProps<'a'>) {
  return (
    <a className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
      {arrow && <Arrow />}
    </a>
  )
}

export function Button({ variant = 'primary', children, className = '', arrow, ...rest }: Common & ComponentProps<'button'>) {
  return (
    <button type="button" className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
      {arrow && <Arrow />}
    </button>
  )
}
