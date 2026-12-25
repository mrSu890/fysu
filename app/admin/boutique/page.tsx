"use client"

import { useEffect, useMemo, useState } from "react"
import { ExternalLink } from "lucide-react"
import { AdminButton, Badge, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { BOUTIQUE_OBJECTS, type BoutiqueKey, type BoutiqueLinks } from "@/lib/boutiqueKeys"

/* BOUTIQUE 3D : quel produit du site est posé à quel endroit de la boutique.
   « Automatique » = le site a trouvé le produit tout seul grâce à son nom et son type. */

type State = {
  links: BoutiqueLinks
  auto: Partial<Record<BoutiqueKey, number | null>>
  linked: Partial<Record<BoutiqueKey, { id: number; name: string; slug: string; price: number; mode: string; image: string | null }>>
  products: { id: number; name: string; type: string }[]
  requests: { key: BoutiqueKey; email: string; message: string; at: string }[]
  moved?: number
}

const MODES: Record<string, { label: string; tone: "green" | "orange" | "neutral" }> = {
  available: { label: "En vente", tone: "green" },
  preorder: { label: "Précommande", tone: "green" },
  notify: { label: "Me prévenir", tone: "orange" },
  coming_soon: { label: "À venir", tone: "orange" },
  quote: { label: "Sur devis", tone: "orange" },
  sold_out: { label: "Épuisé", tone: "neutral" },
}

export default function BoutiqueAdmin() {
  const [data, setData] = useState<State | null>(null)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState<BoutiqueKey | null>(null)

  useEffect(() => {
    api.get<State>("/api/admin/boutique").then(setData).catch((e) => setError(errorMessage(e)))
  }, [])

  const names = useMemo(() => new Map((data?.products ?? []).map((p) => [p.id, p.name])), [data])
  const places = Array.from(new Set(BOUTIQUE_OBJECTS.map((o) => o.place)))

  // chaque choix s'enregistre tout de suite
  const choose = async (key: BoutiqueKey, value: string) => {
    if (!data) return
    const links = { ...data.links }
    if (value === "auto") delete links[key]
    else links[key] = Number(value)
    setSaving(key)
    try {
      const next = await api.post<State>("/api/admin/boutique", { links })
      setData(next)
      notify.success(next.moved ? `Enregistré. ${next.moved} demande(s) ajoutée(s) à « Demandes ».` : "Enregistré")
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setSaving(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Boutique 3D"
        description="Chaque objet posé dans la boutique 3D ouvre la fiche d'un vrai produit : nom, prix, stock et notes viennent de cette fiche. Un objet sans produit propose « Me prévenir »."
        actions={
          <a href="/boutique" target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium ring-1 ring-[#e0dbd3]">
            <ExternalLink size={15} /> Ouvrir la boutique
          </a>
        }
      />
      {error && <p className="text-sm text-[#9b1c1c]">{error}</p>}
      {!data && !error && <Skeleton className="h-64 w-full" />}
      {data && (
        <div className="space-y-6">
          {places.map((place) => (
            <Panel key={place} title={place}>
              <ul className="divide-y divide-[#eee9e2]">
                {BOUTIQUE_OBJECTS.filter((o) => o.place === place).map((o) => {
                  const item = data.linked[o.key]
                  const manual = data.links[o.key]
                  const autoId = data.auto[o.key]
                  const waiting = data.requests.filter((r) => r.key === o.key)
                  const mode = item ? MODES[item.mode] : null
                  return (
                    <li key={o.key} className="grid gap-3 py-4 sm:grid-cols-[1fr_minmax(0,20rem)] sm:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#f2efe9]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {item?.image && <img src={item.image} alt="" className="h-full w-full object-cover" loading="lazy" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{o.label}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#7a756d]">
                            {item ? (
                              <>
                                <span className="truncate">{item.name}, {item.price} €</span>
                                {mode && <Badge tone={mode.tone}>{mode.label}</Badge>}
                              </>
                            ) : (
                              <Badge tone="orange">Aucun produit relié</Badge>
                            )}
                          </p>
                        </div>
                      </div>
                      <select
                        aria-label={`Produit pour ${o.label}`}
                        value={manual === undefined ? "auto" : String(manual)}
                        disabled={saving !== null}
                        onChange={(e) => choose(o.key, e.target.value)}
                        className="h-11 w-full min-w-0 rounded-xl border border-[#e0dbd3] bg-white px-3 text-base sm:text-sm"
                      >
                        <option value="auto">Automatique{autoId ? ` (${names.get(autoId) ?? "trouvé"})` : " (rien trouvé)"}</option>
                        <option value="0">Aucun produit</option>
                        {data.products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      {waiting.length > 0 && (
                        <details className="text-xs text-[#7a756d] sm:col-span-2">
                          <summary className="cursor-pointer">{waiting.length} personne(s) à prévenir</summary>
                          <ul className="mt-2 space-y-1 break-all">
                            {waiting.map((r) => (
                              <li key={r.email + r.at}>{r.email}{r.message ? ` : ${r.message}` : ""}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </li>
                  )
                })}
              </ul>
            </Panel>
          ))}
          <AdminButton href="/admin/catalog">Voir les produits</AdminButton>
        </div>
      )}
    </div>
  )
}
