"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { RAYONS, sectionName, sectionsOf, type RayonsSettings } from "@/lib/rayons"
import type { Specs } from "@/lib/specs"

type Selection = { id: string | number; title: string; visible: boolean; products: number[] }
type Data = { rayons: RayonsSettings; kibanIds: number[]; products: { id: number; product_type: string }[]; selections: Selection[] }

/* « Où il apparaît »
   - Rubriques : automatique (selon le type) ou choisies ici, une ou plusieurs. Enregistré avec le produit.
   - Sélections : cocher ou décocher s'enregistre tout de suite. */
export default function PlacementBox({ productId, type, specs, onChange }: { productId: number; type: string; specs: Specs; onChange: (s: Specs) => void }) {
  const [data, setData] = useState<Data | null>(null)
  const [busy, setBusy] = useState<string | number | null>(null)
  const [choose, setChoose] = useState(false)

  useEffect(() => {
    api.get<Data>("/api/admin/rayons").then(setData).catch(() => setData(null))
  }, [])
  useEffect(() => {
    if (specs.sections.length) setChoose(true)
  }, [specs.sections.length])

  const sections = data?.rayons.sections ?? []
  const typeOf = new Map((data?.products ?? []).map((p) => [p.id, p.product_type]))
  const auto = data
    ? sectionsOf({ id: productId, product_type: type, chosen: [], setItems: type === "set" ? specs.set.items : [] }, sections, (id) => typeOf.get(id), new Set(data.kibanIds))
    : []
  const label = (id: string) => {
    const s = sections.find((x) => x.id === id)
    const r = RAYONS.find((x) => x.id === s?.rayon)
    return s ? `${r?.label ?? ""} › ${sectionName(s, "fr")}` : id
  }

  function toggleSection(id: string) {
    const on = specs.sections.includes(id)
    onChange({ ...specs, sections: on ? specs.sections.filter((x) => x !== id) : [...specs.sections, id] })
  }

  async function toggle(s: Selection) {
    const on = !s.products.includes(productId)
    setBusy(s.id)
    // l'écran change tout de suite ; en cas de refus du serveur, on revient en arrière
    setData((d) => (d ? { ...d, selections: d.selections.map((x) => (x.id === s.id ? { ...x, products: on ? [...x.products, productId] : x.products.filter((id) => id !== productId) } : x)) } : d))
    try {
      await api.post("/api/admin/rayons", { op: "selection", collectionId: s.id, productId, on })
    } catch (e) {
      setData((d) => (d ? { ...d, selections: d.selections.map((x) => (x.id === s.id ? s : x)) } : d))
      notify.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const chip = (on: boolean) => `flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm disabled:opacity-60 ${on ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`

  return (
    <div className="rounded-2xl border border-[#e9e5df] bg-[#faf8f4] p-3 sm:col-span-2">
      <p className="text-sm font-medium">Où il apparaît</p>
      {!data ? (
        <p className="mt-1 text-sm text-[#7a756d]">…</p>
      ) : (
        <>
          <div className="mt-2 flex gap-2">
            {([[false, "Automatique"], [true, "Choisir"]] as const).map(([v, l]) => (
              <button
                key={l}
                type="button"
                aria-pressed={choose === v}
                onClick={() => {
                  setChoose(v)
                  if (!v && specs.sections.length) onChange({ ...specs, sections: [] })
                }}
                className={`h-10 flex-1 rounded-xl text-sm ${choose === v ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}
              >
                {l}
              </button>
            ))}
          </div>

          {!choose ? (
            <p className="mt-2 text-sm text-[#3d3a35]">
              {auto.length ? auto.map(label).join(" · ") : "Aucune rubrique n'accepte ce type."}{" "}
              <span className="text-[#7a756d]">(selon son type, réglé dans <Link href="/admin/rayons" className="underline">Rayons & rubriques</Link>)</span>
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {RAYONS.map((r) => {
                const mine = sections.filter((s) => s.rayon === r.id)
                if (!mine.length) return null
                return (
                  <div key={r.id}>
                    <p className="mb-1.5 text-xs text-[#7a756d]">{r.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {mine.map((s) => {
                        const on = specs.sections.includes(s.id)
                        return (
                          <button key={s.id} type="button" aria-pressed={on} onClick={() => toggleSection(s.id)} className={chip(on)}>
                            {on && <Check size={14} />}
                            {sectionName(s, "fr")}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
              {specs.sections.length === 0 && <p className="text-xs text-[#b3261e]">Rien de choisi : il reste en automatique.</p>}
              <p className="text-xs text-[#7a756d]">Enregistré avec le bouton Enregistrer du produit.</p>
            </div>
          )}

          {data.selections.length > 0 && (
            <>
              <p className="mb-2 mt-4 text-xs text-[#7a756d]">Sélections (enregistré dès que tu coches)</p>
              <div className="flex flex-wrap gap-2">
                {data.selections.map((s) => {
                  const on = s.products.includes(productId)
                  return (
                    <button key={s.id} type="button" onClick={() => toggle(s)} disabled={busy === s.id} aria-pressed={on} className={chip(on)}>
                      {on && <Check size={14} />}
                      {s.title}
                      {!s.visible && <span className="text-[11px] opacity-60">(masquée)</span>}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
