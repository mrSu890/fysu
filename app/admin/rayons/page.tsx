"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Eye, EyeOff, ImagePlus, Plus, Trash2 } from "lucide-react"
import { AdminButton, PageHeader, Skeleton } from "@/components/Admin/ui/kit"
import CollectionsPanel from "@/components/Admin/Pages/CollectionsPanel"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { uploadStoryFile } from "@/lib/storyUpload"
import { PRODUCT_TYPE_LIST } from "@/lib/productTypes"
import { RAYONS, sectionName, sectionsOf, slugify, sortByOrder, type RayonId, type RayonsSettings, type Section } from "@/lib/rayons"

type P = {
  id: number
  name: string
  product_type: string
  is_hidden: boolean
  is_archived: boolean
  createdAt: string
  thumbnail_url: string | null
  chosen: string[]
  set_items: number[]
}
type Data = { rayons: RayonsSettings; kibanIds: number[]; products: P[] }

const INPUT = "h-11 w-full rounded-xl border border-[#e0dbd3] bg-white px-3 text-[16px] outline-none focus:border-[#171717]"
const AREA = "w-full rounded-xl border border-[#e0dbd3] bg-white p-3 text-[16px] leading-relaxed outline-none focus:border-[#171717]"
const LABEL = "mb-1 block text-xs text-[#7a756d]"
const TABS: [RayonId | "selections", string][] = [["fygrances", "FY'grances"], ["clothing", "Clothing"], ["kiban", "Kiban"], ["selections", "Sélections"]]

/* ====================================================================
   RAYONS & RUBRIQUES
   La boutique a 3 rayons : FY'grances, Clothing, Kiban Collector. Chaque rayon a ses rubriques
   (Parfums, Thés… / Pyjamas, Hauts… / Kibans, Lampes…) et sa page « Tout voir ».
   Un produit arrive seul dans la rubrique de son rayon qui accepte son type ; sur sa fiche,
   « Où il apparaît » permet de choisir une autre rubrique (ou plusieurs).
   Sélections : des listes libres (nouveautés, éditions…) que l'on coche aussi depuis la fiche.
   ==================================================================== */
export default function RayonsPage() {
  const [tab, setTab] = useState<RayonId | "selections">("fygrances")
  const [data, setData] = useState<Data | null>(null)
  const [saved, setSaved] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState("")
  const [newTitle, setNewTitle] = useState("")
  const file = useRef<HTMLInputElement>(null)
  const target = useRef<{ kind: "head" | "section"; id: string } | null>(null)

  const load = useCallback(() => {
    api
      .get<Data>("/api/admin/rayons")
      .then((d) => {
        setData(d)
        setSaved(JSON.stringify(d.rayons))
      })
      .catch((e) => notify.error(errorMessage(e)))
  }, [])
  useEffect(load, [load])

  const rayons = data?.rayons
  const dirty = !!rayons && JSON.stringify(rayons) !== saved
  const setRayons = (next: RayonsSettings) => setData((d) => (d ? { ...d, rayons: next } : d))
  const patchSection = (id: string, p: Partial<Section>) =>
    rayons && setRayons({ ...rayons, sections: rayons.sections.map((s) => (s.id === id ? { ...s, ...p } : s)) })

  // place de chaque produit, recalculée à l'écran pendant qu'on règle les rubriques
  const placement = useMemo(() => {
    const out = new Map<string, P[]>()
    if (!data || !rayons) return out
    const typeOf = new Map(data.products.map((p) => [p.id, p.product_type]))
    const kiban = new Set(data.kibanIds)
    for (const p of data.products) {
      if (p.is_archived) continue
      for (const id of sectionsOf({ id: p.id, product_type: p.product_type, chosen: p.chosen, setItems: p.set_items }, rayons.sections, (x) => typeOf.get(x), kiban)) {
        out.set(id, [...(out.get(id) ?? []), p])
      }
    }
    return out
  }, [data, rayons])

  async function save(next?: RayonsSettings, message = "Rayons enregistrés") {
    const value = next ?? rayons
    if (!value) return
    setBusy("save")
    try {
      const r = await api.post<{ rayons: RayonsSettings }>("/api/admin/rayons", { op: "save", rayons: value })
      setRayons(r.rayons)
      setSaved(JSON.stringify(r.rayons))
      notify.success(message)
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy("")
    }
  }

  async function pickImage(f: File | undefined) {
    const t = target.current
    if (!f || !t || !rayons) return
    setBusy("img-" + t.id)
    try {
      const url = await uploadStoryFile(f, "story-media")
      if (t.kind === "section") patchSection(t.id, { image_url: url })
      else setRayons({ ...rayons, heads: { ...rayons.heads, [t.id]: { ...rayons.heads[t.id as RayonId], image_url: url } } })
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy("")
      if (file.current) file.current.value = ""
    }
  }
  const chooseImage = (kind: "head" | "section", id: string) => {
    target.current = { kind, id }
    file.current?.click()
  }

  function addSection(rayon: RayonId) {
    if (!rayons) return
    const title = newTitle.trim()
    if (!title) return
    let id = slugify(title)
    for (let i = 2; rayons.sections.some((s) => s.id === id); i++) id = `${slugify(title).slice(0, 36)}-${i}`
    setRayons({ ...rayons, sections: [...rayons.sections, { id, rayon, title, body: "", image_url: null, visible: true, types: [], order: [] }] })
    setNewTitle("")
    setOpen(id)
  }

  // suppression en deux temps (pas de fenêtre du navigateur), enregistrée tout de suite
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  function removeSection(s: Section) {
    if (!rayons) return
    if (confirmDelete !== s.id) {
      setConfirmDelete(s.id)
      return
    }
    setConfirmDelete(null)
    setOpen(null)
    const next = { ...rayons, sections: rayons.sections.filter((x) => x.id !== s.id) }
    setRayons(next)
    save(next, `Rubrique « ${sectionName(s, "fr")} » supprimée`)
  }

  function moveSection(rayon: RayonId, id: string, d: -1 | 1) {
    if (!rayons) return
    const mine = rayons.sections.filter((s) => s.rayon === rayon)
    const i = mine.findIndex((s) => s.id === id)
    const j = i + d
    if (i < 0 || j < 0 || j >= mine.length) return
    ;[mine[i], mine[j]] = [mine[j], mine[i]]
    setRayons({ ...rayons, sections: [...rayons.sections.filter((s) => s.rayon !== rayon), ...mine] })
  }

  function moveProduct(s: Section, list: P[], i: number, d: -1 | 1) {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const ids = list.map((p) => p.id)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    patchSection(s.id, { order: ids })
  }

  const rayon = tab !== "selections" ? RAYONS.find((r) => r.id === tab)! : null

  return (
    <div>
      <PageHeader
        eyebrow="Contenu du site"
        title="Rayons & rubriques"
        description="3 rayons : FY'grances, Clothing, Kiban. Chacun a ses rubriques et sa page « Tout voir ». Un produit arrive seul dans la rubrique qui accepte son type ; sur sa fiche, tu peux en choisir une autre."
      />
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto rounded-full bg-[#171717]/[0.05] p-1 sm:inline-flex">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setOpen(null) }} className={`shrink-0 rounded-full px-5 py-2 text-sm ${tab === id ? "bg-white font-medium shadow-sm" : "text-[#7a756d]"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "selections" && <CollectionsPanel />}

      {rayon && (!rayons ? <Skeleton className="h-64 w-full" /> : (() => {
        const head = rayons.heads[rayon.id]
        const mine = rayons.sections.filter((s) => s.rayon === rayon.id)
        return (
          <div className="space-y-3 pb-28">
            <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />

            {/* ---------- page « Tout voir » du rayon ---------- */}
            <section className="rounded-3xl border border-[#e9e5df] bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-medium">Page « Tout voir »</p>
                <a href={rayon.path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#7a756d] underline"><ExternalLink size={14} />Voir</a>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={LABEL}>Titre (vide = « {rayon.label} »)</span>
                  <input value={head.title} onChange={(e) => setRayons({ ...rayons, heads: { ...rayons.heads, [rayon.id]: { ...head, title: e.target.value } } })} maxLength={60} placeholder={rayon.label} className={INPUT} />
                </label>
                <div>
                  <span className={LABEL}>Image du haut{rayon.id === "fygrances" ? " (vide = celle d'avant)" : rayon.id === "kiban" ? " (vide = le portrait actuel)" : ""}</span>
                  <ImageControl url={head.image_url} busy={busy === "img-" + rayon.id} onPick={() => chooseImage("head", rayon.id)} onClear={() => setRayons({ ...rayons, heads: { ...rayons.heads, [rayon.id]: { ...head, image_url: null } } })} />
                </div>
              </div>
              <label className="mt-3 block">
                <span className={LABEL}>Texte d'introduction{rayon.id === "fygrances" ? " (vide = rien ; le manifeste reste en dessous)" : rayon.id === "kiban" ? " (vide = le texte actuel)" : ""}</span>
                <textarea value={head.body} onChange={(e) => setRayons({ ...rayons, heads: { ...rayons.heads, [rayon.id]: { ...head, body: e.target.value } } })} maxLength={800} rows={3} className={AREA} />
              </label>
            </section>

            {/* ---------- rubriques ---------- */}
            <p className="px-1 pt-3 text-sm font-medium">Rubriques ({mine.length})</p>
            {mine.map((s, si) => {
              const all = placement.get(s.id) ?? []
              const shown = sortByOrder(all.filter((p) => !p.is_hidden), s.order)
              const hidden = all.length - shown.length
              const isOpen = open === s.id
              return (
                <section key={s.id} className="overflow-hidden rounded-3xl border border-[#e9e5df] bg-white">
                  <div className="flex items-center gap-2 p-3">
                    <button type="button" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      {s.image_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.image_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" /> : <span className="h-12 w-12 shrink-0 rounded-xl bg-[#f0ece5]" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{sectionName(s, "fr")}</span>
                        <span className="block text-xs text-[#7a756d]">
                          {shown.length} produit{shown.length > 1 ? "s" : ""}
                          {hidden ? ` · ${hidden} masqué${hidden > 1 ? "s" : ""}` : ""}
                          {!s.visible ? " · rubrique masquée" : shown.length === 0 ? " · vide, donc absente du site" : ""}
                        </span>
                      </span>
                      <ChevronDown size={18} className={`shrink-0 text-[#9a948a] transition ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    <button type="button" aria-label="Monter la rubrique" disabled={si === 0} onClick={() => moveSection(rayon.id, s.id, -1)} className="shrink-0 rounded-full p-2 text-[#7a756d] hover:bg-[#f5f2ec] disabled:opacity-25"><ArrowUp size={16} /></button>
                    <button type="button" aria-label="Descendre la rubrique" disabled={si === mine.length - 1} onClick={() => moveSection(rayon.id, s.id, 1)} className="shrink-0 rounded-full p-2 text-[#7a756d] hover:bg-[#f5f2ec] disabled:opacity-25"><ArrowDown size={16} /></button>
                    <button type="button" onClick={() => patchSection(s.id, { visible: !s.visible })} aria-label={s.visible ? "Masquer la rubrique" : "Afficher la rubrique"} aria-pressed={s.visible} className="shrink-0 rounded-full p-2 text-[#7a756d] hover:bg-[#f5f2ec]">{s.visible ? <Eye size={17} /> : <EyeOff size={17} />}</button>
                  </div>

                  {isOpen && (
                    <div className="space-y-4 border-t border-[#f0ece5] p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label>
                          <span className={LABEL}>Titre (traduit seul sur le site)</span>
                          <input value={s.title} onChange={(e) => patchSection(s.id, { title: e.target.value })} maxLength={60} placeholder={sectionName({ id: s.id }, "fr")} className={INPUT} />
                        </label>
                        <div>
                          <span className={LABEL}>Image</span>
                          <ImageControl url={s.image_url} busy={busy === "img-" + s.id} onPick={() => chooseImage("section", s.id)} onClear={() => patchSection(s.id, { image_url: null })} />
                        </div>
                      </div>
                      <label className="block">
                        <span className={LABEL}>Texte</span>
                        <textarea value={s.body} onChange={(e) => patchSection(s.id, { body: e.target.value })} maxLength={800} rows={3} className={AREA} />
                      </label>

                      <div>
                        <span className={LABEL}>Arrivent seuls ici, selon leur type (un produit peut aussi être placé ici depuis sa fiche)</span>
                        <div className="flex flex-wrap gap-2">
                          {[...PRODUCT_TYPE_LIST].sort((a, b) => Number(rayon.types.includes(b.id)) - Number(rayon.types.includes(a.id))).map((t) => {
                            const on = s.types.includes(t.id)
                            return (
                              <button key={t.id} type="button" aria-pressed={on} onClick={() => patchSection(s.id, { types: on ? s.types.filter((x) => x !== t.id) : [...s.types, t.id] })} className={`rounded-full px-3.5 py-2 text-sm ${on ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>
                                {t.emoji} {t.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-xs text-[#7a756d]">Ordre des produits sur le site. Un nouveau produit arrive en premier.</p>
                        {shown.length === 0 ? (
                          <p className="rounded-xl bg-[#f5f2ec] p-3 text-sm text-[#7a756d]">Aucun produit pour l'instant. Coche un type ci-dessus, ou choisis cette rubrique dans « Où il apparaît » sur la fiche d'un produit.</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {shown.map((p, i) => (
                              <li key={p.id} className="flex items-center gap-2 rounded-2xl bg-[#faf8f4] p-2">
                                <span className="w-5 shrink-0 text-center text-xs tabular-nums text-[#9a948a]">{i + 1}</span>
                                {p.thumbnail_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.thumbnail_url} alt="" className="h-11 w-9 shrink-0 rounded-lg object-cover" /> : <span className="h-11 w-9 shrink-0 rounded-lg bg-[#f0ece5]" />}
                                <Link href={`/admin/catalog/${p.id}`} className="min-w-0 flex-1 truncate text-sm">{p.name}</Link>
                                <button type="button" aria-label={`Monter ${p.name}`} disabled={i === 0} onClick={() => moveProduct(s, shown, i, -1)} className="rounded-full p-2 text-[#7a756d] hover:bg-white disabled:opacity-25"><ArrowUp size={15} /></button>
                                <button type="button" aria-label={`Descendre ${p.name}`} disabled={i === shown.length - 1} onClick={() => moveProduct(s, shown, i, 1)} className="rounded-full p-2 text-[#7a756d] hover:bg-white disabled:opacity-25"><ArrowDown size={15} /></button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        {rayon.id === "kiban" ? (
                          <a href={`/kiban-collector#r-${s.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#7a756d] underline"><ExternalLink size={14} />Voir sur le site</a>
                        ) : (
                          <a href={`/univers/${s.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#7a756d] underline"><ExternalLink size={14} />Voir sa page</a>
                        )}
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex gap-2">
                            {confirmDelete === s.id && (
                              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-full px-3 py-2 text-sm ring-1 ring-[#e0dbd3]">Annuler</button>
                            )}
                            <button type="button" onClick={() => removeSection(s)} disabled={busy === "save"} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm disabled:opacity-50 ${confirmDelete === s.id ? "bg-[#b3261e] text-white" : "text-[#b3261e] ring-1 ring-[#f0d5d2]"}`}>
                              <Trash2 size={14} />
                              {confirmDelete === s.id ? "Oui, supprimer" : "Supprimer la rubrique"}
                            </button>
                          </div>
                          {confirmDelete === s.id && all.length > 0 && (
                            <p className="text-right text-xs text-[#7a756d]">Ses {all.length} produit{all.length > 1 ? "s" : ""} iront dans une autre rubrique du rayon.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              )
            })}

            {/* ---------- nouvelle rubrique ---------- */}
            <div className="flex gap-2 rounded-3xl border border-dashed border-[#d9d3c9] p-3">
              <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSection(rayon.id)} maxLength={60} placeholder={rayon.id === "clothing" ? "Nouvelle rubrique (ex. Pyjamas)" : rayon.id === "kiban" ? "Nouvelle rubrique (ex. Vases)" : "Nouvelle rubrique (ex. Bougies)"} className={INPUT} />
              <AdminButton icon={Plus} onClick={() => addSection(rayon.id)} disabled={!newTitle.trim()}>Ajouter</AdminButton>
            </div>
            <p className="px-1 text-xs text-[#7a756d]">Une nouvelle rubrique est vide : choisis les types qui y arrivent seuls, ou place les produits depuis leur fiche (« Où il apparaît »).</p>

            {dirty && (
              <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-[#e9e5df] bg-white/95 p-3 backdrop-blur" style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)" }}>
                <AdminButton variant="primary" onClick={() => save()} disabled={busy === "save"}>{busy === "save" ? "Enregistrement…" : "Enregistrer"}</AdminButton>
              </div>
            )}
          </div>
        )
      })())}
    </div>
  )
}

function ImageControl({ url, busy, onPick, onClear }: { url: string | null; busy: boolean; onPick: () => void; onClear: () => void }) {
  return (
    <div className="flex items-center gap-2">
      {url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />}
      <button type="button" onClick={onPick} disabled={busy} className="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm ring-1 ring-[#e0dbd3] disabled:opacity-50">
        <ImagePlus size={15} />
        {busy ? "Envoi…" : url ? "Changer" : "Choisir"}
      </button>
      {url && (
        <button type="button" aria-label="Retirer l'image" onClick={onClear} className="flex h-11 w-11 items-center justify-center rounded-xl text-[#b3261e] ring-1 ring-[#e0dbd3]">
          <Trash2 size={15} />
        </button>
      )}
    </div>
  )
}
