import { localize } from "@/lib/translate"
import { cleanScent, hasScent } from "@/lib/scent"
import { cleanSpecs, hasSpecs } from "@/lib/specs"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  if (!slug) {
    return NextResponse.json(
      { error: "Invalid slug" },
      { status: 400 }
    )
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .select(`
      *,
      product_images (*),
      product_sizes (
        id,
        size,
        stock,
        is_active,
        display_order,
        color_id
      ),
      product_colors!product_colors_product_id_fkey (*),
      product_info_blocks (
        id,
        image_url,
        title,
        subtitle,
        content,
        display_order
      ),
      product_suggestions!product_suggestions_product_id_fkey (
        display_order,
        suggested:products!product_suggestions_suggested_product_id_fkey (
          id,
          is_hidden,
          name,
          slug,
          price,
          availability,
          release_date,
          product_sizes (
            stock,
            is_active
          ),
          product_images (
            id,
            url,
            color
          )
        )
      )
    `)
    .eq("slug", slug)
    .eq("is_hidden", false)
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: "Product not found" },
      { status: 404 }
    )
  }

  const product = data as any

  /* ================= FORMAT INFO BLOCKS ================= */

  const info_blocks =
    product.product_info_blocks
      ?.sort((a: any, b: any) => a.display_order - b.display_order) ?? []


  // Tri des tailles
  const sizes =
      product.product_sizes
        ?.sort((a: any, b: any) => a.display_order - b.display_order) ?? []

  // Tri des couleurs
  const colors =
    product.product_colors
      ?.sort((a: any, b: any) => a.display_order - b.display_order) ?? []

  /* ================= FORMAT SUGGESTIONS ================= */

  const suggested_products =
    product.product_suggestions
      ?.sort((a: any, b: any) => a.display_order - b.display_order)
      .map((s: any) => s.suggested)
      .filter((p: any) => p && !p.is_hidden) ?? []

  /* ================= COMPLÉTER LE LOOK ================= */

  const lookIds: number[] = Array.isArray(product.look_ids)
    ? product.look_ids.map((x: unknown) => Number(x)).filter((x: number) => Number.isFinite(x))
    : []
  let look_products: any[] = []
  if (lookIds.length) {
    const { data: lookData } = await supabaseAdmin
      .from("products")
      .select(`
        id,
        is_hidden,
        name,
        slug,
        price,
        availability,
        release_date,
        gender,
        brand,
        product_sizes (id, size, stock, is_active, display_order, color_id),
        product_images (id, url, color, is_hover, worn_for),
        product_colors!product_colors_product_id_fkey (*)
      `)
      .in("id", lookIds)
    const byId = new Map<number, any>((lookData ?? []).map((p: any) => [Number(p.id), p]))
    look_products = lookIds.map((id) => byId.get(id)).filter((p) => p && !p.is_hidden)
  }

  /* ================= MARQUE ================= */

  // Un produit rangé dans la page The Wave / Kiban Collector prend automatiquement son style,
  // sauf si une marque a été choisie à la main dans la fiche produit
  let brand: string = product.brand ?? "fysu"

  if (brand === "fysu") {
    const { data: brandPages } = await supabaseAdmin
      .from("collectionPages")
      .select("slug, products")
      .in("slug", ["thewave", "kiban-collector"])

    for (const page of (brandPages ?? []) as { slug: string; products: unknown }[]) {
      const ids = Array.isArray(page.products) ? page.products.map((x) => Number(x)) : []
      if (ids.includes(Number(product.id))) {
        brand = page.slug === "thewave" ? "thewave" : "kiban"
        break
      }
    }
  }

  /* ================= PROFIL OLFACTIF ================= */
  // les notes sont relues dans la bibliothèque : un nom, une image ou un texte modifié dans l'admin se voit partout
  const scent = cleanScent((product as any).scent)
  const noteIds = [...scent.notes.top, ...scent.notes.heart, ...scent.notes.base].map((n) => n.id)
  if (noteIds.length) {
    let lib: any[] | null = null
    const full = await supabaseAdmin.from("scent_notes").select("id, name, image_url, description").in("id", noteIds)
    if (!full.error) lib = full.data
    else lib = (await supabaseAdmin.from("scent_notes").select("id, name, image_url").in("id", noteIds)).data
    const byId = new Map((lib ?? []).map((n: any) => [String(n.id), n]))
    for (const lvl of ["top", "heart", "base"] as const) {
      scent.notes[lvl] = scent.notes[lvl].map((n) => {
        const l = byId.get(n.id)
        return l ? { id: n.id, name: l.name || n.name, image: l.image_url || n.image, ...(l.description ? { description: String(l.description) } : {}) } : n
      })
    }
  }

  const specs = cleanSpecs((product as any).specs)

  // contenu d'un set, dans l'ordre : les produits du site (avec leur format dans le set), puis les éléments hors catalogue
  // chaque élément porte aussi ce qu'il faut pour sa petite fiche (sans quitter la page du set)
  type SetItem = {
    id: number
    name: string
    slug: string | null
    image: string | null
    evocation: string | null
    detail: string | null
    description?: string | null
    product_type?: string | null
    olfactive_family?: string | null
    notes?: { top: { name: string; image: string }[]; heart: { name: string; image: string }[]; base: { name: string; image: string }[] } | null
  }
  let setItems: SetItem[] = []
  if (specs.set.items.length) {
    const { data: rows } = await supabaseAdmin
      .from("products")
      .select("id, name, slug, evocation, description, product_type, olfactive_family, scent, is_hidden, product_images:product_images!product_images_productId_fkey(url, color), product_colors!product_colors_product_id_fkey(id, name, hex)")
      .in("id", specs.set.items)
    const byId = new Map(((rows ?? []) as any[]).filter((r) => !r.is_hidden).map((r) => [Number(r.id), r]))
    // notes des parfums du set, relues dans la bibliothèque (nom et image à jour)
    const itemScents = new Map(Array.from(byId.values()).map((r: any) => [Number(r.id), cleanScent(r.scent)]))
    const itemNoteIds = Array.from(new Set(Array.from(itemScents.values()).flatMap((sc) => [...sc.notes.top, ...sc.notes.heart, ...sc.notes.base].map((n) => n.id))))
    const noteLib = new Map<string, any>()
    if (itemNoteIds.length) {
      const { data: libRows } = await supabaseAdmin.from("scent_notes").select("id, name, image_url").in("id", itemNoteIds)
      for (const n of (libRows ?? []) as any[]) noteLib.set(String(n.id), n)
    }
    const notesOf = (id: number) => {
      const sc = itemScents.get(id)
      if (!sc) return null
      const map = (list: { id: string; name: string; image: string }[]) => list.map((n) => ({ name: noteLib.get(n.id)?.name || n.name, image: noteLib.get(n.id)?.image_url || n.image }))
      const out = { top: map(sc.notes.top), heart: map(sc.notes.heart), base: map(sc.notes.base) }
      return out.top.length + out.heart.length + out.base.length ? out : null
    }
    setItems = specs.set.items
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((r: any) => {
        // le format précis mis dans le set (ex. le 10 ml) : sa photo et son nom, pas ceux du format vendu seul
        const format = (r.product_colors ?? []).find((c: any) => String(c.id) === specs.set.formats[String(r.id)])
        const own = format ? (r.product_images ?? []).find((img: any) => img.color && String(img.color).toLowerCase() === String(format.hex).toLowerCase()) : null
        return {
          id: Number(r.id),
          name: r.name,
          slug: r.slug,
          image: own?.url ?? r.product_images?.[0]?.url ?? null,
          evocation: r.evocation ?? null,
          detail: specs.set.details[String(r.id)] ?? format?.name ?? null,
          description: r.description ?? null,
          product_type: r.product_type ?? null,
          olfactive_family: r.olfactive_family ?? null,
          notes: notesOf(Number(r.id)),
        }
      })
  }
  setItems.push(...specs.set.custom.map((c) => ({ id: c.key, name: c.name, slug: null, image: c.image, evocation: null, detail: c.detail || null })))

  /* ================= RESPONSE ================= */

  return NextResponse.json(
    await localize({
      ...product,
      scent: hasScent(scent) ? scent : null,
      specs: hasSpecs(specs) ? specs : null,
      set_items: setItems,
      brand,
      product_sizes: sizes,
      product_colors: colors,
      product_info_blocks: info_blocks,
      product_suggestions: suggested_products,
      look_products
    }),
    { status: 200 }
  )
}
