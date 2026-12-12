"use client"

import { useState } from "react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import PageBar from "@/components/PageBar"
import SectionTitle from "@/components/SectionTitle"
import RayonSections, { type RayonSection } from "@/components/Rayon/RayonSections"

/* ====================================================================
   PAGE « TOUT VOIR » D'UN RAYON (Clothing…) : même interface que FY'grances.
   Image du haut (Admin > Rayons & rubriques) · filtres · une rubrique après l'autre.
   ==================================================================== */

type Data = { head: { title: string; body: string; image_url: string | null } | null; sections: RayonSection[]; products: any[] } | null

export default function RayonPageClient({ name, data }: { name: string; data: Data }) {
  const [filters, setFilters] = useState({ gender: "all", sort: "default" })
  const title = data?.head?.title?.trim() || name
  const image = data?.head?.image_url ?? null

  const keep = (p: any) => filters.gender === "all" || p.gender === filters.gender || p.gender === "unisex"
  const sort = (list: any[]) => {
    const out = list.slice()
    if (filters.sort === "price-asc") out.sort((a, b) => a.price - b.price)
    if (filters.sort === "price-desc") out.sort((a, b) => b.price - a.price)
    if (filters.sort === "newest") out.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return out
  }

  return (
    <>
      <Navbar />

      {image && (
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[8/5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={title} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute inset-0 flex items-end">
            <div className="p-4 sm:p-10">
              <SectionTitle as="h1" line={false} className="text-5xl font-bold leading-none tracking-tight text-white sm:text-7xl">
                {title}
              </SectionTitle>
            </div>
          </div>
        </div>
      )}

      <div className={image ? "" : "pt-24"}>
        <PageBar trail={[{ label: title }]} filters={filters} setFilters={setFilters} />
      </div>

      {!image && (
        <div className="mx-auto w-11/12 max-w-6xl pt-10">
          <SectionTitle as="h1" line={false} className="text-5xl font-bold leading-none tracking-tight sm:text-7xl">
            {title}
          </SectionTitle>
        </div>
      )}

      {data?.head?.body && (
        <p className="mx-auto w-11/12 max-w-2xl whitespace-pre-line break-words pt-10 text-base leading-relaxed opacity-85 sm:text-lg">{data.head.body}</p>
      )}

      <RayonSections sections={data?.sections ?? []} products={data?.products ?? []} keep={keep} sort={sort} />

      <div className="pb-32" />
      <Footer />
    </>
  )
}
