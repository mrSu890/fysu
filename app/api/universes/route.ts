import { NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { localize } from "@/lib/translate"
import { cleanUniverses, sortByOrder, universeById, UNIVERSES } from "@/lib/universes"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Univers du site (public).
   GET            -> les univers visibles qui ont au moins un produit (pour le menu)
   GET ?slug=thes -> un univers et ses produits, dans l'ordre réglé dans l'admin */

async function settings() {
  const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", "universes").maybeSingle()
  return cleanUniverses(data?.value)
}

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug")
  const all = await settings()

  if (!slug) {
    const { data } = await supabaseAdmin.from("products").select("product_type").eq("is_hidden", false)
    const types = new Set((data ?? []).map((p: any) => p.product_type ?? "clothing"))
    const list = UNIVERSES.filter((u) => all[u.id].visible && u.types.some((t) => types.has(t))).map((u) => ({
      id: u.id,
      label: u.label,
      // titre écrit dans l'admin (traduit) ; vide = nom de l'univers dans la langue du site
      title: all[u.id].title,
      image: all[u.id].image_url,
    }))
    return NextResponse.json(await localize({ universes: list.map(({ label, ...rest }) => rest) }).then((t: any) => ({ universes: t.universes.map((x: any, i: number) => ({ ...x, label: list[i].label })) })))
  }

  const u = universeById(slug)
  if (!u || !all[u.id].visible) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const { data: products, error } = await supabaseAdmin
    .from("products")
    .select(`
      *,
      categories ( id, name, slug ),
      product_images (*),
      product_colors!product_colors_product_id_fkey (*),
      product_sizes ( stock, is_active )
    `)
    .in("product_type", u.types)
    .eq("is_hidden", false)
  if (error) {
    console.error("universes:", error.message)
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 })
  }

  const ordered = sortByOrder((products ?? []) as any[], all[u.id].order).map((p: any) => ({
    ...p,
    category: p?.categories?.name ?? null,
    main_image: p.product_images?.[0]?.url ?? null,
  }))
  const s = all[u.id]
  const translated: any = await localize({ page: { title: s.title, intro: s.body }, products: ordered })
  return NextResponse.json({
    page: { id: u.id, label: u.label, title: translated.page.title, intro: translated.page.intro, hero_image: s.image_url },
    products: translated.products,
  })
}
