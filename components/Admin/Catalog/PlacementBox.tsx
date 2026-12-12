"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { universeOf } from "@/lib/universes"

type Selection = { id: string | number; title: string; visible: boolean; products: number[] }

/* « Où il apparaît » : l'univers du produit (automatique, selon son type) et les sélections où il est coché.
   Cocher ou décocher une sélection s'enregistre tout de suite. */
export default function PlacementBox({ productId, type }: { productId: number; type: string }) {
  const [selections, setSelections] = useState<Selection[] | null>(null)
  const [busy, setBusy] = useState<string | number | null>(null)
  const universe = universeOf(type)

  useEffect(() => {
    api.get<{ selections: Selection[] }>("/api/admin/universes").then((d) => setSelections(d.selections)).catch(() => setSelections([]))
  }, [])

  async function toggle(s: Selection) {
    const on = !s.products.includes(productId)
    setBusy(s.id)
    // l'écran change tout de suite ; en cas de refus du serveur, on revient en arrière
    setSelections((list) => (list ?? []).map((x) => (x.id === s.id ? { ...x, products: on ? [...x.products, productId] : x.products.filter((id) => id !== productId) } : x)))
    try {
      await api.post("/api/admin/universes", { op: "selection", collectionId: s.id, productId, on })
    } catch (e) {
      setSelections((list) => (list ?? []).map((x) => (x.id === s.id ? s : x)))
      notify.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="rounded-2xl border border-[#e9e5df] bg-[#faf8f4] p-3 sm:col-span-2">
      <p className="text-sm font-medium">Où il apparaît</p>
      <p className="mt-1 text-sm text-[#3d3a35]">
        {universe ? <>Univers <Link href="/admin/universes" className="font-medium underline">{universe.label.fr}</Link>, automatiquement selon son type.</> : "Hors univers (objet Kiban ou « autre ») : il reste sur ses pages actuelles."}
      </p>
      {selections && selections.length > 0 && (
        <>
          <p className="mb-2 mt-3 text-xs text-[#7a756d]">Sélections (enregistré dès que tu coches)</p>
          <div className="flex flex-wrap gap-2">
            {selections.map((s) => {
              const on = s.products.includes(productId)
              return (
                <button key={s.id} type="button" onClick={() => toggle(s)} disabled={busy === s.id} aria-pressed={on} className={`flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm disabled:opacity-60 ${on ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>
                  {on && <Check size={14} />}
                  {s.title}
                  {!s.visible && <span className="text-[11px] opacity-60">(masquée)</span>}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
