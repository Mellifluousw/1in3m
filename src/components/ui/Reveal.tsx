import type { ReactNode } from 'react'

/**
 * Content is always visible: nothing waits for the scroll to appear (taste rule: no scroll reveals,
 * so a fast scroll, a print or a screenshot never meets an empty screen). The hero keeps its one entrance.
 * `delay` is kept so callers need not change.
 */
export function Reveal({ children, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={className}>{children}</div>
}
