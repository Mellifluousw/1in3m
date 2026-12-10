/**
 * Jump to the top of the page at once. `html { scroll-behavior: smooth }` turns a plain
 * window.scrollTo(0, 0) into an animation that a re-render can cut short, which left new lives
 * opened near the footer on phones. 'instant' skips the animation.
 */
export function toTop(): void {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}
