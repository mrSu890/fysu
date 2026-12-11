"use client"

import { useEffect, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"
import { haptic } from "@/lib/haptics"
import { hasBackHook, isHome, smartBack, strayDialog, topLayer } from "@/lib/nav"

/**
 * Glisser vers la droite N'IMPORTE OÙ pour revenir (venu de fLow, adapté au site FYSU) :
 *  - une fenêtre ouverte (menu, panier, recherche, filtre, fiche d'une note…) → elle se ferme ;
 *  - une page → la page précédente (sur l'accueil, rien).
 * La page suit le doigt ; assez loin (ou d'un geste vif) on lâche et on revient, sinon elle se remet en place.
 *
 * Le geste est laissé à ce qui se fait déjà glisser à cet endroit : la pile et le carrousel de l'accueil,
 * une story, une bande qui défile de côté (sauf si elle est tout au début), un champ de texte, un jeu,
 * et tout ce qui porte data-no-swipe-back.
 */
const OWN = ["input, textarea, select, [contenteditable]", "canvas", "[data-no-swipe-back]", ".leaflet-container", ".maplibregl-map"].join(",")

// pages où le geste n'existe pas (l'admin a ses propres glisser-déposer, les jeux se jouent au doigt)
const OFF = /^\/(admin|games\/.+)/

/** Une bande qui défile de côté et qui n'est pas au début : le doigt la fait défiler, il ne revient pas en arrière. */
function scrolledAside(el: Element | null) {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (!(e instanceof HTMLElement)) continue
    if (e.scrollWidth > e.clientWidth + 2) {
      const ox = getComputedStyle(e).overflowX
      if ((ox === "auto" || ox === "scroll") && e.scrollLeft > 2) return true
    }
  }
  return false
}

/** Un élément qui gère lui-même le doigt de côté (touch-action : none ou pan-y) : la pile de l'accueil, une story… */
function ownsTouch(el: Element | null) {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const ta = getComputedStyle(e).touchAction
    if (ta === "none" || ta === "pan-y") return true
  }
  return false
}

/**
 * Ce qui suit le doigt quand c'est la page qui revient.
 * On ne déplace pas la page d'un bloc : un élément déplacé décroche tout ce qui est fixé à l'écran à l'intérieur
 * (la barre du haut, la barre d'achat). On déplace donc les blocs qui ne contiennent rien de fixe ;
 * ce qui est fixé à l'écran ne bouge pas, comme la barre du haut dans fLow.
 */
function pageParts(): HTMLElement[] {
  const root = document.getElementById("fysu-page")
  if (!root) return []
  const holds = new Set<Element>() // les blocs qui contiennent quelque chose de fixe
  const fixed = new Set<Element>()
  const scan = (el: Element) => {
    for (const c of Array.from(el.children)) {
      if (!(c instanceof HTMLElement)) continue
      // offsetParent vaut null pour un élément fixe ou caché : on ne lit le style que dans ce cas (rapide)
      if (c.offsetParent === null) {
        const cs = getComputedStyle(c)
        if (cs.display === "none") continue
        if (cs.position === "fixed") {
          fixed.add(c)
          for (let p: Element | null = c.parentElement; p && p !== root; p = p.parentElement) holds.add(p)
          continue
        }
      }
      scan(c)
    }
  }
  scan(root)
  const out: HTMLElement[] = []
  const pick = (el: Element) => {
    for (const c of Array.from(el.children)) {
      if (!(c instanceof HTMLElement) || fixed.has(c)) continue
      if (holds.has(c)) pick(c)
      else if (c.offsetParent !== null || getComputedStyle(c).display !== "none") out.push(c)
    }
  }
  pick(root)
  return out
}

const calm = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.classList.contains("a11y-calm") ||
  document.documentElement.classList.contains("a11y-focus")

export default function SwipeBack() {
  const router = useRouter()
  const path = usePathname() ?? "/"
  const ctx = useRef({ router, path })
  ctx.current = { router, path }

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true
    // Dans Safari, le bord gauche appartient déjà au navigateur (son propre retour)
    const edgeIsSafari = ios && !standalone

    type St = { x: number; y: number; active: boolean; decided: boolean; armed: boolean; dx: number; parts: HTMLElement[]; page: boolean; v: number; lx: number; lt: number }
    const st: St = { x: 0, y: 0, active: false, decided: false, armed: false, dx: 0, parts: [], page: false, v: 0, lx: 0, lt: 0 }

    /** Qu'est-ce qui reviendrait en arrière ? "window" = une fenêtre ouverte, "page" = la page, null = rien. */
    const kind = (): "window" | "page" | null => {
      const top = topLayer()
      if (top) return top.own ? null : "window"
      if (strayDialog()) return "window"
      // l'écran est bloqué par autre chose (chargement d'arrivée…) : on ne touche à rien
      if (document.body.style.overflow === "hidden") return null
      const { path: p } = ctx.current
      if (OFF.test(p)) return null
      if (isHome(p) && !hasBackHook()) return null
      return "page"
    }

    /** L'élément qui suit le doigt pour une fenêtre : son panneau s'il est marqué, sinon la fenêtre modale. */
    const windowPart = (): HTMLElement[] => {
      const marked = document.querySelectorAll<HTMLElement>("[data-back-layer]")
      const el = marked.length ? marked[marked.length - 1] : strayDialog()
      return el ? [el] : []
    }

    const clear = (parts: HTMLElement[], animate: boolean) => {
      for (const el of parts) {
        el.style.transition = animate ? "translate 0.42s cubic-bezier(0.32, 0.72, 0, 1)" : "none"
        el.style.translate = ""
      }
      setTimeout(() => {
        for (const el of parts) {
          el.style.transition = ""
          el.style.willChange = ""
        }
      }, animate ? 450 : 30)
    }

    const start = (e: TouchEvent) => {
      st.active = false
      if (e.touches.length !== 1) return
      const t = e.touches[0]
      if (edgeIsSafari && t.clientX < 24) return
      const target = e.target as Element | null
      const k = kind()
      if (!k) return
      // dans une fenêtre, seuls les champs et les zones marquées gardent le geste
      if (target?.closest?.(OWN) && t.clientX > 28) return
      if (t.clientX > 28 && scrolledAside(target)) return
      if (k === "page" && t.clientX > 28 && ownsTouch(target)) return
      Object.assign(st, { x: t.clientX, y: t.clientY, active: true, decided: false, armed: false, dx: 0, parts: [], page: k === "page", v: 0, lx: t.clientX, lt: Date.now() })
    }

    const move = (e: TouchEvent) => {
      if (!st.active) return
      const t = e.touches[0]
      const dx = t.clientX - st.x
      const dy = t.clientY - st.y
      if (!st.decided) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        st.decided = true
        // un geste vertical (défilement) ou vers la gauche : ce n'est pas un retour
        if (dx <= 0 || Math.abs(dy) * 1.15 > Math.abs(dx)) {
          st.active = false
          return
        }
        if (!calm()) {
          st.parts = st.page ? pageParts() : windowPart()
          for (const el of st.parts) {
            el.style.willChange = "translate"
            el.style.transition = "none"
          }
        }
      }
      if (e.cancelable) e.preventDefault()
      const now = Date.now()
      st.v = (t.clientX - st.lx) / Math.max(1, now - st.lt)
      st.lx = t.clientX
      st.lt = now
      st.dx = Math.max(0, dx)
      const armed = st.dx > window.innerWidth * 0.32
      if (armed !== st.armed) {
        st.armed = armed
        if (armed) haptic(8)
      }
      // « translate » (et non « transform ») : les animations de l'élément continuent de s'appliquer par-dessus
      for (const el of st.parts) el.style.translate = `${st.dx}px 0`
    }

    const end = () => {
      if (!st.active) return
      st.active = false
      const parts = st.parts
      if (!st.decided) return
      // assez loin, ou un geste vif vers la droite
      const go = st.armed || (st.v > 0.55 && st.dx > 40)
      if (!go) return clear(parts, true)
      for (const el of parts) {
        el.style.transition = "translate 0.26s cubic-bezier(0.32, 0.72, 0, 1)"
        el.style.translate = `${window.innerWidth}px 0`
      }
      const page = st.page
      const from = location.pathname + location.search
      const { router: r, path: p } = ctx.current
      setTimeout(() => {
        smartBack(r, p)
        // une fenêtre se démonte d'elle-même ; si elle est encore là (rien ne s'est fermé), elle revient à sa place
        if (!page) return void setTimeout(() => clear(parts.filter((el) => el.isConnected), false), 700)
        // une page : dès que la page précédente est là, elle apparaît en fondu (jamais d'écran vide)
        const t0 = Date.now()
        const show = () => {
          if (location.pathname + location.search === from && Date.now() - t0 < 900) return void requestAnimationFrame(show)
          clear(parts.filter((el) => el.isConnected), false)
          if (location.pathname + location.search === from) return
          const slide = calm() ? "none" : "translateX(-24px)"
          for (const k of pageParts()) k.animate([{ opacity: 0, transform: slide }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(0.16, 1, 0.3, 1)" })
        }
        requestAnimationFrame(show)
      }, parts.length ? 200 : 0)
    }

    window.addEventListener("touchstart", start, { passive: true })
    window.addEventListener("touchmove", move, { passive: false })
    window.addEventListener("touchend", end)
    window.addEventListener("touchcancel", end)
    return () => {
      window.removeEventListener("touchstart", start)
      window.removeEventListener("touchmove", move)
      window.removeEventListener("touchend", end)
      window.removeEventListener("touchcancel", end)
    }
  }, [])

  return null
}
