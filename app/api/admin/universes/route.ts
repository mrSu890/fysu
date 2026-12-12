import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { cleanUniverses, universeOf, UNIVERSES } from "@/lib/universes"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Univers et sélections (admin).
   GET  -> réglages des univers + tous les produits (avec leur univers) + les sélections
   POST { op: "save", universes }                       -> enregistre titres, textes, images, visibilité, ordre
        { op: "selection", collectionId, productId, on } -> coche ou décoche un produit dans une sélection */

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status })

export async function GET() {
  const [{ data: row }, { data: products, error }, { data: selections }] = await Promise.all([
    supabaseAdmin.from("site_settings").select("value").eq("key", "universes").maybeSingle(),
    supabaseAdmin.from("products").select("id, name, slug, product_type, is_hidden, createdAt, product_images:product_images!product_images_productId_fkey(url)").order("createdAt", { ascending: false }),
    supabaseAdmin.from("collectionPages").select("id, title, slug, visible, products").order("created_at", { ascending: false }),
  ])
  if (error) return fail(error.message, 500)
  return NextResponse.json({
    universes: cleanUniverses(row?.value),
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
