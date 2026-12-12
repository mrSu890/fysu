import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { loadRayons, placeProducts } from "@/lib/rayonsServer"

export const runtime = "nodejs"

// Seuil "stock bas" (par taille active)
const LOW_STOCK = 3

// Liste légère des produits pour le catalogue admin (réservée aux admins par le middleware)
export async function GET() {
  const cols = "id, name, slug, price, gender, product_type, category_id, createdAt, is_hidden, specs, product_images(url), product_sizes(stock, is_active)"
  let { data, error } = await supabaseAdmin.from("products").select(`${cols}, is_archived`).order("createdAt", { ascending: false })
  // colonne is_archived pas encore créée (SQL de l'archivage) : le catalogue reste utilisable
  if (error && /is_archived/.test(error.message)) {
    ;({ data, error } = (await supabaseAdmin.from("products").select(cols).order("createdAt", { ascending: false })) as any)
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // rubriques de chaque produit (Rayons & rubriques), pour le filtre du catalogue
  const rayons = await loadRayons()
  const placed = await placeProducts((data ?? []) as any[], rayons).catch(() => new Map<number, string[]>())

  const products = (data ?? []).map((p: any) => {
    const sizes = ((p.product_sizes ?? []) as { stock: number | null; is_active: boolean }[]).filter(
      (s) => s.is_active
    )
    const totalStock = sizes.reduce((sum, s) => sum + Math.max(0, Number(s.stock ?? 0)), 0)
    const soldOutSizes = sizes.filter((s) => Number(s.stock ?? 0) <= 0).length
    const lowSizes = sizes.filter(
      (s) => Number(s.stock ?? 0) > 0 && Number(s.stock ?? 0) <= LOW_STOCK
    ).length

    let stockState: "none" | "out" | "low" | "ok" = "ok"
    if (sizes.length === 0) stockState = "none"
    else if (totalStock === 0) stockState = "out"
    else if (soldOutSizes > 0 || lowSizes > 0) stockState = "low"

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price ?? 0),
      gender: p.gender ?? "",
      product_type: p.product_type ?? "clothing",
      category_id: p.category_id ?? null,
      sections: placed.get(Number(p.id)) ?? [],
      createdAt: p.createdAt,
      is_hidden: !!p.is_hidden,
      is_archived: !!p.is_archived,
      thumbnail: p.product_images?.[0]?.url ?? null,
      totalStock,
      sizeCount: sizes.length,
      stockState,
    }
  })

  return NextResponse.json({ products, lowStockThreshold: LOW_STOCK, sections: rayons.sections.map((x) => ({ id: x.id, rayon: x.rayon, title: x.title })) })
}
