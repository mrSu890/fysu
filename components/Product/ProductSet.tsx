"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { Check, Info, Minus, X } from "lucide-react"
import { useLocale } from "next-intl"
import { useBackLayer } from "@/lib/nav"
import { t as scentText, type NoteLevel } from "@/lib/scent"
import { getFamilyCopy, isFamilyId } from "@/lib/olfactive"
import { useCart } from "@/context/CartContext"
import { packChoice, st, type SetSpecs } from "@/lib/specs"
import type { ProductType } from "@/types/product"

type Note = { name: string; image: string }
type Item = {
  id: number
  name: string
  slug: string | null
  image: string | null
  evocation: string | null
  detail?: string | null
  description?: string | null
  product_type?: string | null
  olfactive_family?: string | null
  notes?: Record<NoteLevel, Note[]> | null
}
const H2 = "mb-4 text-[11px] font-light uppercase tracking-[0.3em] opacity-60"

const FULL: Record<string, string> = { fr: "Voir la fiche complète", en: "See the full page", nl: "Volledige pagina bekijken", ja: "詳細ページを見る", de: "Ganze Seite ansehen", es: "Ver la ficha completa", it: "Vedi la scheda completa", pt: "Ver a página completa" }
const pick = (m: Record<string, string>, locale: string) => m[locale] ?? m[locale.split("-")[0]] ?? m.en

/* Petite fiche d'un élément du set, ouverte sur place (on ne quitte pas la page du set) :
   photo du format mis dans le set, nom, format, famille, évocation, notes et description. */
function ItemSheet({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const locale = useLocale()
  const [mounted, setMounted] = useState(false)
  useBackLayer(!!item, onClose)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!item) return
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [item, onClose])
  if (!mounted) return null
  const family = item && isFamilyId(item.olfactive_family) ? getFamilyCopy(item.olfactive_family, locale).name : null
  const levels = (["top", "heart", "base"] as NoteLevel[]).filter((l) => (item?.notes?.[l]?.length ?? 0) > 0)
  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <button type="button" aria-label={scentText("close", locale)} onClick={onClose} className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[3px]" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={item.name}
            className="relative flex max-h-[88svh] w-full max-w-md flex-col bg-background text-foreground shadow-2xl sm:mx-4"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom), 20px)" }}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 90 || info.velocity.y > 600) onClose() }}
          >
            <div className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-foreground/20 sm:hidden" aria-hidden />
            <button type="button" aria-label={scentText("close", locale)} onClick={onClose} className="absolute right-3 top-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center opacity-70"><X size={18} strokeWidth={1.4} /></button>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-7 pt-6">
              <div className="flex gap-5">
                {item.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={item.image} alt="" className="aspect-[3/4] w-28 shrink-0 object-cover" /> : <span className="aspect-[3/4] w-28 shrink-0 bg-foreground/10" />}
                <div className="min-w-0 flex-1 pt-1">
                  <h3 className="break-words text-lg font-light uppercase tracking-[0.12em]">{item.name}</h3>
                  {(item.detail || family) && <p className="font-info mt-1.5 text-[11px] font-light opacity-60">{[item.detail, family].filter(Boolean).join(" · ")}</p>}
                  {item.evocation && <p className="mt-3 break-words text-sm font-light italic leading-relaxed opacity-80">{item.evocation}</p>}
                </div>
              </div>

              {levels.map((l) => (
                <section key={l} className="mt-7">
                  <h4 className="mb-3 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{scentText(l, locale)}</h4>
                  <ul className="flex flex-wrap gap-x-4 gap-y-3">
                    {item.notes![l].map((n, i) => (
                      <li key={i} className="w-[56px] text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={n.image} alt="" loading="lazy" className="aspect-square w-full rounded-full object-cover" />
                        <span className="mt-1.5 block text-[11px] font-light leading-tight">{n.name}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {item.description && <p className="font-info mt-7 whitespace-pre-line break-words text-[13px] font-light leading-[1.8] opacity-75">{item.description}</p>}

              {item.slug && (
                <Link href={`/product/${item.slug}`} style={{ color: "inherit" }} className="font-info mt-7 inline-block text-[11px] font-light underline underline-offset-4 opacity-55">
                  {pick(FULL, locale)}
                </Link>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* Contenu d'un set à contenu fixe : la liste de ce qu'il contient ; toucher un élément ouvre sa petite fiche sur place. */
export function SetContents({ items }: { items: Item[] }) {
  const locale = useLocale()
  const [open, setOpen] = useState<Item | null>(null)
  if (!items.length) return null
  return (
    <section aria-label={st("inSet", locale)}>
      <h2 className={H2}>{st("inSet", locale)}</h2>
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={it.id} className="min-w-0">
            <button type="button" onClick={() => setOpen(it)} style={{ color: "inherit" }} className="flex w-full min-w-0 cursor-pointer items-center gap-4 text-left transition active:scale-[0.99] active:opacity-70">
              {it.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={it.image} alt="" loading="lazy" className="h-16 w-12 shrink-0 object-cover" /> : <span className="h-16 w-12 shrink-0 bg-foreground/10" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-light uppercase tracking-[0.12em]">{it.name}</span>
                {it.evocation && <span className="mt-0.5 block truncate text-xs font-light italic opacity-60">{it.evocation}</span>}
              </span>
              {it.detail && <span className="font-info shrink-0 text-[11px] font-light opacity-60">{it.detail}</span>}
            </button>
          </li>
        ))}
      </ul>
      <ItemSheet item={open} onClose={() => setOpen(null)} />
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
  const [info, setInfo] = useState<Item | null>(null)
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
              {/* en savoir plus sans quitter le set */}
              <span className="pointer-events-none absolute inset-x-0 top-0 block aspect-[3/4]">
                <button type="button" onClick={() => setInfo(it)} aria-label={`${it.name} : infos`} style={{ color: "inherit" }} className="pointer-events-auto absolute bottom-0 right-0 flex h-11 w-11 cursor-pointer items-end justify-end p-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-background/85 text-foreground"><Info size={13} strokeWidth={1.5} /></span>
                </button>
              </span>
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
      <ItemSheet item={info} onClose={() => setInfo(null)} />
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
