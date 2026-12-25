"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import PixelGrid, { type PixelMode } from "@/components/PixelGrid"
import WaterGrid from "@/components/WaterGrid"

/* ====================================================================
   TRANSITION EN PIXELS ENTRE LES PAGES
   Au clic sur un lien : les carrés couvrent l'écran très vite, la page change
   derrière, puis les carrés disparaissent au hasard, du bas vers le haut.
   Quand la destination est The Wave (page The Wave, produit ou album The Wave), le rideau est de
   l'EAU (qui monte, puis redescend sur la page prête) ; partout ailleurs, ce sont les pixels.
   Pas d'animation depuis / vers l'admin (pour en ajouter d'autres : complète la liste ci-dessous).
   Désactivée avec « Moins d'animations » / mode concentration (accessibilité)
   ou si l'appareil demande moins de mouvement.
   ==================================================================== */

// true = l'ancien rideau de carrés pour les changements de page ; false = fondu rapide (par défaut)
const USE_PIXELS = false

// rideau en fondu : apparaît en ~0,16 s, reste le temps du chargement, se retire en ~0,26 s
function FadeCurtain({ mode, onDone }: { mode: PixelMode; onDone?: () => void }) {
  const [shown, setShown] = useState(mode !== "in")
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  useEffect(() => {
    if (mode === "in") {
      const r = requestAnimationFrame(() => setShown(true))
      const t = window.setTimeout(() => doneRef.current?.(), 190)
      return () => {
        cancelAnimationFrame(r)
        window.clearTimeout(t)
      }
    }
    if (mode === "out") {
      setShown(false)
      const t = window.setTimeout(() => doneRef.current?.(), 290)
      return () => window.clearTimeout(t)
    }
    setShown(true)
  }, [mode])
  return (
    <div
      className="absolute inset-0 bg-background"
      style={{
        opacity: shown ? 1 : 0,
        transition: mode === "in" ? "opacity 160ms ease-out" : mode === "out" ? "opacity 260ms ease-in" : "none",
      }}
    />
  )
}

// /boutique : page à part (visite 3D), ouverte directement par le navigateur
export const PIXEL_EXCLUDED = ["/admin", "/boutique"]

export const isPixelExcluded = (pathname: string) =>
  PIXEL_EXCLUDED.some((p) => pathname === p || pathname.startsWith(`${p}/`))

/* ---------- quelle transition ? (eau pour The Wave, pixels pour le reste) ---------- */

type Kind = "pixel" | "water"

const brandCache = new Map<string, Promise<string>>()
const brandKnown = new Map<string, string>()

// marque d'une fiche produit / d'un album, mise en cache (préchargée dès que le doigt / la souris approche du lien)
function lookupBrand(pathname: string): Promise<string> | null {
  const m = pathname.match(/^\/(product|music)\/([^/?#]+)/)
  if (!m) return null
  const key = `${m[1]}/${m[2]}`
  const cached = brandCache.get(key)
  if (cached) return cached
  const url = m[1] === "product" ? `/api/products/${m[2]}` : `/api/music?slug=${m[2]}`
  const p = fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const b = typeof d?.brand === "string" ? d.brand : "fysu"
      brandKnown.set(key, b)
      return b
    })
    .catch(() => "fysu")
  brandCache.set(key, p)
  return p
}

// réponse tout de suite si on la connaît ; "lookup" = il faut demander la marque
function quickKind(pathname: string): Kind | "lookup" {
  if (pathname === "/thewave" || pathname.startsWith("/thewave/")) return "water"
  const m = pathname.match(/^\/(product|music)\/([^/?#]+)/)
  if (!m) return "pixel"
  const b = brandKnown.get(`${m[1]}/${m[2]}`)
  if (b) return b === "thewave" ? "water" : "pixel"
  return "lookup"
}

const isCalm = () => {
  const html = document.documentElement
  return (
    html.classList.contains("a11y-calm") ||
    html.classList.contains("a11y-focus") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

export default function PixelTransition() {
  const pathname = usePathname()
  const router = useRouter()

  const [phase, setPhase] = useState<"idle" | PixelMode>("idle")
  const [kind, setKind] = useState<Kind>("pixel")
  const busyRef = useRef(false)
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  if (typeof window !== "undefined" && phase !== "idle") (window as any).__pxActiveUntil = Date.now() + 1800
  // indique à l'écran de chargement The Wave que les pixels jouent (pour ne pas les mélanger)
  if (typeof window !== "undefined" && phase !== "idle") (window as any).__pxActiveUntil = Date.now() + 1800
  const destRef = useRef<string | null>(null)
  const prevPath = useRef(pathname)

  // les titres animés attendent que le rideau se lève (voir components/SectionTitle.tsx)
  useEffect(() => {
    const covering = phase === "in" || phase === "solid"
    ;(window as any).__pxCovering = covering
    if (!covering) window.dispatchEvent(new Event("pixel-reveal"))
  }, [phase])

  // photos protégées : pas de menu « enregistrer l'image » (appui long, clic droit) ni de glisser-déposer
  useEffect(() => {
    const block = (e: Event) => {
      const el = e.target as Element | null
      if (el?.closest?.("img, video, canvas, picture") && !el.closest("input, textarea, [contenteditable]")) e.preventDefault()
    }
    document.addEventListener("contextmenu", block)
    document.addEventListener("dragstart", block)
    return () => {
      document.removeEventListener("contextmenu", block)
      document.removeEventListener("dragstart", block)
    }
  }, [])

  // 0. on compte les requêtes réseau en cours (la page attend ses données avant de se montrer)
  useEffect(() => {
    const w = window as any
    if (w.__pxFetchPatched) return
    w.__pxFetchPatched = true
    w.__pxPending = 0
    const original = window.fetch.bind(window)
    window.fetch = (...args: Parameters<typeof fetch>) => {
      w.__pxPending++
      return original(...args).finally(() => {
        w.__pxPending = Math.max(0, w.__pxPending - 1)
      })
    }
  }, [])

  // 0b. on prépare à l'avance la marque des fiches produit / albums vers lesquels on s'apprête à cliquer
  useEffect(() => {
    const prefetch = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.("a[href], [data-href]") as HTMLElement | null
      if (!el) return
      try {
        const url = new URL(el.getAttribute("href") ?? el.getAttribute("data-href") ?? "", window.location.href)
        if (url.origin === window.location.origin) {
          lookupBrand(url.pathname)
          // la page elle-même (code + écran de chargement) est préparée d'avance
          if (!isPixelExcluded(url.pathname) && url.pathname !== window.location.pathname) router.prefetch(url.pathname + url.search)
        }
      } catch {}
    }
    document.addEventListener("pointerover", prefetch, { passive: true })
    document.addEventListener("pointerdown", prefetch, { passive: true, capture: true })
    document.addEventListener("touchstart", prefetch, { passive: true, capture: true })
    return () => {
      document.removeEventListener("pointerover", prefetch)
      document.removeEventListener("pointerdown", prefetch, true)
      document.removeEventListener("touchstart", prefetch, true)
    }
  }, [])

  // 1. clic sur un lien du site (ou navigation demandée par le code, ex. une carte produit) :
  //    on couvre l'écran avant de changer de page
  useEffect(() => {
    // renvoie true si la transition a pris la main (la navigation se fera à la fin de la montée)
    const begin = (url: URL): boolean => {
      if (url.origin !== window.location.origin) return false
      if (url.pathname === window.location.pathname) return false
      if (isPixelExcluded(url.pathname) || isPixelExcluded(window.location.pathname)) return false
      if (isCalm()) return false
      // pas pendant l'écran de chargement du début, ni si une transition est déjà en cours
      if (!(window as any).__loaderVisualDone) return false
      if (phaseRef.current !== "idle" || busyRef.current) return false

      const dest = url.pathname + url.search + url.hash
      const start = (k: Kind) => {
        busyRef.current = false
        destRef.current = dest
        setKind(k)
        setPhase("in")
      }

      const quick = quickKind(url.pathname)
      if (quick !== "lookup") {
        start(quick)
        return true
      }
      // on demande la marque de la fiche (déjà en cache dans la plupart des cas) ; au pire pixels après 0,8 s
      busyRef.current = true
      const lookup = lookupBrand(url.pathname)
      Promise.race([lookup ?? Promise.resolve("fysu"), new Promise<string>((r) => setTimeout(() => r("fysu"), 800))]).then((b) =>
        start(b === "thewave" ? "water" : "pixel")
      )
      return true
    }

    // utilisable par les boutons / cartes qui changent de page par code
    ;(window as any).__fysuNavigate = (path: string) => {
      try {
        return begin(new URL(path, window.location.href))
      } catch {
        return false
      }
    }

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

      const target = e.target as Element | null
      if (!target?.closest) return
      // un bouton / champ dans le lien garde son propre comportement
      if (target.closest("button, [role='button'], input, select, textarea, label")) return

      const a = target.closest("a[href]") as HTMLAnchorElement | null
      // les liens marqués data-hero-link (carte album…) lancent leur propre transition d'image (ProductHero)
      if (a?.hasAttribute("data-hero-link")) return
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return

      let url: URL
      try {
        url = new URL(a.href, window.location.href)
      } catch {
        return
      }
      if (begin(url)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    document.addEventListener("click", onClick, true)
    return () => {
      document.removeEventListener("click", onClick, true)
      delete (window as any).__fysuNavigate
    }
  }, [])

  // 2. la nouvelle page est affichée : les carrés se dissolvent
  useLayoutEffect(() => {
    if (prevPath.current === pathname) return
    const from = prevPath.current
    prevPath.current = pathname
    // l'image « transportée » de la carte à la fiche produit gère seule ce changement de page (ProductHero)
    if ((window as any).__heroActive) return

    if (isPixelExcluded(pathname) || isPixelExcluded(from) || isCalm()) {
      setPhase("idle")
      return
    }
    if (!(window as any).__loaderVisualDone) return

    // changement de page sans clic (retour arrière, bouton qui change de page) :
    // on couvre tout de suite, avant que l'écran ne se redessine
    if (phaseRef.current === "idle") {
      const q = quickKind(pathname)
      setKind(q === "water" ? "water" : "pixel")
      setPhase("solid")
    }

    // on attend que la nouvelle page soit vraiment prête avant de dissoudre les carrés :
    // plus rien ne s'ajoute à l'écran, plus de chargement en cours, images du haut affichées
    const started = Date.now()
    let lastChange = started
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type !== "childList" || m.addedNodes.length === 0) continue
        const t = m.target as Element
        if (t.closest?.("[data-px]")) continue
        lastChange = Date.now()
        return
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })

    const imagesReady = () => {
      const imgs = Array.from(document.images)
      return imgs.every((img) => {
        const r = img.getBoundingClientRect()
        const visible = r.bottom > 0 && r.top < window.innerHeight && r.width > 0
        return !visible || img.complete
      })
    }

    const poll = window.setInterval(() => {
      const now = Date.now()
      const elapsed = now - started
      const quiet = now - lastChange > 320
      const pending = ((window as any).__pxPending ?? 0) === 0
      const skeleton = !!document.querySelector(".animate-pulse")
      const ready = elapsed > 160 && quiet && pending && !skeleton && imagesReady()
      if (ready || elapsed > 4000) {
        window.clearInterval(poll)
        observer.disconnect()
        // un dernier battement pour laisser la page se dessiner
        window.setTimeout(() => setPhase("out"), 120)
      }
    }, 80)

    return () => {
      window.clearInterval(poll)
      observer.disconnect()
    }
  }, [pathname])

  // sécurité : si la page ne change pas, le rideau ne reste jamais bloqué
  useEffect(() => {
    if (phase !== "solid") return
    const timer = window.setTimeout(() => setPhase("out"), 6000)
    return () => window.clearTimeout(timer)
  }, [phase])

  if (phase === "idle") return null

  return (
    <div data-px className="fixed inset-0" style={{ zIndex: 9000 }}>
      {(() => {
        const onDone = () => {
          if (phase === "in") {
            setPhase("solid")
            const dest = destRef.current
            destRef.current = null
            if (dest) router.push(dest)
          } else if (phase === "out") {
            setPhase("idle")
          }
        }
        return kind === "water" ? (
          <WaterGrid mode={phase} onDone={onDone} />
        ) : USE_PIXELS ? (
          <PixelGrid mode={phase} onDone={onDone} />
        ) : (
          <FadeCurtain mode={phase} onDone={onDone} />
        )
      })()}
    </div>
  )
}
