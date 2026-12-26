"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useLocale } from "next-intl"
import Lettres from "@/components/Lettres"
import { copieObjet, type Objet } from "@/lib/objets"

/* ====================================================================
   UN OBJET FYSU SE CONSTRUIT PENDANT QU'ON DÉFILE : le trait, le verre, le liquide, le bouchon, le nom.
   - <ObjetScene> : la scène reste à l'écran le temps de la construction (accueil, fiches produit)
   - <ObjetVue>   : l'objet se construit à sa place dans la page, sans retenir le défilement (page FY'grances)
   Le dessin est dans public/objets/objets.js (partagé avec les présentations) ; il n'est chargé qu'à l'approche.
   ==================================================================== */

type Dessin = {
  dessine: (p: number, o: { fond: number[]; trait: number[]; sombre: number; x?: number; y?: number; z?: number }) => void
  taille: (w: number, h: number, d: number) => boolean
  detruit: () => void
}
type Fabrique = (c: HTMLCanvasElement, o: { objet: string; nom: string; pret?: () => void }) => Dessin | null

let charge: Promise<Fabrique | null> | null = null
function moteur(): Promise<Fabrique | null> {
  const w = window as unknown as { FYSU?: { objet?: Fabrique } }
  if (w.FYSU?.objet) return Promise.resolve(w.FYSU.objet)
  charge ??= new Promise((ok) => {
    const s = document.createElement("script")
    s.src = "/objets/objets.js?v=1"
    s.async = true
    s.onload = () => ok(w.FYSU?.objet ?? null)
    s.onerror = () => {
      charge = null
      ok(null)
    }
    document.head.appendChild(s)
  })
  return charge
}

const calme = () =>
  document.documentElement.classList.contains("a11y-calm") ||
  document.documentElement.classList.contains("a11y-focus") ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

const rvb = (s: string) => (s.match(/[\d.]+/g) ?? ["255", "255", "255"]).slice(0, 3).map(Number)
/** couleur calculée → [0..1] ; « color(srgb r v b) » est déjà entre 0 et 1 */
const couleur = (s: string) => (s.startsWith("color(") ? rvb(s.replace(/color\(\s*\S+/, "")) : rvb(s).map((x) => x / 255))

/** Dessine l'objet dans le canvas selon mesure() (0 → 1). Ne travaille que si l'objet est à l'écran et que quelque chose change. */
function useObjet(
  canvas: React.RefObject<HTMLCanvasElement | null>,
  { objet, nom }: Objet,
  mesure: () => number,
  cadre: (w: number, h: number) => { x: number; y: number; z: number },
  onPas?: (p: number) => void
) {
  const fn = useRef({ mesure, cadre, onPas })
  fn.current = { mesure, cadre, onPas }
  const [echec, setEchec] = useState(false)
  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    let d: Dessin | null = null
    let mort = false
    let raf = 0
    let p = -1
    let vu = false
    let teinte = 0 // jusqu'à quand la couleur de la page peut encore bouger (changement d'ambiance)
    let dernier = ""
    const pas = (now: number) => {
      raf = 0
      if (!vu || mort) return
      const cible = calme() ? 1 : fn.current.mesure()
      p = p < 0 ? cible : p + (cible - p) * 0.16
      if (Math.abs(cible - p) < 0.0004) p = cible
      fn.current.onPas?.(p)
      if (d) {
        const w = cv.clientWidth
        const h = cv.clientHeight
        const change = d.taille(w, h, Math.min(window.devicePixelRatio || 1, w < 700 ? 2 : 1.75))
        const fond = couleur(getComputedStyle(document.body).backgroundColor)
        const trait = couleur(getComputedStyle(document.body).color)
        const cle = `${p.toFixed(5)}|${fond}|${w}`
        if (change || cle !== dernier) {
          dernier = cle
          const lum = 0.21 * fond[0] + 0.72 * fond[1] + 0.07 * fond[2]
          const s = Math.max(0, Math.min(1, (0.62 - lum) / 0.35))
          d.dessine(p, { fond, trait, sombre: s, ...fn.current.cadre(w, h) })
        }
      }
      if (p !== cible || now < teinte) raf = requestAnimationFrame(pas)
    }
    const go = () => {
      if (!raf && vu) raf = requestAnimationFrame(pas)
    }
    // on prépare l'objet un écran et demi à l'avance ; on ne dessine que s'il est visible
    const loin = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return
        loin.disconnect()
        moteur().then((f) => {
          if (mort) return
          d = f ? f(cv, { objet, nom, pret: () => { dernier = ""; go() } }) : null
          if (!d) setEchec(true)
          go()
        })
      },
      { rootMargin: "150% 0px" }
    )
    loin.observe(cv)
    const pres = new IntersectionObserver((e) => {
      vu = e[e.length - 1].isIntersecting
      go()
    }, { rootMargin: "5% 0px" })
    pres.observe(cv)
    const mo = new MutationObserver(() => {
      teinte = performance.now() + 1700
      go()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    window.addEventListener("scroll", go, { passive: true })
    window.addEventListener("resize", go)
    return () => {
      mort = true
      cancelAnimationFrame(raf)
      loin.disconnect()
      pres.disconnect()
      mo.disconnect()
      window.removeEventListener("scroll", go)
      window.removeEventListener("resize", go)
      // la carte graphique est rendue après le démontage (le canvas peut resservir en développement)
      window.setTimeout(() => !cv.isConnected && d?.detruit(), 400)
    }
  }, [canvas, objet, nom])
  return echec
}

const PHOTO = (o: Objet) => `/boutique/v/d_${o.objet === "parfum" ? `parfum-${o.nom}` : o.objet === "the" ? `the-${o.nom}` : `soin-${o.objet}`}.jpg`

export default function ObjetScene({ de, gros, lien, repere }: { de: Objet; gros?: string; lien?: string; repere?: string }) {
  const locale = useLocale()
  const { temps, voir } = copieObjet(de, locale, gros)
  const bloc = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const [etape, setEtape] = useState(-1)
  const [fixe, setFixe] = useState(false)
  useEffect(() => setFixe(calme()), [])
  const echec = useObjet(
    cv,
    de,
    () => {
      const r = bloc.current!.getBoundingClientRect()
      return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)))
    },
    // téléphone : l'objet en haut, le texte dessous ; ordinateur : l'objet à droite, le texte à gauche
    (w, h) => (w / h < 0.95 ? { x: 0, y: 0.27, z: Math.min(0.66, (w / h) * 1.26) } : { x: 0.3, y: 0.02, z: 0.86 }),
    (p) => setEtape(temps.findIndex((t) => p >= t.a && p < t.b))
  )
  return (
    <section ref={bloc} data-no-reveal data-nav={repere} className="relative w-full" style={{ height: fixe ? "100svh" : "430vh" }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {echec ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={PHOTO(de)} alt="" className="absolute inset-x-0 top-0 mx-auto h-[62%] w-auto object-contain lg:left-1/2 lg:h-full" />
        ) : (
          <canvas ref={cv} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        )}
        {temps.map((t, i) => (
          <div
            key={i}
            aria-hidden={etape !== i}
            className={`scene-texte pointer-events-none absolute inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] px-6 sm:px-12 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:px-[6vw]${etape === i ? " vu" : ""}`}
          >
            {t.gros && (
              <h2 className="text-[clamp(50px,8.4vw,132px)] !font-semibold leading-[0.92] tracking-[-0.055em]">
                <Lettres vu={etape === i}>{t.gros}</Lettres>
              </h2>
            )}
            {t.titre && <p className={`max-w-[22em] text-[17px] !font-medium sm:text-[20px] ${t.gros ? "mt-3" : ""}`}>{t.titre}</p>}
            {t.texte && <p className="mt-1.5 max-w-[26em] text-[16px] leading-[1.45] sm:text-[19px]">{t.texte}</p>}
            {lien && i === temps.length - 1 && (
              <Link href={lien} tabIndex={etape === i ? 0 : -1} className={`mt-6 inline-flex h-12 items-center rounded-full bg-foreground px-6 text-[15px] !font-medium text-background ${etape === i ? "pointer-events-auto" : ""}`}>
                {voir}
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

/** L'objet se construit à sa place, au rythme de la page ; si une photo est donnée, elle prend le relais à la fin. */
export function ObjetVue({ de, photo, alt = "" }: { de: Objet; photo?: string | null; alt?: string }) {
  const boite = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const [fini, setFini] = useState(false)
  const echec = useObjet(
    cv,
    de,
    () => {
      const r = boite.current!.getBoundingClientRect()
      const h = window.innerHeight
      // commence quand le haut du cadre entre, finit quand son centre passe au milieu de l'écran
      return Math.max(0, Math.min(1, (h * 0.96 - r.top) / (h * 0.46 + r.height * 0.5)))
    },
    () => ({ x: 0, y: 0, z: 0.86 }),
    (p) => setFini(p > 0.985)
  )
  const montre = !!photo && (fini || echec)
  return (
    <div ref={boite} data-no-reveal className="absolute inset-0">
      <canvas ref={cv} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      {(photo || echec) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo ?? PHOTO(de)}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1100ms] ease-[cubic-bezier(.32,.72,0,1)]"
          style={{ opacity: montre || echec ? 1 : 0, transform: montre || echec ? "none" : "scale(1.06)" }}
        />
      )}
    </div>
  )
}
