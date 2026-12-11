import { useEffect, useRef } from "react"

/* ====================================================================
   NAVIGATION « COMME UNE APP » (venue de fLow, adaptée au site FYSU)
   - les fenêtres ouvertes (menu, panier, recherche, filtre, fiche d'une note…) s'inscrivent ici :
     un retour ferme d'abord la fenêtre du dessus, puis revient à la page précédente
   - retour « intelligent » : s'il y a un historique dans le site on y revient, sinon on va à la page
     parente logique (fiche produit → liste d'où l'on vient → accueil), jamais hors du site
   ==================================================================== */

export const isHome = (p: string) => p === "/" || /^\/[a-z]{2}(-[A-Za-z]{2})?\/?$/.test(p)

/* ---------- fenêtres ouvertes ---------- */
// own = la fenêtre a ses propres gestes de côté (stories) : glisser ne fait rien tant qu'elle est ouverte
type Layer = { id: number; close: () => void; own: boolean }
const layers: Layer[] = []
let seq = 0

export const topLayer = () => layers[layers.length - 1] ?? null

/** À poser dans toute fenêtre qui s'ouvre par-dessus la page. */
export function useBackLayer(open: boolean, close: () => void, own = false) {
  const fn = useRef(close)
  fn.current = close
  useEffect(() => {
    if (!open) return
    const layer: Layer = { id: ++seq, close: () => fn.current(), own }
    layers.push(layer)
    return () => {
      const i = layers.indexOf(layer)
      if (i >= 0) layers.splice(i, 1)
    }
  }, [open, own])
}

// Une page peut intercepter le retour (par ex. revenir à l'étape d'avant dans un parcours)
let backHook: (() => boolean) | null = null
export const setBackHook = (fn: (() => boolean) | null) => {
  backHook = fn
}
export const hasBackHook = () => backHook !== null

/** Y a-t-il une fenêtre à fermer ? (inscrite ici, ou une fenêtre modale qui se ferme avec Échap) */
export const strayDialog = () =>
  typeof document === "undefined" ? null : document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]')

/** Ferme la fenêtre du dessus. Renvoie false s'il n'y en avait pas. */
export function closeTop(): boolean {
  const top = topLayer()
  if (top) {
    top.close()
    return true
  }
  if (strayDialog()) {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    return true
  }
  return false
}

/* ---------- retour en cours : la page d'arrivée doit revenir exactement là où on l'avait laissée ---------- */
let backing = 0
export const markBack = () => {
  backing = Date.now()
}
export const isBacking = () => Date.now() - backing < 2500
export const clearBack = () => {
  backing = 0
}

/* ---------- profondeur de la visite : combien de pages du site peut-on remonter ? ---------- */
const DEPTH = "fysu-nav-depth"
const LIST = "fysu-nav-list"
const read = (k: string) => {
  try {
    return sessionStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k: string, v: string) => {
  try {
    sessionStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
}
export const depth = () => Math.max(0, Number(read(DEPTH)) || 0)

// pages « liste » : c'est là qu'une fiche produit ramène quand il n'y a pas d'historique
const isList = (p: string) => !isHome(p) && !/^\/(product|music\/|games\/|admin|auth|checkout|cart|success|password|profile|legal|privacy|preferences|review)/.test(p)

/** Appelé à chaque changement de page (par ScrollMemory). */
let noted = ""
export function notePage(path: string, back: boolean, first: boolean) {
  // même page notée deux fois de suite (React rejoue parfois l'effet) : on ne compte qu'une fois
  if (path === noted) return
  noted = path
  if (!first) write(DEPTH, String(back ? Math.max(0, depth() - 1) : depth() + 1))
  if (isList(path)) write(LIST, path)
}

/** Page parente logique : fiche produit → liste d'où l'on vient → accueil. */
export function parentOf(pathname: string): string {
  if (/^\/product\//.test(pathname)) return read(LIST) || "/"
  if (/^\/music\/.+/.test(pathname)) return "/music"
  if (/^\/games\/.+/.test(pathname)) return "/games"
  if (/^\/collections\/.+/.test(pathname)) return "/"
  return "/"
}

type R = { back: () => void; push: (href: string) => void }

/** Le retour, partout pareil : flèche, glissement. */
export function smartBack(router: R, pathname: string) {
  if (backHook?.()) return
  if (closeTop()) return
  if (isHome(pathname)) return
  markBack()
  // un historique dans le site : on revient d'où l'on vient (les filtres et la recherche sont gardés)
  if (depth() > 0 && typeof window !== "undefined" && window.history.length > 1) return router.back()
  // arrivé directement sur cette page : la page parente, jamais hors du site
  write(DEPTH, "0")
  router.push(parentOf(pathname))
}
