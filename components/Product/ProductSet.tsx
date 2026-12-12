"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Minus } from "lucide-react"
import { useLocale } from "next-intl"
import { useCart } from "@/context/CartContext"
import { packChoice, st, type SetSpecs } from "@/lib/specs"
import type { ProductType } from "@/types/product"

type Item = { id: number; name: string; slug: string | null; image: string | null; evocation: string | null; detail?: string | null }
const H2 = "mb-4 text-[11px] font-light uppercase tracking-[0.3em] opacity-60"

/* Contenu d'un set à contenu fixe : la liste de ce qu'il contient, avec un lien vers chaque produit. */
export function SetContents({ items }: { items: Item[] }) {
  const locale = useLocale()
  if (!items.length) return null
  return (
    <section aria-label={st("inSet", locale)}>
      <h2 className={H2}>{st("inSet", locale)}</h2>
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={it.id}>
            {(() => {
              const row = (
                <>
                  {it.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={it.image} alt="" loading="lazy" className="h-16 w-12 shrink-0 object-cover" /> : <span className="h-16 w-12 shrink-0 bg-foreground/10" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-light uppercase tracking-[0.12em]">{it.name}</span>
                    {it.evocation && <span className="mt-0.5 block truncate text-xs font-light italic opacity-60">{it.evocation}</span>}
                  </span>
                  {it.detail && <span className="font-info shrink-0 text-[11px] font-light opacity-60">{it.detail}</span>}
                </>
              )
              // un élément qui n'est pas vendu seul n'a pas de page : pas de lien
              return it.slug ? (
                <Link href={`/product/${it.slug}`} style={{ color: "inherit" }} className="flex items-center gap-4 transition hover:opacity-70">{row}</Link>
              ) : (
                <div className="flex items-center gap-4">{row}</div>
              )
            })()}
          </li>
        ))}
      </ul>
    </section>
  )
}

/* Set « N au choix » : le client touche les produits qu'il veut, puis ajoute le set au panier.
   Le prix est celui du set ; le serveur revérifie le choix au paiement. */
export default function SetPicker({ product, items, set, size, preorder }: { product: ProductType; items: Item[]; set: SetSpecs; size: { id: string; label: string } | null; preorder: boolean }) {
  const locale = useLocale()
  const { addToCartWithFeedback, setIsCartOpen } = useCart()
  // le même élément peut être pris plusieurs fois (trois fois le même parfum dans un travel set)
  const [chosen, setChosen] = useState<number[]>([])
  const [added, setAdded] = useState(false)
  const need = Math.max(1, set.count)
  const left = need - chosen.length
  const ready = left === 0 && !!size
  const countOf = (id: number) => chosen.filter((x) => x === id).length

  const addOne = (id: number) => setChosen((c) => (c.length < need ? [...c, id] : c))
  const removeOne = (id: number) =>
    setChosen((c) => {
      const i = c.lastIndexOf(id)
      return i < 0 ? c : [...c.slice(0, i), ...c.slice(i + 1)]
    })

  function add() {
    if (!ready || !size) return
    // « Saudade × 2, Brume » : le choix suit le set dans le panier
    const names = items.filter((it) => countOf(it.id) > 0).map((it) => (countOf(it.id) > 1 ? `${it.name} × ${countOf(it.id)}` : it.name))
    addToCartWithFeedback(product, packChoice(size.id, chosen), `${size.label} · ${names.join(", ")}`)
    setIsCartOpen(true)
    setAdded(true)
    setChosen([])
    window.setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{st("choose", locale)}</h2>
        <span className="font-info text-[11px] font-light tabular-nums opacity-70" aria-live="polite">{chosen.length} / {need} {st("chosen", locale)}</span>
      </div>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-5">
        {items.map((it) => {
          const n = countOf(it.id)
          const on = n > 0
          const blocked = left === 0
          return (
            <li key={it.id} className="relative">
              <button type="button" onClick={() => addOne(it.id)} aria-label={`${it.name}${n ? ` (${n})` : ""}`} disabled={blocked} style={{ color: "inherit" }} className={`block w-full cursor-pointer text-left transition active:scale-[0.97] ${blocked && !on ? "opacity-35" : ""}`}>
                <span className="relative block aspect-[3/4] w-full overflow-hidden bg-foreground/10" style={on ? { outline: "1.5px solid currentColor", outlineOffset: 3 } : undefined}>
                  {it.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={it.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  {on && <span className="font-info absolute right-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-background px-1.5 text-[11px] text-foreground">{n > 1 ? `× ${n}` : <Check size={13} strokeWidth={1.6} />}</span>}
                </span>
                <span className="mt-2 block text-[11px] font-light uppercase leading-tight tracking-[0.1em]">{it.name}</span>
                {it.detail && <span className="font-info mt-0.5 block text-[10px] font-light opacity-55">{it.detail}</span>}
              </button>
              {/* retirer un exemplaire */}
              {on && (
                <button type="button" onClick={() => removeOne(it.id)} aria-label={`Retirer un ${it.name}`} style={{ color: "inherit" }} className="absolute left-0 top-0 flex h-11 w-11 cursor-pointer items-start justify-start p-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-background text-foreground"><Minus size={13} strokeWidth={1.6} /></span>
                </button>
              )}
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        onClick={add}
        disabled={!ready || added}
        data-no-green
        className="mt-6 flex w-full cursor-pointer items-center justify-between bg-[#4eac6c] px-4 py-4 text-left text-sm font-medium text-black transition active:scale-[0.99] disabled:cursor-default disabled:opacity-45"
      >
        <span>
          {added ? st("added", locale) : !size ? st("soldOut", locale) : ready ? (preorder ? (locale.startsWith("fr") ? "Précommander le set" : "Pre-order the set") : st("addSet", locale)) : `${st("pickMore", locale)} ${left}`}
        </span>
        <span className="shrink-0">€{Number(product.price).toFixed(2).replace(".", ",")}</span>
      </button>
    </div>
  )
}
