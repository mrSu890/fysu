import { NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { localize } from "@/lib/translate"
import { cleanUniverses, setUniverses, withChapters, sortByOrder, universeById, UNIVERSES } from "@/lib/universes"
import { cleanSpecs } from "@/lib/specs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Univers du site (public).
   GET            -> les univers visibles qui ont au moins un produit (pour le menu)
   GET ?slug=thes -> un univers et ses produits, dans l'ordre réglé dans l'admin */

/** Pour chaque set visible : les univers où il apparaît (un set de parfums est aussi dans Parfums). */
async function setsByUniverse(): Promise<Map<number, string[]>> {
  const out = new Map<number, string[]>()
  const { data: sets, error } = await supabaseAdmin.from("products").select("id, specs").eq("product_type", "set").eq("is_hidden", false)
  if (error || !sets?.length) return out
  const specs = sets.map((x: any) => ({ id: Number(x.id), set: cleanSpecs(x.specs).set }))
  const ids = Array.from(new Set(specs.flatMap((x) => x.set.items)))
  const types = new Map<number, string>()
  if (ids.length) {
    const { data } = await supabaseAdmin.from("products").select("id, product_type").in("id", ids)
    for (const r of (data ?? []) as any[]) types.set(Number(r.id), r.product_type ?? "clothing")
  }
  for (const x of specs) out.set(x.id, setUniverses(x.set, (id) => types.get(id)))
  return out
}

async function settings() {
  const [{ data }, { data: chapters }] = await Promise.all([
    supabaseAdmin.from("site_settings").select("value").eq("key", "universes").maybeSingle(),
    supabaseAdmin.from("fygrances_chapters").select("id, title, body, image_url"),
  ])
  // parfums, thés, soins, maison : mêmes titre, texte et image que leur chapitre sur FY'grances
  return withChapters(cleanUniverses(data?.value), chapters as any[])
}

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug")
  const all = await settings()

  if (!slug) {
    const { data } = await supabaseAdmin.from("products").select("product_type").eq("is_hidden", false)
    const types = new Set((data ?? []).map((p: any) => p.product_type ?? "clothing"))
    const sets = await setsByUniverse()
    const fromSets = new Set(Array.from(sets.values()).flat())
    const list = UNIVERSES.filter((u) => all[u.id].visible && (u.types.some((t) => types.has(t)) || fromSets.has(u.id))).map((u) => ({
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

  // les sets qui appartiennent aussi à cet univers (ex. un coffret de parfums dans Parfums)
  const sets = await setsByUniverse()
  const setIds = Array.from(sets.entries()).filter(([, us]) => us.includes(u.id)).map(([id]) => id)
  const { data: products, error } = await supabaseAdmin
    .from("products")
    .select(`
      *,
      categories ( id, name, slug ),
      product_images (*),
      product_colors!product_colors_product_id_fkey (*),
      product_sizes ( stock, is_active )
    `)
    .or([`product_type.in.(${u.types.filter((t) => t !== "set").join(",") || "none"})`, setIds.length ? `id.in.(${setIds.join(",")})` : ""].filter(Boolean).join(","))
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
