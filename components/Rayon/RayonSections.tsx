"use client"

import { useRef } from "react"
import { useLocale } from "next-intl"
import Product from "@/components/Product"
import SectionTitle from "@/components/SectionTitle"
import { sectionTexts } from "@/lib/rayonsCopy"

/* ====================================================================
   RUBRIQUES D'UN RAYON : la même mise en page pour FY'grances, Clothing et Kiban Collector.
   Chaque rubrique = numéro, titre, texte, image (facultative) puis une rangée de produits qui défile.
   ==================================================================== */

export type RayonSection = { id: string; title: string; body: string; image_url: string | null; products: number[] }

export function Row({ products }: { products: any[] }) {
  const rowRef = useRef<HTMLDivElement | null>(null)
  return (
    <div
      ref={rowRef}
      className="no-scrollbar flex touch-pan-x snap-x snap-mandatory gap-6 overflow-x-auto overflow-y-hidden scroll-smooth overscroll-x-contain pb-2"
    >
      {products.map((product) => (
        <div key={product.id} className="w-[220px] flex-shrink-0 snap-start sm:w-[260px] md:w-[300px]">
          <Product showArrows product={product} scrollRef={rowRef} />
        </div>
      ))}
    </div>
  )
}

export function ChapterBlock({
  id,
  index,
  title,
  body,
  image,
  children,
}: {
  id?: string
  index: number
  title: string
  body: string
  image: string | null
  children: React.ReactNode
}) {
  const flip = index % 2 === 1
  return (
    <section id={id} className="scroll-mt-24 py-14 sm:py-24">
      <div className={`mx-auto grid w-11/12 max-w-6xl grid-cols-1 gap-8 md:items-center md:gap-14 ${image ? "md:grid-cols-2" : ""}`}>
        {image && (
          <div className={`relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-neutral-200/60 ${flip ? "md:order-2" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={title} className="absolute inset-0 h-full w-full object-cover" />
          </div>
        )}
        <div className={`min-w-0 ${flip ? "md:order-1" : ""}`}>
          <p className="text-[11px] uppercase tracking-[0.3em] opacity-60">{String(index + 1).padStart(2, "0")}</p>
          <div className="mt-3">
            <SectionTitle className="break-words text-3xl font-light tracking-tight sm:text-5xl">{title}</SectionTitle>
          </div>
          {body && <p className="mt-6 max-w-md whitespace-pre-line break-words text-sm leading-relaxed opacity-80 sm:text-base">{body}</p>}
        </div>
      </div>
      <div className="mx-auto mt-12 w-11/12 max-w-6xl">{children}</div>
    </section>
  )
}

/**
 * Toutes les rubriques d'un rayon.
 * keep : filtre (genre…) appliqué aux produits ; special : contenu sur mesure pour une rubrique (familles de parfums).
 */
export default function RayonSections({
  sections,
  products,
  keep = () => true,
  sort,
  special,
}: {
  sections: RayonSection[]
  products: any[]
  keep?: (p: any) => boolean
  sort?: (list: any[]) => any[]
  special?: (section: RayonSection, list: any[]) => React.ReactNode | null
}) {
  const locale = useLocale()
  const byId = new Map(products.map((p) => [Number(p.id), p]))
  let index = 0
  const blocks = sections.map((s) => {
    let list = s.products.map((id) => byId.get(id)).filter((p) => p && keep(p))
    if (sort) list = sort(list)
    if (list.length === 0) return null
    const t = sectionTexts(s, locale)
    const i = index++
    return (
      <ChapterBlock key={s.id} id={`r-${s.id}`} index={i} title={t.title} body={t.body} image={s.image_url}>
        {special?.(s, list) ?? <Row products={list} />}
      </ChapterBlock>
    )
  })
  return (
    <>
      {blocks}
      {index === 0 && <p className="mx-auto w-11/12 max-w-2xl py-20 text-center text-sm opacity-60">—</p>}
    </>
  )
}
