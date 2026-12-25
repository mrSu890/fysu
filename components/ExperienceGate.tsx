"use client"

import { useEffect, useRef, useState } from "react"
import type { IntroMedia } from "@/components/HomeIntro"
import { gateCopy } from "@/lib/boutiqueCopy"

/* ====================================================================
   L'ENTRÉE DU SITE : deux façons de visiter FYSU
   - « Le site » : la photo se déplace ensuite jusqu'à sa place dans l'accueil (HomeIntro)
   - « La boutique » : la photo s'ouvre en plein écran ; c'est exactement le premier plan de la visite 3D (/boutique)
   Téléphone et iPad : l'une au-dessus de l'autre. Ordinateur : côte à côte.
   Affichée une fois par visite, seulement quand on arrive par l'accueil (voir SiteLoader).
   ==================================================================== */

export type Rect = { l: number; t: number; w: number; h: number }

const EASE = "cubic-bezier(.32,.72,0,1)"
// ce que la boutique charge en premier : préparé pendant que la personne choisit
const AHEAD = ["app.js", "site.js", "catalogue.js", "son.js", "style.css", "d/tour.json", "d/noms.json", "lib/three.module.min.js", "lib/loaders/GLTFLoader.js", "lib/utils/BufferGeometryUtils.js", "lib/libs/meshopt_decoder.module.js", "v/A.jpg"]

export default function ExperienceGate({ media, onSite }: { media: IntroMedia | null; onSite: (from: Rect | null) => void }) {
  const copy = gateCopy(typeof document === "undefined" ? "en" : document.documentElement.lang)
  // le premier plan de la visite, dans le sens de l'écran (affiché seulement dans le navigateur, jamais côté serveur)
  const [shopImage] = useState(() =>
    typeof window !== "undefined" && window.innerWidth > window.innerHeight ? "/boutique/t/arrivee.jpg" : "/boutique/t/arrivee-m.jpg"
  )
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<"site" | "shop" | null>(null)
  const siteRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // le site derrière ne peut pas être atteint au clavier tant qu'on n'a pas choisi
    const page = document.getElementById("fysu-page")
    page?.setAttribute("inert", "")

    // on ouvre quand les photos sont prêtes (au plus 2,5 s)
    let done = false
    const show = () => {
      if (done) return
      done = true
      requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)))
    }
    const els = Array.from(rootRef.current?.querySelectorAll("img, video") ?? []) as (HTMLImageElement | HTMLVideoElement)[]
    Promise.all(
      els.map((el) =>
        el instanceof HTMLImageElement
          ? el.decode().catch(() => {})
          : new Promise<void>((ok) => (el.readyState >= 2 ? ok() : el.addEventListener("loadeddata", () => ok(), { once: true })))
      )
    ).then(show)
    const safety = window.setTimeout(show, 2500)

    const saver = (navigator as any).connection?.saveData
    const links: HTMLLinkElement[] = []
    const ahead = window.setTimeout(() => {
      if (saver) return
      for (const f of AHEAD) {
        const l = document.createElement("link")
        l.rel = "prefetch"
        l.href = `/boutique/${f}`
        document.head.appendChild(l)
        links.push(l)
      }
    }, 900)
    return () => {
      page?.removeAttribute("inert")
      window.clearTimeout(safety)
      window.clearTimeout(ahead)
      links.forEach((l) => l.remove())
    }
  }, [])

  const calm = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-calm")

  const pick = (which: "site" | "shop") => {
    if (picked) return
    setPicked(which)
    try {
      sessionStorage.setItem("fysu:xp", which === "site" ? "site" : "boutique")
    } catch {}
    if (which === "shop") {
      window.setTimeout(() => window.location.assign("/boutique"), calm() ? 0 : 820)
      return
    }
    const r = siteRef.current?.getBoundingClientRect()
    onSite(media && r && !calm() ? { l: r.left, t: r.top, w: r.width, h: r.height } : null)
  }

  const state = picked ?? (open ? "open" : "wait")
  const line = (delay: number) => ({
    transform: open && !picked ? "none" : picked ? "none" : "translateY(112%)",
    opacity: picked ? 0 : 1,
    transition: picked ? "opacity .25s" : `transform .9s ${EASE} ${delay}s`,
  })

  return (
    <div ref={rootRef} role="dialog" aria-modal="true" aria-label={copy.ask} data-state={state} className="xp absolute inset-0 overflow-hidden text-left text-[#f3f1ec]">
      <style>{`
        .xp{isolation:isolate}
        .xp-half{position:absolute;overflow:hidden;cursor:pointer;display:block;text-align:start;color:#f3f1ec!important;background:#22231f}
        .xp-site{inset:0 0 50% 0;clip-path:inset(100% 0 0 0)}
        .xp-shop{inset:0;clip-path:inset(50% 0 50% 0)}
        .xp-site,.xp-shop{transition:clip-path 1s ${EASE},opacity .35s}
        .xp-shop .pic{position:absolute;inset:0;transform:translateY(19%);transition:transform .82s ${EASE}}
        .xp-half img,.xp-half video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
        .xp-half .z{position:absolute;inset:0;transition:transform 1.4s ${EASE}}
        .xp-half::after{content:"";position:absolute;inset:0;transition:opacity .4s;background:linear-gradient(#0b0a0966,#0b0a0900 34%,#0b0a0900 46%,#0b0a09b3)}
        .xp-shop::after{inset:50% 0 0;background:linear-gradient(#0b0a0900 30%,#0b0a09b3)}
        .xp-txt{position:absolute;z-index:1;inset-inline:20px;bottom:22px;display:block}
        .xp-shop .xp-txt{bottom:calc(26px + env(safe-area-inset-bottom,0px))}
        .xp-txt>span{display:block;overflow:hidden}.xp-txt>span>span{display:block}
        .xp-t{font-size:clamp(40px,12.4vw,64px);line-height:1.08;font-weight:800;letter-spacing:-.035em;padding-bottom:2px}
        .xp-s{font-size:15px;line-height:1.5;font-weight:300}
        .xp-top{position:absolute;z-index:3;inset:0 0 auto;padding:calc(20px + env(safe-area-inset-top,0px)) 20px 0;display:flex;align-items:center;justify-content:space-between;pointer-events:none;font-size:13px;font-weight:300;transition:opacity .4s .3s}
        .xp[data-state=wait] .xp-top,.xp[data-state=shop] .xp-top,.xp[data-state=site] .xp-top{opacity:0;transition:opacity .25s}
        .xp[data-state=open] .xp-site{clip-path:inset(0)}
        .xp[data-state=open] .xp-shop{clip-path:inset(50% 0 0 0)}
        .xp[data-state=shop] .xp-shop{clip-path:inset(0);z-index:2;transition-duration:.82s}.xp[data-state=shop] .xp-shop .pic{transform:none}
        .xp[data-state=shop] .xp-site{clip-path:inset(0)}
        .xp[data-state=shop] .xp-half::after{opacity:0}
        .xp[data-state=site] .xp-shop{clip-path:inset(100% 0 0 0);transition-duration:.7s}
        .xp[data-state=site] .xp-site{visibility:hidden}
        .xp-half:focus-visible{outline:none}.xp-half:focus-visible .xp-t{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:8px}
        @media (hover:hover){.xp[data-state=open] .xp-half:hover .z{transform:scale(1.03)}}
        @media (min-width:1024px),(orientation:landscape){
          .xp-site{inset:0 50% 0 0;clip-path:inset(0 0 0 100%)}
          .xp-shop{clip-path:inset(0 50% 0 50%)}
          .xp-shop .pic{transform:translateX(24%)}
          .xp-shop::after{inset:0 0 0 50%}
          .xp-txt{inset-inline:44px;bottom:40px}.xp-shop .xp-txt{left:calc(50% + 44px);right:44px;bottom:40px}
          .xp-t{font-size:clamp(40px,6.2vw,104px)}.xp-s{font-size:17px}
          .xp-top{padding:30px 44px 0;font-size:14px}
          .xp[data-state=open] .xp-shop{clip-path:inset(0 0 0 50%)}
          .xp[data-state=site] .xp-shop{clip-path:inset(0 0 0 100%)}
        }
        @media (prefers-reduced-motion:reduce){.xp *{transition-duration:.01s!important;transition-delay:0s!important}}
      `}</style>

      <button ref={siteRef} type="button" className="xp-half xp-site" onClick={() => pick("site")}>
        <span className="z">
          {media?.video ? (
            <video src={media.src} muted autoPlay loop playsInline data-keep-color />
          ) : (
            media && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={media.src} alt="" data-keep-color />
            )
          )}
        </span>
        <span className="xp-txt">
          <span><span className="xp-t" style={line(0.35)}>{copy.site}</span></span>
          <span><span className="xp-s" style={line(0.45)}>{copy.siteSub}</span></span>
        </span>
      </button>

      <button type="button" className="xp-half xp-shop" onClick={() => pick("shop")}>
        <span className="z">
          <span className="pic">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shopImage} alt="" fetchPriority="high" data-keep-color />
          </span>
        </span>
        <span className="xp-txt">
          <span><span className="xp-t" style={line(0.42)}>{copy.shop}</span></span>
          <span><span className="xp-s" style={line(0.52)}>{copy.shopSub}</span></span>
        </span>
      </button>

      <div className="xp-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/fysu-light.png" alt="FYSU" className="h-[17px] w-auto" data-keep-color />
        <span>{copy.ask}</span>
      </div>
    </div>
  )
}
