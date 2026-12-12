import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { getLocale } from "next-intl/server"
import { GET as getRayons } from "@/app/api/rayons/route"
import { internalRequest, readRoute } from "@/lib/serverData"
import { SITE_NAME, pageMeta } from "@/lib/seo"
import { rayonById, type RayonId } from "@/lib/rayons"
import { sectionTexts } from "@/lib/rayonsCopy"
import CollectionClient from "@/app/collections/[slug]/CollectionClient"

// Lu à chaque visite : prix, stock et textes toujours à jour
export const dynamic = "force-dynamic"

/* ====================================================================
   UNE RUBRIQUE (/univers/parfums, /univers/pyjamas, …)
   Les rubriques se créent dans Admin > Rayons & rubriques. Même mise en page que les collections.
   ==================================================================== */

type Data = { page: { id: string; rayon: RayonId; title: string; intro: string; hero_image: string | null }; products: any[] }

const load = cache(async (slug: string) => readRoute<Data>(() => getRayons(internalRequest(`/api/rayons?section=${encodeURIComponent(slug)}`))))

async function texts(page: Data["page"]) {
  return sectionTexts({ id: page.id, title: page.title, body: page.intro }, await getLocale())
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const data = await load(slug)
  if (!data?.page) return {}
  const t = await texts(data.page)
  return pageMeta({ title: `${t.title} — ${SITE_NAME}`, description: (t.body || `${t.title} — ${SITE_NAME}`).slice(0, 155), path: `/univers/${slug}`, image: data.page.hero_image })
}

export default async function SectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await load(slug)
  if (!data?.page) notFound()
  const t = await texts(data.page)
  const rayon = rayonById(data.page.rayon)
  return (
    <CollectionClient
      slug={`univers-${slug}`}
      trail={[...(rayon ? [{ label: rayon.label, href: rayon.path }] : []), { label: t.title }]}
      initialPage={{ ...data.page, title: t.title, intro: t.body }}
      initialProducts={data.products ?? []}
    />
  )
}
