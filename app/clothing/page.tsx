import type { Metadata } from "next"
import { cache } from "react"
import { GET as getRayons } from "@/app/api/rayons/route"
import { internalRequest, readRoute } from "@/lib/serverData"
import { PAGES, SITE, pageMeta } from "@/lib/seo"
import JsonLd, { itemListJsonLd } from "@/components/JsonLd"
import RayonPageClient from "@/components/Rayon/RayonPageClient"
import type { RayonPage } from "@/lib/rayonsServer"

// Lu à chaque visite : prix, stock et textes toujours à jour
export const dynamic = "force-dynamic"

/* CLOTHING « Tout voir » : toutes les rubriques du rayon Clothing (réglées dans Admin > Rayons & rubriques) */

const load = cache(async () => readRoute<RayonPage>(() => getRayons(internalRequest("/api/rayons?rayon=clothing"))))

export async function generateMetadata(): Promise<Metadata> {
  const data = await load()
  return pageMeta({ ...PAGES.clothing, image: data?.head?.image_url ?? null })
}

export default async function ClothingPage() {
  const data = await load()
  return (
    <>
      <JsonLd data={itemListJsonLd("Clothing", `${SITE}/clothing`, data?.products ?? [])} />
      <RayonPageClient name="Clothing" data={data} />
    </>
  )
}
