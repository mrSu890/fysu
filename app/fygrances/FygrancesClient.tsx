"use client"

import { useEffect, useState } from "react"
import { useLocale } from "next-intl"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import RayonSections, { Row, type RayonSection } from "@/components/Rayon/RayonSections"
import PageBar from "@/components/PageBar"
import { getFygrancesCopy } from "@/lib/fygrancesCopy"
import { FAMILY_ORDER, getFamilyCopy, isFamilyId, type FamilyId } from "@/lib/olfactive"
import SectionTitle from "@/components/SectionTitle"

/* ====================================================================
   PAGE FY'GRANCES
   Image du haut · manifeste · un chapitre par catégorie (parfums, soins, maison)
   Les parfums sont classés par famille olfactive, des plus fraîches aux plus profondes.
   ==================================================================== */

const LINE = "color-mix(in srgb, currentColor 22%, transparent)"

type FygrancesData = { page: any; head: { title: string; body: string; image_url: string | null } | null; sections: RayonSection[]; products: any[] }

// Le serveur envoie déjà la page, les parfums et les chapitres (ils sont dans le HTML) ;
// ce composant ne gère que les filtres, les familles et les animations.
export default function FygrancesClient({ initialData }: { initialData: FygrancesData | null }) {
  const locale = useLocale()
  const copy = getFygrancesCopy(locale)

  const data = initialData
  const [filters, setFilters] = useState({ gender: "all", sort: "default" })
  const [activeFamily, setActiveFamily] = useState<FamilyId | null>(null)
  const [vision, setVision] = useState(false) // le texte « vision olfactive » est facultatif : fermé par défaut

  useEffect(() => {
    // arrivée depuis une fiche parfum : /fygrances?family=boise
    try {
      const f = new URLSearchParams(window.location.search).get("family")
      if (isFamilyId(f)) setActiveFamily(f)
    } catch {}
  }, [])

  const keep = (p: any) => filters.gender === "all" || p.gender === filters.gender
  const sort = (list: any[]) => {
    const out = list.slice()
    if (filters.sort === "price-asc") out.sort((a, b) => a.price - b.price)
    if (filters.sort === "price-desc") out.sort((a, b) => b.price - a.price)
    if (filters.sort === "newest") out.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return out
  }

  // une rubrique de parfums : choix par famille olfactive, des plus fraîches aux plus profondes
  const families = (_s: RayonSection, list: any[]) => {
    if (!list.length || !list.every((p) => p.product_type === "fragrance")) return null
    const familiesPresent = FAMILY_ORDER.filter((f) => list.some((p) => p.olfactive_family === f))
    if (familiesPresent.length === 0) return null
    const withoutFamily = list.filter((p) => !isFamilyId(p.olfactive_family))
    return (
      <div>
        <div className="mb-12">
          <p className="mb-4 text-[11px] uppercase tracking-[0.3em] opacity-60">{copy.familiesTitle}</p>
          <div className="flex flex-wrap gap-2">
            {[null, ...familiesPresent].map((f) => {
              const active = activeFamily === f
              return (
                <button
                  key={f ?? "all"}
                  type="button"
                  onClick={() => setActiveFamily(f)}
                  className="cursor-pointer touch-manipulation rounded-full px-4 py-2 text-xs transition active:scale-95"
                  style={
                    active
                      ? { background: "var(--foreground)", color: "var(--background)", border: "1px solid transparent" }
                      : { background: "transparent", color: "inherit", border: `1px solid ${LINE}` }
                  }
                >
                  {f ? getFamilyCopy(f, locale).name : copy.allFamilies}
                </button>
              )
            })}
          </div>
        </div>
        {!activeFamily ? (
          <Row products={[...familiesPresent.flatMap((f) => list.filter((p) => p.olfactive_family === f)), ...withoutFamily]} />
        ) : (
          <div>
            <h3 className="text-xl font-light tracking-tight sm:text-2xl">{getFamilyCopy(activeFamily, locale).name}</h3>
            <p className="mb-6 mt-1 max-w-lg text-xs opacity-65 sm:text-sm">{getFamilyCopy(activeFamily, locale).line}</p>
            <Row products={list.filter((p) => p.olfactive_family === activeFamily)} />
          </div>
        )}
      </div>
    )
  }

  const page = data?.page
  const heroImage: string | null = data?.head?.image_url || page?.hero_image || null

  return (
    <>
      <Navbar />

      {/* ================= IMAGE DU HAUT ================= */}
      {heroImage && (
        <div className="relative h-[100svh] w-full overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroImage} alt="FY'grances" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/20" />
          <div className="absolute inset-0 flex items-end">
            <div className="px-6 pb-[calc(98px+env(safe-area-inset-bottom))] sm:px-12 lg:px-[6vw]">
              <SectionTitle as="h1" line={false} className="text-[clamp(56px,12.6vw,200px)] font-semibold leading-[0.86] tracking-[-0.06em] text-white">
                {"FY'grances"}
              </SectionTitle>
            </div>
          </div>
        </div>
      )}

      <div className={heroImage ? "" : "pt-24"}>
        <PageBar trail={[{ label: "FY'grances" }]} filters={filters} setFilters={setFilters} />
      </div>

      {/* ================= MANIFESTE (facultatif : on le déplie si on veut le lire) ================= */}
      <section className="mx-auto w-11/12 max-w-2xl pt-8 sm:pt-12">
        <button
          type="button"
          onClick={() => setVision((v) => !v)}
          aria-expanded={vision}
          className="flex w-full cursor-pointer touch-manipulation items-center justify-between gap-4 py-4 text-left text-[11px] uppercase tracking-[0.3em]"
          style={{ borderBottom: `1px solid ${LINE}` }}
        >
          <span className="opacity-70">{copy.eyebrow}</span>
          <span aria-hidden="true" className="relative block h-3 w-3 shrink-0 opacity-70">
            <span className="absolute left-0 top-1/2 block h-px w-full -translate-y-1/2 bg-current" />
            <span
              className="absolute left-1/2 top-0 block h-full w-px -translate-x-1/2 bg-current transition-transform duration-500"
              style={{ transform: `translateX(-50%) scaleY(${vision ? 0 : 1})` }}
            />
          </span>
        </button>
        <div
          className="grid transition-[grid-template-rows,opacity] duration-700 ease-in-out"
          style={{ gridTemplateRows: vision ? "1fr" : "0fr", opacity: vision ? 1 : 0 }}
        >
          <div className="min-h-0 overflow-hidden" aria-hidden={!vision}>
            <div className="space-y-6 pb-6 pt-10 text-base leading-relaxed opacity-90 sm:text-lg">
              {copy.manifesto.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <p className="pb-10 pt-8 text-3xl font-light leading-tight tracking-tight sm:text-5xl">
              {copy.closing.map((word, i) => (
                <span key={i} className="block">
                  {word}
                </span>
              ))}
            </p>
          </div>
        </div>
      </section>

      {/* ================= RUBRIQUES (Admin > Rayons & rubriques) ================= */}
      <RayonSections sections={data?.sections ?? []} products={data?.products ?? []} keep={keep} sort={sort} special={families} />

      <div className="pb-32" />
      <Footer />
    </>
  )
}
