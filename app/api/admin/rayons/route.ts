import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { cleanSpecs } from "@/lib/specs"
import { kibanLegacyIds, loadRayons, placeProducts, saveRayons } from "@/lib/rayonsServer"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Rayons & rubriques (admin).
   GET  -> réglages (en-têtes des rayons, rubriques) + tous les produits avec leurs rubriques + les sélections
   POST { op: "save", rayons }                          -> enregistre rubriques, textes, images, visibilité, ordre
        { op: "selection", collectionId, productId, on } -> coche ou décoche un produit dans une sélection */

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status })

export async function GET() {
  const cols = "id, name, slug, product_type, is_hidden, createdAt, specs, product_images:product_images!product_images_productId_fkey(url)"
  let { data: products, error } = await supabaseAdmin.from("products").select(`${cols}, is_archived`).order("createdAt", { ascending: false })
  if (error && /is_archived/.test(error.message)) ({ data: products, error } = (await supabaseAdmin.from("products").select(cols).order("createdAt", { ascending: false })) as any)
  if (error) return fail(error.message, 500)

  const [settings, { data: selections }, kiban] = await Promise.all([
    loadRayons(),
    supabaseAdmin.from("collectionPages").select("id, title, slug, visible, products").order("created_at", { ascending: false }),
    kibanLegacyIds(),
  ])
  const placed = await placeProducts((products ?? []) as any[], settings)

  return NextResponse.json({
    rayons: settings,
    kibanIds: Array.from(kiban),
    products: ((products ?? []) as any[]).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      product_type: p.product_type ?? "clothing",
      is_hidden: !!p.is_hidden,
      is_archived: !!p.is_archived,
      createdAt: p.createdAt,
      thumbnail_url: p.product_images?.[0]?.url ?? null,
      sections: placed.get(Number(p.id)) ?? [],
      // pour recalculer la place à l'écran pendant qu'on règle les rubriques
      chosen: cleanSpecs(p.specs).sections,
      set_items: p.product_type === "set" ? cleanSpecs(p.specs).set.items : [],
    })),
    // l'ancienne collection Kiban n'est plus une sélection : ses produits sont rangés dans le rayon Kiban
    selections: (selections ?? [])
      .filter((c: any) => c.slug !== "kiban-collector")
      .map((c: any) => ({ id: c.id, title: c.title, slug: c.slug, visible: c.visible !== false, products: Array.isArray(c.products) ? c.products.map(Number) : [] })),
  })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))

  if (body.op === "save") {
    const { value, error } = await saveRayons(body.rayons)
    if (error) return fail("Enregistrement impossible. La table « site_settings » existe-t-elle dans Supabase ? " + error, 500)
    return NextResponse.json({ rayons: value })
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
