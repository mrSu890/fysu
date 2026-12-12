"use client"

import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { ArrowDown, ArrowUp, Check, Music, Plus, Search, Trash2, X } from "lucide-react"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { MAX_GAUGES, presetOf, presetsFor, type ScentKind, type Gauge, type NoteLevel, type NoteRef, type Scent } from "@/lib/scent"

const FREE_COLORS = ["#7b61ff", "#e4572e", "#2a9d8f", "#f2a541", "#e56b9b", "#4cc9f0", "#8a5a44", "#3d5a80"]

type LibNote = { id: string; name: string; image_url: string }
type Album = { id: number; slug: string; title: string; tracks?: unknown[] }

const LEVELS: [NoteLevel, string][] = [["top", "Notes de tête"], ["heart", "Notes de cœur"], ["base", "Notes de fond"]]

/* Profil olfactif d'un parfum : jauges colorées, notes choisies dans la bibliothèque, album de musique. */
export default function ScentEditor({ value, onChange, name, slug, kind = "fragrance" }: { value: Scent; onChange: (s: Scent) => void; name: string; slug?: string; kind?: ScentKind }) {
  // un thé n'a pas de pyramide : un seul groupe d'arômes
  const levels: [NoteLevel, string][] = kind === "tea" ? [["top", "Arômes"]] : kind === "simple" ? [["top", "Notes"]] : LEVELS
  const [picker, setPicker] = useState<NoteLevel | null>(null)
  const [albums, setAlbums] = useState<Album[]>([])
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    api.get<Album[]>("/api/admin/music").then((a) => setAlbums(Array.isArray(a) ? a : [])).catch(() => setAlbums([]))
  }, [])

  const setGauges = (gauges: Gauge[]) => onChange({ ...value, gauges })
  const patch = (i: number, p: Partial<Gauge>) => setGauges(value.gauges.map((g, j) => (j === i ? { ...g, ...p } : g)))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= value.gauges.length) return
    const next = [...value.gauges]
    ;[next[i], next[j]] = [next[j], next[i]]
    setGauges(next)
  }
  const full = value.gauges.length >= MAX_GAUGES
  const unused = presetsFor(kind).filter((g) => !value.gauges.some((x) => x.key === g.key))

  async function createAlbum() {
    if (!name.trim()) return notify.error("Donne d'abord un nom au parfum")
    setCreating(true)
    try {
      const base = (slug || name).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      const a = await api.post<Album>("/api/admin/music", { op: "album-create", title: name.trim(), slug: `${base}-album`, brand: "fysu" })
      setAlbums((p) => [a, ...p])
      onChange({ ...value, album_slug: a.slug })
      notify.success("Album créé : ajoute maintenant les titres dans Musique")
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setCreating(false)
    }
  }

  const albumKnown = albums.some((a) => a.slug === value.album_slug)

  return (
    <div className="space-y-6 sm:col-span-2">
      <div>
        <p className="mb-1 text-sm font-medium">Jauges</p>
        <p className="mb-3 text-xs text-[#9a948a]">Crée les jauges que tu veux : un nom, une couleur, une valeur de 0 à 10. Elles se remplissent en animation sur la fiche.</p>
        <div className="space-y-3">
          {value.gauges.map((g, i) => {
            const preset = presetOf(g.key)
            return (
              <div key={i} className="rounded-2xl border border-[#e9e5df] bg-white p-3">
                <div className="flex items-center gap-2">
                  <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-black/10" style={{ background: g.color }} aria-label="Couleur de la jauge">
                    <input type="color" value={g.color} onChange={(e) => patch(i, { color: e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                  </label>
                  <input value={g.name} onChange={(e) => patch(i, { name: e.target.value })} maxLength={40} placeholder={preset ? preset.label.fr : "Nom de la jauge"} aria-label="Nom de la jauge" className="h-10 min-w-0 flex-1 rounded-lg bg-[#f5f2ec] px-3 text-[16px] outline-none placeholder:text-[#171717]" />
                  <span className="w-10 shrink-0 text-right text-sm tabular-nums">{g.value}/10</span>
                </div>
                <input type="range" min={0} max={10} step={1} value={g.value} onChange={(e) => patch(i, { value: Number(e.target.value) })} aria-label={`Valeur de ${g.name || preset?.label.fr || "la jauge"}`} className="mt-3 h-8 w-full" style={{ accentColor: g.color }} />
                <div className="mt-1 flex items-center justify-between">
                  <span className="flex gap-1">
                    <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full p-2 text-[#7a756d] hover:bg-[#f5f2ec] disabled:opacity-25"><ArrowUp size={15} /></button>
                    <button type="button" aria-label="Descendre" disabled={i === value.gauges.length - 1} onClick={() => move(i, 1)} className="rounded-full p-2 text-[#7a756d] hover:bg-[#f5f2ec] disabled:opacity-25"><ArrowDown size={15} /></button>
                  </span>
                  <button type="button" onClick={() => setGauges(value.gauges.filter((_, j) => j !== i))} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-[#b3261e] hover:bg-[#f5f2ec]"><Trash2 size={13} />Retirer</button>
                </div>
              </div>
            )
          })}
        </div>
        {!full && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setGauges([...value.gauges, { name: "", value: 5, color: FREE_COLORS[value.gauges.length % FREE_COLORS.length] }])} className="flex items-center gap-1.5 rounded-full bg-[#171717] px-4 py-2.5 text-sm text-white"><Plus size={15} />Jauge libre</button>
            {unused.map((g) => (
              <button key={g.key} type="button" onClick={() => setGauges([...value.gauges, { key: g.key, name: "", value: 5, color: g.color }])} className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 text-sm ring-1 ring-[#e0dbd3]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />{g.label.fr}
              </button>
            ))}
          </div>
        )}
        {value.gauges.some((g) => !g.name && !g.key) && <p className="mt-2 text-xs text-[#b3261e]">Une jauge libre sans nom ne sera pas enregistrée.</p>}
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">{kind === "tea" ? "Arômes" : "Notes"}</p>
        <p className="mb-3 text-xs text-[#9a948a]">Choisis les images de ta bibliothèque (<Link href="/admin/notes" className="underline">Notes olfactives</Link>).</p>
        <div className="space-y-4">
          {levels.map(([lvl, label]) => (
            <div key={lvl}>
              <p className="mb-2 text-xs uppercase tracking-wider text-[#9a948a]">{label}</p>
              <div className="flex flex-wrap gap-2">
                {value.notes[lvl].map((n) => (
                  <div key={n.id} className="relative w-[72px] text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={n.image} alt="" className="aspect-square w-full rounded-full object-cover" />
                    <span className="mt-1 block truncate text-[11px]">{n.name}</span>
                    <button type="button" aria-label={`Retirer ${n.name}`} onClick={() => onChange({ ...value, notes: { ...value.notes, [lvl]: value.notes[lvl].filter((x) => x.id !== n.id) } })} className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#171717] text-white"><X size={12} /></button>
                  </div>
                ))}
                {value.notes[lvl].length < 8 && (
                  <button type="button" onClick={() => setPicker(lvl)} className="flex h-[72px] w-[72px] items-center justify-center rounded-full border border-dashed border-[#c9c3b8] text-[#9a948a]" aria-label={`Ajouter une note (${label})`}><Plus size={20} /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Album de musique</p>
        <p className="mb-3 text-xs text-[#9a948a]">Un album pour ce produit : il se lance directement depuis sa fiche.</p>
        <select value={value.album_slug ?? ""} onChange={(e) => onChange({ ...value, album_slug: e.target.value || null })} className="h-11 w-full rounded-xl border border-[#e0dbd3] bg-white px-3 text-[16px]">
          <option value="">Aucun album</option>
          {value.album_slug && !albumKnown && <option value={value.album_slug}>{value.album_slug}</option>}
          {albums.map((a) => <option key={a.id} value={a.slug}>{a.title}</option>)}
        </select>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={createAlbum} disabled={creating} className="flex items-center gap-2 rounded-full bg-[#171717] px-4 py-2.5 text-sm text-white disabled:opacity-50"><Music size={15} />{creating ? "Création…" : "Créer l'album de ce produit"}</button>
          <Link href="/admin/music" className="rounded-full px-4 py-2.5 text-sm ring-1 ring-[#e0dbd3]">Ajouter les titres (Musique)</Link>
        </div>
      </div>

      {picker && <NotePicker level={picker} chosen={value.notes[picker]} onClose={() => setPicker(null)} onChange={(list) => onChange({ ...value, notes: { ...value.notes, [picker]: list } })} />}
    </div>
  )
}

function NotePicker({ level, chosen, onChange, onClose }: { level: NoteLevel; chosen: NoteRef[]; onChange: (l: NoteRef[]) => void; onClose: () => void }) {
  const [lib, setLib] = useState<LibNote[] | null>(null)
  const [q, setQ] = useState("")
  useEffect(() => {
    api.get<{ notes: LibNote[] }>("/api/admin/notes").then((r) => setLib(r.notes)).catch((e) => { notify.error(errorMessage(e)); setLib([]) })
  }, [])
  const ids = new Set(chosen.map((n) => n.id))
  const norm = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  const shown = useMemo(() => (lib ?? []).filter((n) => norm(n.name).includes(norm(q.trim()))), [lib, q])
  const toggle = (n: LibNote) => {
    if (ids.has(n.id)) onChange(chosen.filter((x) => x.id !== n.id))
    else if (chosen.length < 8) onChange([...chosen, { id: n.id, name: n.name, image: n.image_url }])
    else notify.error("8 notes au maximum par niveau")
  }
  if (typeof document === "undefined") return null
  return createPortal(
    <div className="fixed left-0 top-0 z-[200] flex w-full flex-col bg-[#faf8f4]" style={{ height: "100dvh" }}>
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2" style={{ paddingTop: "max(env(safe-area-inset-top), 12px)" }}>
        <span className="flex-1 pl-2 text-sm font-medium">{LEVELS.find((l) => l[0] === level)?.[1]} · {chosen.length}/8</span>
        <button type="button" onClick={onClose} className="flex items-center gap-1.5 rounded-full bg-[#171717] px-5 py-2.5 text-sm text-white"><Check size={16} />OK</button>
      </div>
      <label className="mx-3 mb-2 flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-[#e0dbd3]">
        <Search size={16} className="text-[#9a948a]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une note" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
      </label>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {lib && lib.length === 0 ? (
          <p className="p-6 text-center text-sm text-[#9a948a]">La bibliothèque est vide. Ajoute des images dans <Link href="/admin/notes" className="underline">Notes olfactives</Link>.</p>
        ) : (
          <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6">
            {shown.map((n) => (
              <button key={n.id} type="button" onClick={() => toggle(n)} className="text-center">
                <span className={`relative block overflow-hidden rounded-full ${ids.has(n.id) ? "ring-2 ring-[#171717] ring-offset-2" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={n.image_url} alt="" className="aspect-square w-full object-cover" />
                  {ids.has(n.id) && <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white"><Check size={22} /></span>}
                </span>
                <span className="mt-1 block truncate text-[12px]">{n.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
