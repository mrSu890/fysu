import { NextRequest, NextResponse } from "next/server"
import { localize } from "@/lib/translate"
import { rayonById } from "@/lib/rayons"
import { rayonMenu, rayonPage, sectionPage } from "@/lib/rayonsServer"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* ====================================================================
   RAYONS & RUBRIQUES (public)
   GET                    -> pour le menu : les rubriques visibles et non vides de chaque rayon
   GET ?rayon=clothing    -> la page « Tout voir » d'un rayon : en-tête, rubriques et leurs produits
   GET ?section=pyjamas   -> une rubrique seule (/univers/pyjamas) et ses produits
   Le titre d'une rubrique laissé vide est complété sur le site (nom par défaut dans la langue du visiteur).
   ==================================================================== */

export async function GET(req: NextRequest) {
  const rayon = req.nextUrl.searchParams.get("rayon")
  const section = req.nextUrl.searchParams.get("section")

  if (rayon) {
    const r = rayonById(rayon)
    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json(await localize(await rayonPage(r.id)))
  }

  if (section) {
    const data = await sectionPage(section)
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 })
    const t: any = await localize({ page: { title: data.section.title, intro: data.section.body }, products: data.products })
    return NextResponse.json({
      page: { id: data.section.id, rayon: data.section.rayon, title: t.page.title, intro: t.page.intro, hero_image: data.section.image_url },
      products: t.products,
    })
  }

  return NextResponse.json(await localize({ menu: await rayonMenu() }))
}
