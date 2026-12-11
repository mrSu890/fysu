/* Lancer un album sans changer de page.
   L'album (avec ses titres) est chargé à l'avance : au moment du toucher, la musique part tout de suite,
   ce qui est indispensable sur iPhone (le son doit démarrer dans le geste). */

import type { MusicTrack } from "@/lib/music"
import type { PlayerAlbum } from "@/context/MusicPlayerContext"

export type LoadedAlbum = { album: PlayerAlbum; tracks: MusicTrack[] }

const ready = new Map<string, LoadedAlbum>()
const pending = new Map<string, Promise<LoadedAlbum | null>>()

export function loadAlbum(slug: string): Promise<LoadedAlbum | null> {
  const hit = ready.get(slug)
  if (hit) return Promise.resolve(hit)
  let p = pending.get(slug)
  if (!p) {
    p = fetch(`/api/music?slug=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => {
        const tracks: MusicTrack[] = Array.isArray(a?.tracks) ? a.tracks.filter((t: MusicTrack) => t?.audio_url) : []
        if (!a?.slug || !tracks.length) return null
        const loaded: LoadedAlbum = { album: { id: a.id, slug: a.slug, title: a.title, artist: a.artist ?? null, cover_url: a.cover_url ?? null, brand: a.brand }, tracks }
        ready.set(slug, loaded)
        return loaded
      })
      .catch(() => null)
      .finally(() => pending.delete(slug))
    pending.set(slug, p)
  }
  return p
}

export const loadedAlbum = (slug: string) => ready.get(slug) ?? null
