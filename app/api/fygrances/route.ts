import { NextResponse } from "next/server"
import { cleanUniverses, setUniverses, sortByOrder } from "@/lib/universes"
import { cleanSpecs } from "@/lib/specs"
import { localize } from "@/lib/translate"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* ====================================================================
   PAGE FY'GRANCES (public)
   - la page « fygrances » (image du haut)
   - tous les produits des univers d'odeurs (parfums, thés, soins, maison, coffrets), automatiquement
   - les chapitres (Admin > Univers & sélections) : image, titre, texte
   ==================================================================== */

export async function GET() {
  const { data: page } = await supabaseAdmin
    .from("pages")
    .select("*")
    .eq("slug", "fygrances")
    .eq("visible", true)
    .maybeSingle()

  // Tous les produits des univers d'odeurs (parfums, thés, soins, maison, coffrets), automatiquement selon leur type :
  // plus besoin de les ranger à la main dans des rangées. Ordre : celui réglé dans Univers & sélections.
  const SCENT_TYPES = ["fragrance", "tea", "skincare", "incense", "home", "set"]
  const { data: rows, error } = await supabaseAdmin
    .from("products")
    .select(`
      id,
      is_hidden,
      name,
      slug,
      price,
      gender,
      createdAt,
      product_type,
      olfactive_family,
      evocation,
      availability,
      release_date,
      specs,
      product_images:product_images!product_images_productId_fkey (
        id,
        url,
        color
      ),
      product_sizes (
        stock,
        is_active
      )
    `)
    .in("product_type", SCENT_TYPES)
    .eq("is_hidden", false)
  if (error) console.error("fygrances:", error.message)

  const { data: setting } = await supabaseAdmin.from("site_settings").select("value").eq("key", "universes").maybeSingle()
  const order = Object.values(cleanUniverses(setting?.value)).flatMap((u) => u.order)
  const typeOf = new Map(((rows ?? []) as any[]).map((r) => [Number(r.id), r.product_type]))
  // pour un set, il faut aussi le type des produits qu'il contient (un coffret de parfums va dans Parfums)
  const missing = Array.from(new Set(((rows ?? []) as any[]).filter((r) => r.product_type === "set").flatMap((r) => cleanSpecs(r.specs).set.items))).filter((id) => !typeOf.has(id))
  if (missing.length) {
    const { data: extra } = await supabaseAdmin.from("products").select("id, product_type").in("id", missing)
    for (const r of (extra ?? []) as any[]) typeOf.set(Number(r.id), r.product_type)
  }
  const products: any[] = sortByOrder((rows ?? []) as any[], order).map(({ specs, ...p }: any) => ({
    ...p,
    universes: p.product_type === "set" ? setUniverses(cleanSpecs(specs).set, (id) => typeOf.get(id)) : [],
  }))

  const { data: chapters } = await supabaseAdmin
    .from("fygrances_chapters")
    .select("*")
    .order("display_order", { ascending: true })

  // chapitre Coffrets : son titre, son texte et son image viennent de Univers & sélections
  const coffrets = cleanUniverses(setting?.value).coffrets
  const allChapters = [...(chapters ?? []), { id: "coffrets", title: coffrets.title, body: coffrets.body, image_url: coffrets.image_url }]

  return NextResponse.json(
    await localize({ page: page ?? null, products, chapters: allChapters })
  )
}
