"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale } from "next-intl"
import { GAUGES, hasScent, pick, t, type NoteLevel, type Scent } from "@/lib/scent"

type Album = { slug: string; title: string; artist: string | null; cover_url: string | null; tracks: unknown[] }

/* Profil olfactif sur la fiche d'un parfum : jauges colorées, notes (tête / cœur / fond) en images, album lié. */
export default function ProductScent({ scent }: { scent: Scent | null | undefined }) {
  const locale = useLocale()
  const [album, setAlbum] = useState<Album | null>(null)
  const slug = scent?.album_slug

  useEffect(() => {
    if (!slug) return setAlbum(null)
    let off = false
    fetch(`/api/music?slug=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => { if (!off && a?.slug) setAlbum(a) })
      .catch(() => {})
    return () => { off = true }
  }, [slug])

  if (!scent || !hasScent(scent)) return null
  const gauges = GAUGES.filter((g) => scent.gauges[g.key] !== undefined)
  const levels = (["top", "heart", "base"] as NoteLevel[]).filter((l) => scent.notes[l].length > 0)

  return (
    <div className="space-y-8 border-t border-foreground/15 py-6">
      {gauges.length > 0 && (
        <section aria-label={t("profile", locale)}>
          <h2 className="mb-4 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{t("profile", locale)}</h2>
          <ul className="space-y-4">
            {gauges.map((g) => {
              const v = scent.gauges[g.key]
              return (
                <li key={g.key}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className="font-info text-[11px] font-light uppercase tracking-[0.14em]">{pick(g.label, locale)}</span>
                    <span className="text-[11px] font-light opacity-55">{v <= 3 ? pick(g.low, locale) : v >= 7 ? pick(g.high, locale) : ""}</span>
                  </div>
                  <div role="img" aria-label={`${pick(g.label, locale)} ${v}/10`} className="relative h-[7px] w-full overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${g.color} 16%, transparent)` }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.max(4, v * 10)}%`, background: `linear-gradient(90deg, color-mix(in srgb, ${g.color} 45%, transparent), ${g.color})` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {levels.map((lvl) => (
        <section key={lvl} aria-label={t(lvl, locale)}>
          <h2 className="mb-3 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{t(lvl, locale)}</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-3">
            {scent.notes[lvl].map((n) => (
              <li key={n.id} className="w-[64px] text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={n.image} alt="" loading="lazy" decoding="async" className="aspect-square w-full rounded-full object-cover" />
                <span className="mt-1.5 block text-[11px] font-light leading-tight">{n.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {album && (
        <Link href={`/music/${album.slug}`} style={{ color: "inherit" }} className="flex items-center gap-4 border border-foreground/15 p-3 transition hover:opacity-70">
          {album.cover_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={album.cover_url} alt="" className="h-16 w-16 shrink-0 object-cover" />}
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{t("album", locale)}</span>
            <span className="mt-1 block truncate text-base font-light">{album.title}</span>
            <span className="block text-xs font-light opacity-60">{[album.artist, album.tracks?.length ? `${album.tracks.length} ${t("tracks", locale)}` : ""].filter(Boolean).join(" · ")}</span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  )
}
