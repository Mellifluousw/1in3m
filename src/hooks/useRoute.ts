import { useEffect, useState } from 'react'

/**
 * Tiny hash router. Only plain "#name" hashes are used so links survive any static host.
 * Hashes listed in VIEWS switch the page; any other hash is a section anchor on the landing page.
 */
export const VIEWS = ['start', 'life', 'sources', 'privacy', 'explore'] as const
export type View = (typeof VIEWS)[number] | 'landing'

const read = (): { view: View; anchor: string | null } => {
  const h = window.location.hash.replace(/^#/, '')
  if ((VIEWS as readonly string[]).includes(h)) return { view: h as View, anchor: null }
  return { view: 'landing', anchor: h || null }
}

export function useRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function go(hash: string) {
  if (window.location.hash === `#${hash}`) {
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' })
  } else {
    window.location.hash = hash
  }
}
