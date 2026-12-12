"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Eye, EyeOff, ImagePlus, Trash2 } from "lucide-react"
import { AdminButton, PageHeader, Skeleton } from "@/components/Admin/ui/kit"
import CollectionsPanel from "@/components/Admin/Pages/CollectionsPanel"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { uploadStoryFile } from "@/lib/storyUpload"
import { sortByOrder, type UniversesSettings } from "@/lib/universes"
import { getProductType } from "@/lib/productTypes"

type Def = { id: string; label: string; types: string[] }
type P = { id: number; name: string; slug: string; product_type: string; is_hidden: boolean; createdAt: string; thumbnail_url: string | null; universe: string | null; universes: string[] }
type Data = { universes: UniversesSettings; defs: Def[]; products: P[] }

const INPUT = "h-11 w-full rounded-xl border border-[#e0dbd3] bg-white px-3 text-[16px] outline-none focus:border-[#171717]"
const TABS = [["universes", "Univers"], ["selections", "Sélections"]] as const

/* ====================================================================
   UNIVERS & SÉLECTIONS
   - Univers : Parfums, Thés, Soins, Maison, Coffrets, Vestiaire. Un produit y va seul selon son type.
     Ici on règle le titre, le texte, l'image, la visibilité et l'ordre des produits.
   - Sélections : des listes libres (nouveautés, éditions…) que l'on coche aussi depuis la fiche d'un produit.
   ==================================================================== */
export default function UniversesPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("universes")
  const [data, setData] = useState<Data | null>(null)
  const [saved, setSaved] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState("")
  const file = useRef<HTMLInputElement>(null)
  const target = useRef("")

  const load = useCallback(() => {
    api.get<Data>("/api/admin/universes").then((d) => { setData(d); setSaved(JSON.stringify(d.universes)) }).catch((e) => notify.error(errorMessage(e)))
  }, [])
  useEffect(load, [load])

  const dirty = !!data && JSON.stringify(data.universes) !== saved
  const patch = (id: string, p: Partial<UniversesSettings[string]>) => setData((d) => (d ? { ...d, universes: { ...d.universes, [id]: { ...d.universes[id], ...p } } } : d))

  async function save() {
    if (!data) return
    setBusy("save")
    try {
      const r = await api.post<{ universes: UniversesSettings }>("/api/admin/universes", { op: "save", universes: data.universes })
      setData({ ...data, universes: r.universes })
      setSaved(JSON.stringify(r.universes))
      notify.success("Univers enregistrés")
    } catch (e) { notify.error(errorMessage(e)) } finally { setBusy("") }
  }

  async function pickImage(f: File | undefined) {
    const id = target.current
    if (!f || !id) return
    setBusy("img-" + id)
    try { patch(id, { image_url: await uploadStoryFile(f, "story-media") }) } catch (e) { notify.error(errorMessage(e)) } finally { setBusy(""); if (file.current) file.current.value = "" }
  }

  function move(id: string, list: P[], i: number, d: -1 | 1) {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const ids = list.map((p) => p.id)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    patch(id, { order: ids })
  }

  return (
    <div>
      <PageHeader eyebrow="Contenu du site" title="Univers & sélections" description="Un produit va seul dans son univers selon son type. Ici tu règles chaque univers et l'ordre de ses produits. Les sélections sont des listes libres." />
      <div className="mb-5 inline-flex gap-1 rounded-full bg-[#171717]/[0.05] p-1">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-full px-5 py-2 text-sm ${tab === id ? "bg-white font-medium shadow-sm" : "text-[#7a756d]"}`}>{label}</button>
        ))}
      </div>

      {tab === "selections" && <CollectionsPanel />}

      {tab === "universes" && (!data ? <Skeleton className="h-64 w-full" /> : (
        <div className="space-y-3 pb-28">
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
          {data.defs.map((u) => {
            const s = data.universes[u.id]
            const mine = data.products.filter((p) => (p.universes ?? [p.universe]).includes(u.id))
            const shown = sortByOrder(mine.filter((p) => !p.is_hidden), s.order)
            const hidden = mine.filter((p) => p.is_hidden).length
            const isOpen = open === u.id
            return (
              <section key={u.id} className="overflow-hidden rounded-3xl border border-[#e9e5df] bg-white">
                <div className="flex items-center gap-3 p-4">
                  <button type="button" onClick={() => setOpen(isOpen ? null : u.id)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    {s.image_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.image_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" /> : <span className="h-12 w-12 shrink-0 rounded-xl bg-[#f0ece5]" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{s.title || u.label}</span>
                      <span className="block text-xs text-[#7a756d]">{shown.length} produit{shown.length > 1 ? "s" : ""}{hidden ? ` · ${hidden} masqué${hidden > 1 ? "s" : ""}` : ""}{!s.visible ? " · univers masqué" : shown.length === 0 ? " · vide, donc absent du menu" : ""}</span>
                    </span>
                    <ChevronDown size={18} className={`shrink-0 text-[#9a948a] transition ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  <button type="button" onClick={() => patch(u.id, { visible: !s.visible })} aria-label={s.visible ? "Masquer cet univers du site" : "Afficher cet univers sur le site"} aria-pressed={s.visible} className="shrink-0 rounded-full p-2.5 text-[#7a756d] hover:bg-[#f5f2ec]">{s.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                </div>
                {isOpen && (
                  <div className="space-y-4 border-t border-[#f0ece5] p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label><span className="mb-1 block text-xs text-[#7a756d]">Titre (vide = « {u.label} », traduit seul)</span><input value={s.title} onChange={(e) => patch(u.id, { title: e.target.value })} maxLength={60} placeholder={u.label} className={INPUT} /></label>
                      <div>
                        <span className="mb-1 block text-xs text-[#7a756d]">Image du haut de page</span>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => { target.current = u.id; file.current?.click() }} disabled={!!busy} className="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm ring-1 ring-[#e0dbd3] disabled:opacity-50"><ImagePlus size={15} />{busy === "img-" + u.id ? "Envoi…" : s.image_url ? "Changer" : "Choisir"}</button>
                          {s.image_url && <button type="button" aria-label="Retirer l'image" onClick={() => patch(u.id, { image_url: null })} className="flex h-11 w-11 items-center justify-center rounded-xl text-[#b3261e] ring-1 ring-[#e0dbd3]"><Trash2 size={15} /></button>}
                        </div>
                      </div>
                    </div>
                    <label className="block"><span className="mb-1 block text-xs text-[#7a756d]">Texte d'introduction (une phrase par ligne)</span><textarea value={s.body} onChange={(e) => patch(u.id, { body: e.target.value })} maxLength={600} rows={3} className="w-full rounded-xl border border-[#e0dbd3] bg-white p-3 text-[16px] leading-relaxed outline-none focus:border-[#171717]" /></label>

                    <div>
                      <p className="mb-2 text-xs text-[#7a756d]">Ordre des produits sur le site. Un nouveau produit arrive en premier. Types rangés ici : {u.types.map((t) => getProductType(t).label).join(", ")}.</p>
                      {shown.length === 0 ? <p className="rounded-xl bg-[#f5f2ec] p-3 text-sm text-[#7a756d]">Aucun produit de ce type pour l'instant. Crée un produit et choisis son type : il arrivera ici tout seul.</p> : (
                        <ul className="space-y-1.5">
                          {shown.map((p, i) => (
                            <li key={p.id} className="flex items-center gap-2 rounded-2xl bg-[#faf8f4] p-2">
                              <span className="w-5 shrink-0 text-center text-xs tabular-nums text-[#9a948a]">{i + 1}</span>
                              {p.thumbnail_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.thumbnail_url} alt="" className="h-11 w-9 shrink-0 rounded-lg object-cover" /> : <span className="h-11 w-9 shrink-0 rounded-lg bg-[#f0ece5]" />}
                              <Link href={`/admin/catalog/${p.id}`} className="min-w-0 flex-1 truncate text-sm">{p.name}</Link>
                              <button type="button" aria-label={`Monter ${p.name}`} disabled={i === 0} onClick={() => move(u.id, shown, i, -1)} className="rounded-full p-2 text-[#7a756d] hover:bg-white disabled:opacity-25"><ArrowUp size={15} /></button>
                              <button type="button" aria-label={`Descendre ${p.name}`} disabled={i === shown.length - 1} onClick={() => move(u.id, shown, i, 1)} className="rounded-full p-2 text-[#7a756d] hover:bg-white disabled:opacity-25"><ArrowDown size={15} /></button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <a href={`/univers/${u.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#7a756d] underline"><ExternalLink size={14} />Voir la page sur le site</a>
                  </div>
                )}
              </section>
            )
          })}
          {(() => {
            const out = data.products.filter((p) => !p.universe)
            return out.length ? <p className="px-1 text-xs text-[#7a756d]">{out.length} produit{out.length > 1 ? "s" : ""} hors univers (objets Kiban, lampes, « autre ») : ils restent sur leurs pages actuelles.</p> : null
          })()}
          {dirty && (
            <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-[#e9e5df] bg-white/95 p-3 backdrop-blur" style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)" }}>
              <AdminButton variant="primary" onClick={save} disabled={busy === "save"}>{busy === "save" ? "Enregistrement…" : "Enregistrer les univers"}</AdminButton>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
