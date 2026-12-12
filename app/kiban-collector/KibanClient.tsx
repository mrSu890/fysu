"use client"

import { useLayoutEffect, useState } from "react"
import { applyMood, currentMood } from "@/lib/mood"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import RayonSections, { Row, type RayonSection } from "@/components/Rayon/RayonSections"
import ProductFilters from "@/components/ProductFilters"
import KibanLogo from "@/components/KibanLogo"
import LampSwitch from "@/components/LampSwitch"
import { useSiteCopy } from "@/lib/siteCopy"

/* ====== À MODIFIER FACILEMENT ====== */

// Image d'accueil de la page (petit portrait). Fichier : public/images/kiban-collector-portrait.jpg
const HERO_IMAGE = "/images/kiban-collector-portrait.jpg"

const TITLE = "KIBAN COLLECTOR"

/* =================================== */

type KibanData = { head: { title: string; body: string; image_url: string | null } | null; sections: RayonSection[]; products: any[] } | null

// Le serveur envoie déjà les rubriques et les produits (ils sont dans le HTML) ; ce composant gère filtres et animations.
// Les rubriques (Kibans, objets, lampes…) se règlent dans Admin > Rayons & rubriques, comme FY'grances et Clothing.
export default function KibanCollectorClient({ initialData }: { initialData: KibanData }) {
  const copy = useSiteCopy()
  const products = initialData?.products ?? []
  const [filters, setFilters] = useState({
    gender: "all",
    sort: "default",
  })

  // Cette page existe uniquement en mode nuit (l'ambiance « nuit » du site, comme les autres ambiances)
  useLayoutEffect(() => {
    applyMood("night")
    return () => {
      // en partant, on remet l'ambiance du visiteur (heure réelle ou choix du soleil)
      window.setTimeout(() => applyMood(currentMood()), 0)
    }
  }, [])

  const keep = (p: any) => filters.gender === "all" || p.gender === filters.gender
  const sort = (list: any[]) => {
    const out = list.slice()
    if (filters.sort === "price-asc") out.sort((a, b) => a.price - b.price)
    if (filters.sort === "price-desc") out.sort((a, b) => b.price - a.price)
    if (filters.sort === "newest") out.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return out
  }

  // rubrique qui contient des lampes (Objets de design) : un interrupteur pour toutes les allumer / éteindre
  const lamps = (_s: RayonSection, list: any[]) =>
    list.some((p) => p.product_type === "lamp") ? (
      <div>
        <div className="mb-6 flex justify-end">
          <LampSwitch />
        </div>
        <Row products={list} />
      </div>
    ) : null

  const heroImage = initialData?.head?.image_url || HERO_IMAGE

  return (
    <>
      <Navbar />

      {/* ================= IMAGE ARRONDIE + LOGO + TEXTE ================= */}
      <section className="w-11/12 max-w-6xl mx-auto pt-36 sm:pt-44">
        {/* petite image en portrait, entourée de beaucoup d'espace vide */}
        <div className="mx-auto w-[52%] max-w-[240px] sm:max-w-[300px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroImage}
            alt={TITLE}
            width={1000}
            height={1415}
            className="block h-auto w-full"
          />
        </div>

        <div className="mx-auto mt-20 sm:mt-28 max-w-3xl text-center">
          <h1 className="sr-only">{TITLE}</h1>

          {/* Le logo remplace le titre écrit */}
          <div className="flex justify-center">
            <KibanLogo tone="white" className="h-16 sm:h-24 w-auto" />
          </div>

          <p className="mt-8 text-sm sm:text-base leading-relaxed text-foreground/80">
            {initialData?.head?.body || copy.kibanText}
          </p>
        </div>
      </section>

      {/* ================= RUBRIQUES (Admin > Rayons & rubriques) ================= */}
      {products.length > 0 && (
        <div className="px-6 pt-16">
          <ProductFilters filters={filters} setFilters={setFilters} />
        </div>
      )}
      <RayonSections sections={initialData?.sections ?? []} products={products} keep={keep} sort={sort} special={lamps} />

      <div className="pb-44" />
      <Footer />
    </>
  )
}
