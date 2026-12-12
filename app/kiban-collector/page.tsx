import type { Metadata } from "next"
import { cache } from "react"
import { GET as getRayons } from "@/app/api/rayons/route"
import type { RayonPage } from "@/lib/rayonsServer"
import { internalRequest, readRoute } from "@/lib/serverData"
import { PAGES, SITE, pageMeta } from "@/lib/seo"
import JsonLd, { itemListJsonLd } from "@/components/JsonLd"
import KibanClient from "./KibanClient"

// Lu à chaque visite : prix, stock et textes toujours à jour (jamais figés au moment du build)
export const dynamic = "force-dynamic"

/* Kiban Collector : produits lus côté serveur (dans le HTML pour Google) */

// Rubriques du rayon Kiban (Admin > Rayons & rubriques) et leurs produits
const loadData = cache(async () => readRoute<RayonPage>(() => getRayons(internalRequest("/api/rayons?rayon=kiban"))))

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta({ ...PAGES.kibanCollector, image: `${SITE}/images/kiban-collector-portrait.jpg` })
}

export default async function KibanCollectorPage() {
  const data = await loadData()
  const products = data?.products ?? []
  return (
    <>
      {/* l'ambiance de la page est posée dès l'arrivée (mêmes classes que le composant client) : pas de flash */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("dark","night")` }} />
      <JsonLd data={itemListJsonLd("Kiban Collector", `${SITE}/kiban-collector`, products)} />
      <KibanClient initialData={data} />
    </>
  )
}
