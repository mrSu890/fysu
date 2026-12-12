"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { useLocale } from "next-intl"
import { Pause, Play, X } from "lucide-react"
import { gaugeLabel, hasScent, pick, presetOf, t, type NoteLevel, type NoteRef, type Scent, type ScentKind } from "@/lib/scent"
import { loadAlbum, loadedAlbum, type LoadedAlbum } from "@/lib/albumPlay"
import { useMusicPlayer } from "@/context/MusicPlayerContext"

import { useBackLayer } from "@/lib/nav"
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)"

/* Profil olfactif sur la fiche d'un parfum : jauges qui se remplissent à l'arrivée, notes (tête / cœur / fond)
   en images que l'on peut toucher pour en savoir plus, album qui se lance sur place. */
export default function ProductScent({ scent, kind = "fragrance" }: { scent: Scent | null | undefined; kind?: ScentKind }) {
  const locale = useLocale()
  const player = useMusicPlayer()
  const [album, setAlbum] = useState<LoadedAlbum | null>(null)
  const [open, setOpen] = useState<{ note: NoteRef; level: NoteLevel } | null>(null)
  const [filled, setFilled] = useState(false)
  const bars = useRef<HTMLUListElement>(null)
  const slug = scent?.album_slug

  // l'album est chargé à l'avance : au toucher, la musique démarre tout de suite
  useEffect(() => {
    if (!slug) return setAlbum(null)
    let off = false
    setAlbum(loadedAlbum(slug))
    loadAlbum(slug).then((a) => { if (!off) setAlbum(a) })
    return () => { off = true }
  }, [slug])

  // les barres se remplissent quand elles entrent dans l'écran
  useEffect(() => {
    const el = bars.current
    if (!el || filled) return
    if (typeof IntersectionObserver === "undefined") return setFilled(true)
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setFilled(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [filled, scent])

  if (!scent || !hasScent(scent)) return null
  const levels = (["top", "heart", "base"] as NoteLevel[]).filter((l) => scent.notes[l].length > 0)
  const levelTitle = (l: NoteLevel) => t(kind === "tea" ? "aromas" : kind === "simple" ? "notes" : l, locale)
  const mine = !!album && player.album?.slug === album.album.slug
  const playing = mine && player.playing

  function listen() {
    if (!album) return
    if (mine) player.toggle()
    else player.playAlbum(album.album, album.tracks, 0)
  }

  return (
    <div className="space-y-10">
      {scent.gauges.length > 0 && (
        <section aria-label={t(kind === "tea" ? "tasting" : "profile", locale)}>
          <h2 className="mb-5 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{t(kind === "tea" ? "tasting" : "profile", locale)}</h2>
          <ul ref={bars} className="space-y-4">
            {scent.gauges.map((g, i) => {
              const preset = g.name ? undefined : presetOf(g.key)
              const label = gaugeLabel(g, locale)
              const hint = preset ? (g.value <= 3 ? pick(preset.low, locale) : g.value >= 7 ? pick(preset.high, locale) : "") : ""
              return (
                <li key={`${g.key ?? g.name}-${i}`}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className="font-info text-[11px] font-light uppercase tracking-[0.14em]">{label}</span>
                    {hint && <span className="text-[11px] font-light opacity-55">{hint}</span>}
                  </div>
                  <div role="img" aria-label={`${label} ${g.value}/10`} className="relative h-[7px] w-full overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${g.color} 16%, transparent)` }}>
                    <div
                      className="h-full origin-left rounded-full motion-reduce:!transition-none"
                      style={{
                        width: `${Math.max(4, g.value * 10)}%`,
                        background: `linear-gradient(90deg, color-mix(in srgb, ${g.color} 45%, transparent), ${g.color})`,
                        transform: filled ? "scaleX(1)" : "scaleX(0)",
                        transition: `transform 1.1s ${EASE} ${i * 90}ms`,
                      }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {levels.map((lvl) => (
        <section key={lvl} aria-label={levelTitle(lvl)}>
          <h2 className="mb-3 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{levelTitle(lvl)}</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-3">
            {scent.notes[lvl].map((n) => (
              <li key={n.id} className="w-[64px]">
                <button type="button" onClick={() => setOpen({ note: n, level: lvl })} style={{ color: "inherit" }} className="block w-full cursor-pointer text-center transition active:scale-[0.96]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={n.image} alt="" loading="lazy" decoding="async" className="aspect-square w-full rounded-full object-cover" />
                  <span className="mt-1.5 block text-[11px] font-light leading-tight">{n.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {album && (
        <button type="button" onClick={listen} aria-pressed={playing} style={{ color: "inherit" }} className="flex w-full cursor-pointer items-center gap-4 border border-foreground/15 p-3 text-left transition active:scale-[0.99]">
          {album.album.cover_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={album.album.cover_url} alt="" className="h-16 w-16 shrink-0 object-cover" />}
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{t("album", locale)}</span>
            <span className="mt-1 block truncate text-base font-light">{album.album.title}</span>
            <span className="block text-xs font-light opacity-60">{[album.album.artist, `${album.tracks.length} ${t("tracks", locale)}`].filter(Boolean).join(" · ")}</span>
          </span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-foreground/25" aria-label={playing ? t("pause", locale) : t("play", locale)}>
            {playing ? <Pause size={16} strokeWidth={1.4} /> : <Play size={16} strokeWidth={1.4} className="translate-x-[1px]" />}
          </span>
        </button>
      )}

      <NoteSheet open={open} onClose={() => setOpen(null)} locale={locale} title={open ? levelTitle(open.level) : ""} />
    </div>
  )
}

/* Fiche d'une note : grande image, nom, niveau, et le texte écrit dans l'admin. */
function NoteSheet({ open, onClose, locale, title }: { open: { note: NoteRef; level: NoteLevel } | null; onClose: () => void; locale: string; title: string }) {
  const [mounted, setMounted] = useState(false)
useBackLayer(!!open, onClose)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [open, onClose])
  if (!mounted) return null
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <button type="button" aria-label={t("close", locale)} onClick={onClose} className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[3px]" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={open.note.name}
            className="relative w-full max-w-md bg-background text-foreground shadow-2xl sm:mx-4"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom), 24px)" }}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 90 || info.velocity.y > 600) onClose() }}
          >
            <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-foreground/20 sm:hidden" aria-hidden />
            <button type="button" aria-label={t("close", locale)} onClick={onClose} className="absolute right-3 top-3 flex h-10 w-10 cursor-pointer items-center justify-center opacity-70"><X size={18} strokeWidth={1.4} /></button>
            <div className="px-7 pt-7">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={open.note.image} alt="" className="mx-auto h-36 w-36 rounded-full object-cover" />
              <p className="mt-6 text-center text-[11px] font-light uppercase tracking-[0.3em] opacity-55">{title}</p>
              <h3 className="mt-1.5 text-center text-2xl font-light tracking-tight">{open.note.name}</h3>
              {open.note.description && (
                <p className="font-info mx-auto mt-5 max-h-[38svh] max-w-sm overflow-y-auto whitespace-pre-line text-center text-[13px] font-light leading-[1.85] opacity-75">{open.note.description}</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
