import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { CHAPTER_IDS, cleanUniverses, setUniverses, universeOf, UNIVERSES, withChapters } from "@/lib/universes"
import { cleanSpecs } from "@/lib/specs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Univers et sélections (admin).
   GET  -> réglages des univers + tous les produits (avec leur univers) + les sélections
   POST { op: "save", universes }                       -> enregistre titres, textes, images, visibilité, ordre
        { op: "selection", collectionId, productId, on } -> coche ou décoche un produit dans une sélection */

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status })

export async function GET() {
  const [{ data: row }, { data: products, error }, { data: selections }, { data: chapters }] = await Promise.all([
    supabaseAdmin.from("site_settings").select("value").eq("key", "universes").maybeSingle(),
    supabaseAdmin.from("products").select("id, name, slug, product_type, is_hidden, createdAt, specs, product_images:product_images!product_images_productId_fkey(url)").order("createdAt", { ascending: false }),
    supabaseAdmin.from("collectionPages").select("id, title, slug, visible, products").order("created_at", { ascending: false }),
    supabaseAdmin.from("fygrances_chapters").select("id, title, body, image_url"),
  ])
  if (error) return fail(error.message, 500)
  const typeOf = new Map(((products ?? []) as any[]).map((p) => [Number(p.id), p.product_type ?? "clothing"]))
  return NextResponse.json({
    universes: withChapters(cleanUniverses(row?.value), chapters as any[]),
    defs: UNIVERSES.map((u) => ({ id: u.id, label: u.label.fr, types: u.types })),
    products: (products ?? []).map((p: any) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      product_type: p.product_type ?? "clothing",
      is_hidden: !!p.is_hidden,
      createdAt: p.createdAt,
      thumbnail_url: p.product_images?.[0]?.url ?? null,
      universe: universeOf(p.product_type)?.id ?? null,
      // un set apparaît aussi dans l'univers de ses produits
      universes: p.product_type === "set" ? setUniverses(cleanSpecs(p.specs).set, (id) => typeOf.get(id)) : [universeOf(p.product_type)?.id].filter(Boolean),
    })),
    selections: (selections ?? []).map((c: any) => ({ id: c.id, title: c.title, slug: c.slug, visible: c.visible !== false, products: Array.isArray(c.products) ? c.products.map(Number) : [] })),
  })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))

  if (body.op === "save") {
    const value = cleanUniverses(body.universes)
    const { error } = await supabaseAdmin.from("site_settings").upsert({ key: "universes", value })
    if (error) return fail("Enregistrement impossible. La table « site_settings » existe-t-elle dans Supabase ? " + error.message, 500)
    // parfums, thés, soins, maison : le titre, le texte et l'image vont aussi dans leur chapitre FY'grances (une seule source)
    const { data: existing } = await supabaseAdmin.from("fygrances_chapters").select("id, display_order")
    const order = new Map(((existing ?? []) as any[]).map((r) => [r.id, r.display_order]))
    for (const [i, id] of CHAPTER_IDS.entries()) {
      const u = value[id]
      const { error: e } = await supabaseAdmin.from("fygrances_chapters").upsert({ id, title: u.title, body: u.body, image_url: u.image_url, display_order: order.get(id) ?? i + 1 })
      if (e) console.error("universes → fygrances_chapters:", e.message)
    }
    return NextResponse.json({ universes: value })
  }

  if (body.op === "selection") {
    const productId = Number(body.productId)
    if (!body.collectionId || !Number.isInteger(productId)) return fail("Sélection ou produit inconnu")
    const { data, error } = await supabaseAdmin.from("collectionPages").select("id, products").eq("id", body.collectionId).maybeSingle()
    if (error || !data) return fail("Sélection introuvable", 404)
    const current: number[] = Array.isArray(data.products) ? data.products.map(Number) : []
    const next = body.on ? (current.includes(productId) ? current : [...current, productId]) : current.filter((id) => id !== productId)
    const { error: e2 } = await supabaseAdmin.from("collectionPages").update({ products: next, updated_at: new Date().toISOString() }).eq("id", data.id)
    if (e2) return fail(e2.message, 500)
    return NextResponse.json({ products: next })
  }

  return fail("Action inconnue")
}
