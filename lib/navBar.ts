import { useSyncExternalStore } from "react"

/* ====================================================================
   LA BARRE DU BAS S'ADAPTE À LA PAGE
   Une page peut lui confier une action (exemple : la fiche produit y met « Précommander »).
   setNavAction({...}) pour l'afficher, setNavAction(null) pour la retirer.
   Le nom affiché dans la barre vient des repères  data-nav="…"  posés sur les sections.
   ==================================================================== */

export type NavAction = { label: string; sub?: string; onClick: () => void }

let action: NavAction | null = null
const subs = new Set<() => void>()

export function setNavAction(a: NavAction | null) {
  if (a === action) return
  action = a
  subs.forEach((f) => f())
}

export const useNavAction = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => action,
    () => null
  )
