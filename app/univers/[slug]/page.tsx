import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { getLocale } from "next-intl/server"
import { GET as getUniverses } from "@/app/api/universes/route"
import { internalRequest, readRoute } from "@/lib/serverData"
import { SITE_NAME, pageMeta } from "@/lib/seo"
import CollectionClient from "@/app/collections/[slug]/CollectionClient"

// Lu à chaque visite : prix, stock et textes toujours à jour
export const dynamic = "force-dynamic"

/* ====================================================================
   UNIVERS (/univers/parfums, /univers/thes, …)
   Les produits y arrivent seuls, selon leur type. Même mise en page que les collections.
   ==================================================================== */

type Data = { page: { id: string; label: Record<string, string>; title: string; intro: string; hero_image: string | null }; products: any[] }

const load = cache(async (slug: string) => readRoute<Data>(() => getUniverses(internalRequest(`/api/universes?slug=${encodeURIComponent(slug)}`) as any)))

const nameOf = (page: Data["page"], locale: string) => page.title || page.label[locale] || page.label[locale.split("-")[0]] || page.label.en

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const data = await load(slug)
  if (!data?.page) return {}
  const name = nameOf(data.page, await getLocale())
  return pageMeta({ title: `${name} — ${SITE_NAME}`, description: (data.page.intro || `${name} — ${SITE_NAME}`).slice(0, 155), path: `/univers/${slug}`, image: data.page.hero_image })
}

export default async function UniversePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await load(slug)
  if (!data?.page) notFound()
  const name = nameOf(data.page, await getLocale())
  return <CollectionClient slug={`univers-${slug}`} trail={[{ label: name }]} initialPage={{ ...data.page, title: name }} initialProducts={data.products ?? []} />
}
