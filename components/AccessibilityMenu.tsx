"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { useLocale } from "next-intl"
import DraggableFab from "@/components/DraggableFab"
import { usePopupClaim } from "@/lib/popups"
import { resetTips } from "@/lib/tips"
import { useBackLayer } from "@/lib/nav"

/* ====================================================================
   ACCESSIBILITÉ
   Une pastille ronde en bas à gauche (on peut la déplacer avec le doigt).
   Elle ouvre un petit panneau : texte plus grand, texte plus lisible, contraste,
   moins d'animations, points décoratifs (cachés par défaut), mode concentration (TDAH).
   La pastille n'est visible qu'à l'arrivée sur le site : dès qu'on change de page elle disparaît
   (on la retrouve dans le menu de la barre de navigation).
   Les choix sont retenus sur l'appareil. Les styles sont dans app/globals.css
   (classes a11y-…) et sont appliqués dès le chargement (voir app/layout.tsx).
   ==================================================================== */

type Prefs = {
  size: 0 | 1 | 2 | 3
  readable: boolean
  contrast: boolean
  calm: boolean
  dots: boolean
  focus: boolean
}

const DEFAULTS: Prefs = { size: 0, readable: false, contrast: false, calm: false, dots: false, focus: false }
const KEY = "fysu-a11y"
const GONE_KEY = "fysu-a11y-fab-gone" // sessionStorage : la pastille a déjà disparu pendant cette visite
const SIZES = ["", "112.5%", "125%", "140%"]

function apply(p: Prefs) {
  const h = document.documentElement
  h.style.fontSize = SIZES[p.size] || ""
  h.classList.toggle("a11y-readable", p.readable)
  h.classList.toggle("a11y-contrast", p.contrast)
  h.classList.toggle("a11y-calm", p.calm)
  // les points décoratifs sont cachés par défaut ; la personne peut les activer
  h.classList.toggle("a11y-nodots", !p.dots)
  h.classList.toggle("a11y-focus", p.focus)
}

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) }
  } catch {
    return DEFAULTS
  }
}

/* ---------- textes (en / fr / nl / ja ; les autres langues : anglais) ---------- */

type Copy = {
  open: string
  title: string
  close: string
  size: string
  readable: [string, string]
  contrast: [string, string]
  calm: [string, string]
  dots: [string, string]
  focus: [string, string]
  reset: string
}

const COPY: Record<string, Copy> = {
  en: {
    open: "Accessibility",
    title: "Accessibility",
    close: "Close",
    size: "Text size",
    readable: ["Easier-to-read text", "Clearer font, more space between letters and lines"],
    contrast: ["Stronger contrast", "Darker text, underlined links"],
    calm: ["Fewer animations", "Nothing fades, slides or moves"],
    dots: ["Decorative dots", "Shows the dots on the sides of the screen"],
    focus: ["Focus mode", "Calm page: no pop-ups, no animations, no dots, clearer reading"],
    reset: "Reset everything",
  },
  fr: {
    open: "Accessibilité",
    title: "Accessibilité",
    close: "Fermer",
    size: "Taille du texte",
    readable: ["Texte plus lisible", "Police plus claire, lettres et lignes plus espacées"],
    contrast: ["Contraste renforcé", "Texte plus foncé, liens soulignés"],
    calm: ["Moins d'animations", "Rien ne s'efface, ne glisse ni ne bouge"],
    dots: ["Points décoratifs", "Affiche les points sur les côtés de l'écran"],
    focus: ["Mode concentration", "Page calme : pas de pop-ups, d'animations ni de points, lecture plus claire"],
    reset: "Tout réinitialiser",
  },
  nl: {
    open: "Toegankelijkheid",
    title: "Toegankelijkheid",
    close: "Sluiten",
    size: "Tekstgrootte",
    readable: ["Beter leesbare tekst", "Duidelijker lettertype, meer ruimte tussen letters en regels"],
    contrast: ["Sterker contrast", "Donkerdere tekst, onderstreepte links"],
    calm: ["Minder animaties", "Niets vervaagt, schuift of beweegt"],
    dots: ["Decoratieve stippen", "Toont de stippen aan de zijkanten van het scherm"],
    focus: ["Focusmodus", "Rustige pagina: geen pop-ups, animaties of stippen, duidelijker lezen"],
    reset: "Alles terugzetten",
  },
  ja: {
    open: "アクセシビリティ",
    title: "アクセシビリティ",
    close: "閉じる",
    size: "文字の大きさ",
    readable: ["読みやすい文字", "見やすい書体、文字と行の間隔を広く"],
    contrast: ["コントラストを強く", "濃い文字、リンクに下線"],
    calm: ["アニメーションを減らす", "フェードやスライド、動きをなくします"],
    dots: ["飾りの点を表示", "画面の両端に点を表示します"],
    focus: ["集中モード", "ポップアップ・アニメーション・点なしの落ち着いたページ"],
    reset: "すべてリセット",
  },
}

/* ---------- interrupteur ---------- */

function Row({
  label,
  hint,
  on,
  onToggle,
}: {
  label: string
  hint: string
  on: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex w-full cursor-pointer items-center gap-4 rounded-[4px] px-3 py-3 text-left transition active:scale-[0.99]"
      style={{ border: "1px solid color-mix(in srgb, currentColor 18%, transparent)" }}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-tight">{label}</span>
        <span className="mt-0.5 block text-xs leading-snug opacity-70">{hint}</span>
      </span>
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
        style={{
          background: on ? "var(--foreground)" : "color-mix(in srgb, currentColor 22%, transparent)",
        }}
      >
        <span
          className="absolute top-1 h-5 w-5 rounded-full transition-all"
          style={{
            left: on ? 24 : 4,
            background: "var(--background)",
          }}
        />
      </span>
    </button>
  )
}

// Symbole universel d'accessibilité : un cercle, une personne les bras écartés
function UniversalAccessIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="7.2" r="1.3" fill="currentColor" stroke="none" />
      <path d="M6.4 9.6 C9.6 10.5 14.4 10.5 17.6 9.6" />
      <path d="M12 10.4 V14" />
      <path d="M12 14 L9.9 18.2" />
      <path d="M12 14 L14.1 18.2" />
    </svg>
  )
}

export default function AccessibilityMenu() {
  const locale = useLocale()
  const pathname = usePathname()
  const copy = COPY[locale] ?? COPY.en

  const [open, setOpen] = useState(false)
  useBackLayer(open, () => setOpen(false))
  usePopupClaim("a11y-panel", open)
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS)
  // pastille : visible sur la page d'arrivée seulement. null = pas encore lu.
  const [gone, setGone] = useState<boolean | null>(null)
  const landingRef = useRef<string | null>(null)

  useEffect(() => {
    let flag = false
    try {
      flag = sessionStorage.getItem(GONE_KEY) === "1"
    } catch {
      /* ignore */
    }
    if (flag) {
      setGone(true)
      return
    }
    landingRef.current = pathname
    setGone(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (gone !== false || landingRef.current === null) return
    if (pathname !== landingRef.current) {
      setGone(true)
      try {
        sessionStorage.setItem(GONE_KEY, "1")
      } catch {
        /* ignore */
      }
    }
  }, [pathname, gone])

  useEffect(() => {
    setPrefs(load())
  }, [])

  // ouverture depuis la recherche
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener("open-accessibility", onOpen)
    return () => window.removeEventListener("open-accessibility", onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      html.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  // la croix de la pastille : elle disparaît pour la visite (on la retrouve dans le menu de la barre de navigation)
  function dismissFab() {
    setGone(true)
    try {
      sessionStorage.setItem(GONE_KEY, "1")
    } catch {
      /* ignore */
    }
  }

  function update(change: Partial<Prefs>) {
    const next = { ...prefs, ...change }
    setPrefs(next)
    apply(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  if (pathname.startsWith("/admin")) return null

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="a11y-panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[66]"
            style={{ background: "rgba(0,0,0,0.18)" }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-label={copy.title}
              initial={{ x: 48, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 48, opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-3 top-[88px] max-h-[calc(100dvh-88px-24px)] w-[min(88vw,360px)] overflow-y-auto rounded-[4px] p-5"
              style={
                {
                  background: "rgba(201, 204, 208, 0.88)",
                  WebkitBackdropFilter: "blur(18px) saturate(140%)",
                  backdropFilter: "blur(18px) saturate(140%)",
                  boxShadow: "0 16px 44px rgba(0, 0, 0, 0.18)",
                  "--foreground": "#1d1d1d",
                  "--background": "#f4f4f2",
                  color: "#1d1d1d",
                  paddingBottom: "calc(20px + env(safe-area-inset-bottom))",
                } as React.CSSProperties
              }
            >
              <div className="mb-10 flex items-start justify-between">
                <h2 className="text-[34px] font-bold leading-[1.05] tracking-tight">{copy.title}</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={copy.close}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center bg-white text-[#1d1d1d] transition-transform active:scale-95"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>

              {/* taille du texte */}
              <p className="mb-2 text-sm font-medium">{copy.size}</p>
              <div role="radiogroup" aria-label={copy.size} className="mb-4 grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((i) => {
                  const active = prefs.size === i
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => update({ size: i as Prefs["size"] })}
                      role="radio"
                      aria-checked={active}
                      className="flex h-12 cursor-pointer items-center justify-center rounded-[4px] transition active:scale-95"
                      style={{
                        fontSize: 13 + i * 3,
                        background: active ? "var(--foreground)" : "transparent",
                        color: active ? "var(--background)" : "inherit",
                        border: "1px solid color-mix(in srgb, currentColor 22%, transparent)",
                      }}
                    >
                      A
                    </button>
                  )
                })}
              </div>

              <div className="space-y-2">
                <Row
                  label={copy.readable[0]}
                  hint={copy.readable[1]}
                  on={prefs.readable}
                  onToggle={() => update({ readable: !prefs.readable })}
                />
                <Row
                  label={copy.contrast[0]}
                  hint={copy.contrast[1]}
                  on={prefs.contrast}
                  onToggle={() => update({ contrast: !prefs.contrast })}
                />
                <Row
                  label={copy.calm[0]}
                  hint={copy.calm[1]}
                  on={prefs.calm}
                  onToggle={() => update({ calm: !prefs.calm })}
                />
                <Row
                  label={copy.dots[0]}
                  hint={copy.dots[1]}
                  on={prefs.dots}
                  onToggle={() => update({ dots: !prefs.dots })}
                />
                <Row
                  label={copy.focus[0]}
                  hint={copy.focus[1]}
                  on={prefs.focus}
                  onToggle={() => update({ focus: !prefs.focus })}
                />
              </div>

              <button
                type="button"
                onClick={() => update({ ...DEFAULTS })}
                className="mt-5 w-full cursor-pointer rounded-[4px] py-3 text-sm transition active:scale-[0.98]"
                style={{ border: "1px solid color-mix(in srgb, currentColor 25%, transparent)" }}
              >
                {copy.reset}
              </button>

              <button
                type="button"
                onClick={() => {
                  resetTips()
                  setOpen(false)
                }}
                className="mt-2 w-full cursor-pointer rounded-[4px] py-3 text-sm opacity-80 transition active:scale-[0.98]"
                style={{ border: "1px solid color-mix(in srgb, currentColor 25%, transparent)" }}
              >
                {locale === "fr" ? "Revoir les astuces" : "Replay the tips"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
      {false && gone === false && (
      <DraggableFab
        key="a11y-fab"
        storageKey="fysu-a11y-fab"
        side="left"
        size={52}
        label={copy.open}
        onTap={() => setOpen(true)}
        zIndex={55}
        lift
        tip="a11y"
        onDismiss={dismissFab}
        className="liquid-glass"
        style={{ color: "var(--menu)" }}
      >
        <UniversalAccessIcon size={26} />
      </DraggableFab>
      )}
      </AnimatePresence>
    </>
  )
}
