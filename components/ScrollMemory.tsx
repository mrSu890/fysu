"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { clearBack, isBacking, markBack, notePage } from "@/lib/nav"

/*
 * Revenir en arrière ramène EXACTEMENT où l'on était : chaque page retient sa position,
 * et au retour on y revient dès que le contenu est assez haut (les photos se chargent petit à petit).
 * (Venu de fLow. Remplace l'ancienne mémoire du site, qui ne couvrait que trois pages.)
 */
const KEY = "fysu-scroll"
const pos: Record<string, number> = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}")
  } catch {
    return {}
  }
})()
const here = () => location.pathname + location.search
let freezeUntil = 0
const save = (k = here(), y = window.scrollY) => {
  pos[k] = y
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pos))
  } catch {}
}

export default function ScrollMemory() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    try {
      history.scrollRestoration = "manual"
    } catch {}
    let t: ReturnType<typeof setTimeout> | null = null
    const onScroll = () => {
      if (Date.now() < freezeUntil) return
      if (t) clearTimeout(t)
      const k = here()
      const y = window.scrollY
      t = setTimeout(() => save(k, y), 90)
    }
    // Juste avant de quitter la page (un toucher sur un lien ou un bouton) : on fige sa position
    const onTap = () => {
      save()
      freezeUntil = Date.now() + 700
    }
    // Retour du navigateur ou glissement depuis le bord de l'écran
    const onPop = () => markBack()
    window.addEventListener("scroll", onScroll, { passive: true })
    document.addEventListener("click", onTap, true)
    window.addEventListener("popstate", onPop)
    return () => {
      window.removeEventListener("scroll", onScroll)
      document.removeEventListener("click", onTap, true)
      window.removeEventListener("popstate", onPop)
    }
  }, [])

  useEffect(() => {
    const back = isBacking()
    notePage(pathname ?? "/", back, first.current)
    first.current = false
    if (!back) return
    clearBack()
    const y = pos[here()] ?? 0
    if (y <= 0) return
    freezeUntil = Date.now() + 1800
    let stop = false
    let still = 0
    const start = performance.now()
    // si la personne touche l'écran, on la laisse faire
    const cancel = () => {
      stop = true
    }
    window.addEventListener("touchstart", cancel, { once: true, passive: true })
    window.addEventListener("wheel", cancel, { once: true, passive: true })
    const step = () => {
      if (stop) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (max >= y - 2) {
        if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y)
        else still++
      }
      // tenu plusieurs images de suite à la bonne place, ou délai dépassé : terminé
      if (still < 6 && performance.now() - start < 1800) requestAnimationFrame(step)
      else freezeUntil = 0
    }
    requestAnimationFrame(step)
    return () => {
      stop = true
      window.removeEventListener("touchstart", cancel)
      window.removeEventListener("wheel", cancel)
    }
  }, [pathname])

  return null
}
