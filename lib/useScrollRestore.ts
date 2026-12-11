"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"

/* ====================================================================
   RETOUR SANS PERTE DE PLACE
   Quand on ouvre un produit puis qu'on revient (flèche retour), la page retrouve sa position
   et ses filtres. (Les pages se chargent après coup : le navigateur seul ne sait pas le faire.)
   ==================================================================== */

// La position de défilement est maintenant retenue pour toutes les pages par components/ScrollMemory.tsx.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useScrollRestore(_ready: boolean) {}

// les filtres choisis sont gardés pendant la visite
export function usePersistedFilters<T extends object>(initial: T): [T, (f: T) => void] {
  const pathname = usePathname() ?? ""
  const key = `fysu-filters:${pathname}`
  const [filters, setFilters] = useState<T>(initial)
  const loaded = useRef(false)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) setFilters({ ...initial, ...JSON.parse(raw) })
    } catch {}
    loaded.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    if (!loaded.current) return
    try {
      sessionStorage.setItem(key, JSON.stringify(filters))
    } catch {}
  }, [filters, key])

  return [filters, setFilters]
}
