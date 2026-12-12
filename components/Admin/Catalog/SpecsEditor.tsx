"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { uploadStoryFile } from "@/lib/storyUpload"
import { MOMENTS, SKINS, THEINE, ZONES, type Moment, type Specs } from "@/lib/specs"
import ProductPicker, { type PickerProduct } from "@/components/Admin/Pages/ProductPicker"
import { UNIVERSES } from "@/lib/universes"

const INPUT = "h-11 w-full rounded-xl border border-[#e0dbd3] bg-white px-3 text-[16px] outline-none focus:border-[#171717]"
const AREA = "w-full rounded-xl border border-[#e0dbd3] bg-white p-3 text-[16px] leading-relaxed outline-none focus:border-[#171717]"
const LABEL = "mb-1 block text-xs text-[#7a756d]"

export type SpecsType = "tea" | "skincare" | "incense"

function Chips<T extends string>({ all, on, toggle }: { all: { id: T; label: Record<string, string> }[]; on: T[]; toggle: (id: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {all.map((x) => (
        <button key={x.id} type="button" onClick={() => toggle(x.id)} aria-pressed={on.includes(x.id)} className={`rounded-full px-4 py-2.5 text-sm ${on.includes(x.id) ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{x.label.fr}</button>
      ))}
    </div>
  )
}
const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

/* Fiche technique selon le type : thé (infusion), soin (peau, zone, durée après ouverture), encens ou bougie (combustion).
   Un champ vide n'apparaît pas sur le site. */
export default function SpecsEditor({ type, value, onChange }: { type: SpecsType; value: Specs; onChange: (s: Specs) => void }) {
  const set = <K extends "tea" | "care" | "burn">(k: K, p: Record<string, unknown>) => onChange({ ...value, [k]: { ...value[k], ...p } })
  const setContent = (p: Partial<Specs["content"]>) => onChange({ ...value, content: { ...value.content, ...p } })
  // champ nombre : on garde ce qui est tapé (même vide), le nettoyage se fait à l'enregistrement
  const n = (k: "tea" | "care" | "burn", f: string) => ({
    value: ((value[k] as Record<string, unknown>)[f] as number | string | undefined) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, { [f]: e.target.value === "" ? undefined : e.target.value }),
    inputMode: "decimal" as const,
    className: INPUT,
  })
  const ritual = value.content.ritual
  const setStep = (i: number, v: string) => setContent({ ritual: ritual.map((s, j) => (j === i ? v : s)) })
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= ritual.length) return
    const next = [...ritual]
    ;[next[i], next[j]] = [next[j], next[i]]
    setContent({ ritual: next })
  }
  const moments = (k: "tea" | "care" | "burn") => ((value[k] as { moments?: Moment[] }).moments ?? []) as Moment[]
  const MomentChips = ({ k }: { k: "tea" | "care" | "burn" }) => (
    <>
      <p className={`${LABEL} mt-4`}>Moment de la journée</p>
      <Chips all={MOMENTS} on={moments(k)} toggle={(m) => set(k, { moments: flip(moments(k), m) })} />
    </>
  )

  return (
    <div className="space-y-6 sm:col-span-2">
      {type === "tea" && (
        <div>
          <p className="mb-1 text-sm font-medium">Infusion</p>
          <p className="mb-3 text-xs text-[#9a948a]">Les repères affichés sur la fiche. Laisse vide ce que tu ne veux pas montrer.</p>
          <div className="grid grid-cols-2 gap-3">
            <label><span className={LABEL}>Température (°C)</span><input {...n("tea", "temp")} placeholder="85" /></label>
            <label><span className={LABEL}>Infusions possibles</span><input {...n("tea", "infusions")} placeholder="2" /></label>
            <label><span className={LABEL}>Temps, de (min)</span><input {...n("tea", "tmin")} placeholder="3" /></label>
            <label><span className={LABEL}>à (min, facultatif)</span><input {...n("tea", "tmax")} placeholder="4" /></label>
            <label><span className={LABEL}>Dose (g par tasse)</span><input {...n("tea", "grams")} placeholder="2,5" /></label>
            <label><span className={LABEL}>Eau (ml par tasse)</span><input {...n("tea", "ml")} placeholder="200" /></label>
          </div>
          <p className={`${LABEL} mt-4`}>Théine</p>
          <div className="flex flex-wrap gap-2">
            {THEINE.map((t) => (
              <button key={t.id} type="button" onClick={() => set("tea", { theine: value.tea.theine === t.id ? undefined : t.id })} aria-pressed={value.tea.theine === t.id} className={`rounded-full px-4 py-2.5 text-sm ${value.tea.theine === t.id ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{t.label.fr}</button>
            ))}
          </div>
          <MomentChips k="tea" />
        </div>
      )}

      {type === "skincare" && (
        <div>
          <p className="mb-1 text-sm font-medium">Le soin</p>
          <p className="mb-3 text-xs text-[#9a948a]">Pour qui, pour où, pour quand. Les ingrédients et le mode d'emploi restent dans les textes du produit, plus bas.</p>
          <p className={LABEL}>Type de peau</p>
          <Chips all={SKINS} on={value.care.skin ?? []} toggle={(v) => set("care", { skin: flip(value.care.skin ?? [], v) })} />
          <p className={`${LABEL} mt-4`}>Zone</p>
          <Chips all={ZONES} on={value.care.zones ?? []} toggle={(v) => set("care", { zones: flip(value.care.zones ?? [], v) })} />
          <MomentChips k="care" />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label><span className={LABEL}>Texture</span><input value={value.content.texture} onChange={(e) => setContent({ texture: e.target.value })} maxLength={200} placeholder="Baume fondant" className={INPUT} /></label>
            <label><span className={LABEL}>À utiliser dans les (mois après ouverture)</span><input {...n("care", "pao")} placeholder="12" /></label>
          </div>
          <label className={`${LABEL} mt-4`} htmlFor="care-origin">Fabrication (lieu, atelier)</label>
          <input id="care-origin" value={value.content.origin} onChange={(e) => setContent({ origin: e.target.value })} maxLength={200} placeholder="Fabriqué à Grasse, France" className={INPUT} />
        </div>
      )}

      {type === "incense" && (
        <div>
          <p className="mb-1 text-sm font-medium">Combustion</p>
          <p className="mb-3 text-xs text-[#9a948a]">Durée d'un bâtonnet, d'un cône ou de la bougie, et contenu de la boîte.</p>
          <div className="grid grid-cols-2 gap-3">
            <label><span className={LABEL}>Durée</span><input {...n("burn", "time")} placeholder="30" /></label>
            <div>
              <span className={LABEL}>Unité</span>
              <div className="flex gap-2">
                {(["min", "h"] as const).map((u) => (
                  <button key={u} type="button" onClick={() => set("burn", { unit: u })} aria-pressed={(value.burn.unit ?? "min") === u} className={`h-11 flex-1 rounded-xl text-sm ${(value.burn.unit ?? "min") === u ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{u === "min" ? "minutes" : "heures"}</button>
                ))}
              </div>
            </div>
            <label><span className={LABEL}>Pièces dans la boîte</span><input {...n("burn", "pieces")} placeholder="20" /></label>
          </div>
          <MomentChips k="burn" />
        </div>
      )}

      {type !== "skincare" && (
        <div>
          <label className={LABEL} htmlFor="sp-origin">{type === "tea" ? "Origine (région, jardin, récolte)" : "Origine (lieu, atelier)"}</label>
          <input id="sp-origin" value={value.content.origin} onChange={(e) => setContent({ origin: e.target.value })} maxLength={200} placeholder={type === "tea" ? "Uji, Japon · récolte de printemps" : "Roulé à la main à Awaji, Japon"} className={INPUT} />
          <label className={`${LABEL} mt-4`} htmlFor="sp-ing">{type === "tea" ? "Ingrédients (liste complète, allergènes compris)" : "Composition"}</label>
          <textarea id="sp-ing" value={value.content.ingredients} onChange={(e) => setContent({ ingredients: e.target.value })} maxLength={1500} rows={3} placeholder={type === "tea" ? "Thé vert, écorces de yuzu, fleurs de bleuet" : "Poudre de bois de santal, résine, huiles essentielles"} className={AREA} />
          {type === "incense" && (
            <>
              <label className={`${LABEL} mt-4`} htmlFor="sp-safe">Précautions</label>
              <textarea id="sp-safe" value={value.content.safety} onChange={(e) => setContent({ safety: e.target.value })} maxLength={800} rows={3} placeholder="Ne jamais laisser brûler sans surveillance. Poser sur un support résistant à la chaleur. Aérer la pièce." className={AREA} />
            </>
          )}
        </div>
      )}

      {type !== "skincare" && (
        <div>
          <p className="mb-1 text-sm font-medium">Rituel</p>
          <p className="mb-3 text-xs text-[#9a948a]">Les gestes, dans l'ordre, en phrases courtes. Ils s'affichent numérotés sur la fiche.</p>
          <div className="space-y-2">
            {ritual.map((s, i) => (
              <div key={i} className="flex items-start gap-2 rounded-2xl border border-[#e9e5df] bg-white p-2">
                <span className="mt-2.5 w-6 shrink-0 text-center text-sm tabular-nums text-[#9a948a]">{i + 1}</span>
                <textarea value={s} onChange={(e) => setStep(i, e.target.value)} maxLength={400} rows={2} aria-label={`Étape ${i + 1}`} className="min-w-0 flex-1 rounded-lg bg-[#f5f2ec] p-2 text-[16px] leading-snug outline-none" />
                <span className="flex shrink-0 flex-col">
                  <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full p-1.5 text-[#7a756d] disabled:opacity-25"><ArrowUp size={14} /></button>
                  <button type="button" aria-label="Descendre" disabled={i === ritual.length - 1} onClick={() => move(i, 1)} className="rounded-full p-1.5 text-[#7a756d] disabled:opacity-25"><ArrowDown size={14} /></button>
                </span>
                <button type="button" aria-label={`Retirer l'étape ${i + 1}`} onClick={() => setContent({ ritual: ritual.filter((_, j) => j !== i) })} className="mt-1 shrink-0 rounded-full p-2 text-[#b3261e]"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          {ritual.length < 8 && (
            <button type="button" onClick={() => setContent({ ritual: [...ritual, ""] })} className="mt-3 flex items-center gap-1.5 rounded-full bg-[#171717] px-4 py-2.5 text-sm text-white"><Plus size={15} />Ajouter une étape</button>
          )}
        </div>
      )}
    </div>
  )
}

/* Prix par format : vide = prix du produit. */
export function FormatPrices({ sizes, base, value, onChange }: { sizes: string[]; base: string; value: Specs; onChange: (s: Specs) => void }) {
  const key = (l: string) => l.trim().toLowerCase().replace(/\s+/g, " ")
  const labels = Array.from(new Map(sizes.map((l) => l.trim()).filter(Boolean).map((l) => [key(l), l])).values())
  if (labels.length < 2) return null
  const setPrice = (label: string, v: string) => {
    const prices = { ...(value.prices as Record<string, number | string>) }
    if (v.trim() === "") delete prices[key(label)]
    else prices[key(label)] = v
    onChange({ ...value, prices: prices as Record<string, number> })
  }
  return (
    <div className="sm:col-span-2">
      <p className="mb-1 text-sm font-medium">Prix par format</p>
      <p className="mb-3 text-xs text-[#9a948a]">Laisse vide pour garder le prix du produit ({base || "—"} €). Le prix affiché et payé suit le format choisi.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {labels.map((l) => (
          <label key={l}>
            <span className={LABEL}>{l} (€)</span>
            <input inputMode="decimal" value={(value.prices as Record<string, number | string>)[key(l)] ?? ""} onChange={(e) => setPrice(l, e.target.value)} placeholder={base} className={INPUT} />
          </label>
        ))}
      </div>
    </div>
  )
}

/* Set / coffret : contenu fixe, ou « N au choix ». Le prix du set est le prix du produit.
   Le contenu peut mélanger des produits du site (avec leur format dans le set, par ex. « 10 ml »)
   et des éléments qui ne sont pas vendus seuls (formats voyage, accessoires…). */
export function SetEditor({ value, onChange, products, selfId }: { value: Specs; onChange: (s: Specs) => void; products: PickerProduct[]; selfId: number }) {
  const set = value.set
  const patch = (p: Partial<Specs["set"]>) => onChange({ ...value, set: { ...set, ...p } })
  // un set ne peut pas se contenir lui-même
  const list = products.filter((p) => p.id !== selfId)
  const total = set.items.length + set.custom.length
  const [busy, setBusy] = useState<number | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const target = useRef(-1)
  const setCustom = (i: number, p: Partial<Specs["set"]["custom"][number]>) => patch({ custom: set.custom.map((c, j) => (j === i ? { ...c, ...p } : c)) })

  async function pickImage(f: File | undefined) {
    const i = target.current
    if (!f || i < 0) return
    setBusy(i)
    try { setCustom(i, { image: await uploadStoryFile(f, "story-media") }) } catch (e) { notify.error(errorMessage(e)) } finally { setBusy(null); if (file.current) file.current.value = "" }
  }

  return (
    <div className="space-y-5 sm:col-span-2">
      <div>
        <p className="mb-1 text-sm font-medium">Contenu du set</p>
        <p className="mb-3 text-xs text-[#9a948a]">Le prix du set est le prix indiqué plus haut. Son stock se règle dans ses formats, comme un produit normal.</p>
        <div className="flex gap-2">
          {([["fixed", "Contenu fixe"], ["pick", "Au choix du client"]] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => patch({ mode: id, count: id === "pick" ? Math.max(1, set.count || Math.min(3, total || 3)) : 0 })} aria-pressed={set.mode === id} className={`h-11 flex-1 rounded-xl text-sm ${set.mode === id ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{label}</button>
          ))}
        </div>
      </div>
      {set.mode === "pick" && (
        <label className="block">
          <span className={LABEL}>Nombre d'éléments à choisir</span>
          <input inputMode="numeric" value={set.count || ""} onChange={(e) => patch({ count: Math.max(0, Math.min(30, Number(e.target.value.replace(/\D/g, "")) || 0)) })} className={INPUT} />
          <span className="mt-1 block text-xs text-[#9a948a]">Le client peut prendre plusieurs fois le même élément.</span>
          {total === 0 && <span className="mt-1 block text-xs text-[#b3261e]">Ajoute au moins un élément ci-dessous.</span>}
        </label>
      )}

      <div>
        <p className="mb-1 text-sm font-medium">Où il apparaît</p>
        <p className="mb-3 text-xs text-[#9a948a]">Toujours dans Coffrets. Coche aussi l'univers de son contenu : un set de parfums apparaît dans Parfums. Rien de coché = déduit des produits du site qu'il contient.</p>
        <div className="flex flex-wrap gap-2">
          {UNIVERSES.filter((u) => u.id !== "coffrets").map((u) => {
            const on = set.universes.includes(u.id)
            return (
              <button key={u.id} type="button" aria-pressed={on} onClick={() => patch({ universes: on ? set.universes.filter((x) => x !== u.id) : [...set.universes, u.id] })} className={`rounded-full px-4 py-2.5 text-sm ${on ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{u.label.fr}</button>
            )
          })}
        </div>
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Éléments qui ne sont pas vendus seuls ({set.custom.length})</p>
        <p className="mb-3 text-xs text-[#9a948a]">Par exemple les flacons d'un travel set : un nom, un format, une photo. Ils n'ont pas de page sur le site.</p>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
        <div className="space-y-2">
          {set.custom.map((c, i) => (
            <div key={i} className="flex items-center gap-2 rounded-2xl border border-[#e9e5df] bg-white p-2">
              <button type="button" onClick={() => { target.current = i; file.current?.click() }} disabled={busy !== null} aria-label={c.image ? "Changer la photo" : "Ajouter une photo"} className="relative flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f0ece5] text-[#9a948a]">
                {c.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.image} alt="" className="h-full w-full object-cover" /> : <Plus size={16} />}
                {busy === i && <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-[10px] text-[#171717]">…</span>}
              </button>
              <div className="grid min-w-0 flex-1 grid-cols-[1fr_5.5rem] gap-2">
                <input value={c.name} onChange={(e) => setCustom(i, { name: e.target.value })} maxLength={80} placeholder="Saudade" aria-label="Nom" className="h-11 min-w-0 rounded-lg bg-[#f5f2ec] px-3 text-[16px] outline-none" />
                <input value={c.detail} onChange={(e) => setCustom(i, { detail: e.target.value })} maxLength={60} placeholder="10 ml" aria-label="Format" className="h-11 min-w-0 rounded-lg bg-[#f5f2ec] px-3 text-[16px] outline-none" />
              </div>
              <button type="button" aria-label={`Retirer ${c.name || "cet élément"}`} onClick={() => patch({ custom: set.custom.filter((_, j) => j !== i) })} className="shrink-0 rounded-full p-2 text-[#b3261e]"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        {set.custom.length < 30 && (
          <button type="button" onClick={() => patch({ custom: [...set.custom, { key: -(set.custom.length + 1), name: "", detail: "", image: null }] })} className="mt-3 flex items-center gap-1.5 rounded-full bg-[#171717] px-4 py-2.5 text-sm text-white"><Plus size={15} />Ajouter un élément</button>
        )}
        {set.custom.some((c) => !c.name.trim()) && <p className="mt-2 text-xs text-[#b3261e]">Un élément sans nom ne sera pas enregistré.</p>}
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Produits du site dans le set ({set.items.length})</p>
        <p className="mb-3 text-xs text-[#9a948a]">Facultatif. La fiche du set renvoie vers leur page.</p>
        <ProductPicker products={list} value={set.items} onChange={(ids) => patch({ items: ids.slice(0, 30) })} />
        {set.items.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className={LABEL}>Quel format de chaque produit est dans le set ? Sa photo et son nom s'affichent sur le coffret.</p>
            {set.items.map((id) => {
              const p = products.find((x) => x.id === id)
              return (
                <div key={id} className="rounded-2xl border border-[#e9e5df] bg-white p-2.5">
                  <p className="mb-2 truncate text-sm font-medium">{p?.name ?? `Produit ${id}`}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <FormatSelect
                      productId={id}
                      value={set.formats[String(id)] ?? ""}
                      onChange={(formatId, formatName) => {
                        const formats = { ...set.formats }
                        if (formatId) formats[String(id)] = formatId
                        else delete formats[String(id)]
                        // le nom du format choisi devient le texte affiché (modifiable à droite)
                        patch({ formats, details: { ...set.details, [String(id)]: formatName || set.details[String(id)] || "" } })
                      }}
                    />
                    <input value={set.details[String(id)] ?? ""} onChange={(e) => patch({ details: { ...set.details, [String(id)]: e.target.value } })} maxLength={60} placeholder="Texte affiché (10 ml)" aria-label={`Format affiché de ${p?.name ?? "ce produit"} dans le set`} className="h-11 min-w-0 flex-1 rounded-lg border border-[#e0dbd3] bg-white px-3 text-[16px] outline-none" />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/* Les formats d'un produit (100 ml, 10 ml…), y compris ceux qui ne sont pas vendus seuls. */
function FormatSelect({ productId, value, onChange }: { productId: number; value: string; onChange: (formatId: string, formatName: string) => void }) {
  const [formats, setFormats] = useState<{ id: string; name: string }[] | null>(null)
  useEffect(() => {
    let off = false
    api
      .get<{ product_colors?: { id: string; name: string; display_order?: number }[] }>(`/api/admin/products/${productId}`)
      .then((p) => { if (!off) setFormats([...(p.product_colors ?? [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)).map((c) => ({ id: String(c.id), name: c.name }))) })
      .catch(() => { if (!off) setFormats([]) })
    return () => { off = true }
  }, [productId])
  if (!formats) return <span className="text-xs text-[#9a948a]">Formats…</span>
  // un seul format : rien à choisir
  if (formats.length < 2) return null
  return (
    <select value={value} onChange={(e) => onChange(e.target.value, formats.find((f) => f.id === e.target.value)?.name ?? "")} aria-label="Format dans le set" className="h-11 rounded-lg border border-[#e0dbd3] bg-white px-2 text-[16px]">
      <option value="">Format principal</option>
      {formats.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
    </select>
  )
}
