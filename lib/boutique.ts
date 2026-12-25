import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { getEffectiveAvailability } from "@/lib/availability"
import { cleanSpecs, priceFor, priceSpan, unitPrice } from "@/lib/specs"
import { isFormatType } from "@/lib/productTypes"
import { autoMatch, BOUTIQUE_OBJECTS, cleanLinks, colorOf, isBoutiqueKey, type BoutiqueKey, type BoutiqueLinks } from "@/lib/boutiqueKeys"

/* ====================================================================
   BOUTIQUE 3D (serveur) : quel vrai produit est posé à quel endroit
   - réglages gardés dans site_settings, clé « boutique_links » (aucune nouvelle table)
   - demandes « me prévenir » pour un objet qui n'a pas encore de fiche : clé « boutique_requests »
   ==================================================================== */

const LINKS = "boutique_links"
const REQUESTS = "boutique_requests"

export type BoutiqueRequest = { key: BoutiqueKey; email: string; message: string; locale: string; at: string }

export async function loadLinks(): Promise<BoutiqueLinks> {
  const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", LINKS).maybeSingle()
  return cleanLinks(data?.value)
}

export async function saveLinks(raw: unknown) {
  const value = cleanLinks(raw)
  const { error } = await supabaseAdmin.from("site_settings").upsert({ key: LINKS, value }, { onConflict: "key" })
  return { value, error: error?.message ?? null }
}

export async function loadRequests(): Promise<BoutiqueRequest[]> {
  const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", REQUESTS).maybeSingle()
  return Array.isArray(data?.value) ? (data.value as BoutiqueRequest[]).filter((r) => r && isBoutiqueKey(r.key) && typeof r.email === "string") : []
}

const writeRequests = (value: BoutiqueRequest[]) =>
  supabaseAdmin.from("site_settings").upsert({ key: REQUESTS, value: value.slice(-3000) }, { onConflict: "key" })

export async function addRequest(r: BoutiqueRequest): Promise<boolean> {
  const all = await loadRequests()
  if (all.some((x) => x.key === r.key && x.email === r.email && x.message === r.message)) return true
  const { error } = await writeRequests([...all, r])
  if (error) console.error("boutique_requests:", error.message)
  return !error
}

/** Un objet vient d'être relié à un produit : les personnes en attente rejoignent les « Demandes » de ce produit. */
export async function moveRequests(items: BoutiqueItems) {
  const all = await loadRequests()
  const ready = all.filter((r) => items[r.key])
  if (!ready.length) return 0
  const { error } = await supabaseAdmin.from("product_requests").insert(
    ready.map((r) => ({ product_id: items[r.key]!.id, kind: "notify", email: r.email, name: null, message: r.message || null, locale: r.locale || null }))
  )
  if (error) {
    console.error("moveRequests:", error.message)
    return 0
  }
  await writeRequests(all.filter((r) => !items[r.key]))
  return ready.length
}

export type BoutiqueSize = { id: string; label: string; price: number; stock: number; image: string | null; unit: { value: number; unit: "kg" | "l" } | null }
export type BoutiqueItem = {
  id: number
  slug: string
  name: string
  type: string | null
  mode: string
  release: string | null
  price: number
  from: boolean // plusieurs prix : « à partir de »
  sizes: BoutiqueSize[]
  image: string | null
  color: { name: string; hex: string } | null
  compose: boolean // set « au choix » : il se compose sur sa fiche
}
export type BoutiqueItems = Partial<Record<BoutiqueKey, BoutiqueItem>>

const SELECT = `*,
  product_images (url, color),
  product_sizes (id, size, stock, is_active, display_order, color_id),
  product_colors!product_colors_product_id_fkey (id, name, hex, display_order)`

async function loadProducts(): Promise<any[]> {
  const { data, error } = await supabaseAdmin.from("products").select(SELECT).eq("is_hidden", false).order("id", { ascending: true })
  if (error) throw new Error(error.message)
  return ((data ?? []) as any[]).filter((p) => !p.is_archived && p.slug)
}

function toItem(key: BoutiqueKey, p: any): BoutiqueItem {
  const specs = cleanSpecs(p.specs)
  const priced = { ...p, specs, price: Number(p.price) }
  const colors = [...(p.product_colors ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
  const only = colorOf(key, p)
  const byFormat = isFormatType(p.product_type)
  const imageOf = (colorId: string | null) => {
    const hex = colors.find((c: any) => c.id === colorId)?.hex?.toLowerCase()
    return (hex && (p.product_images ?? []).find((i: any) => i.color?.toLowerCase() === hex)?.url) || p.product_images?.[0]?.url || null
  }
  const active = [...(p.product_sizes ?? [])]
    .filter((s: any) => s.is_active && (!only || !s.color_id || s.color_id === only))
    .sort((a: any, b: any) => {
      const rank = (s: any) => colors.findIndex((c: any) => c.id === s.color_id)
      return rank(a) - rank(b) || (a.display_order ?? 0) - (b.display_order ?? 0)
    })
  const sizes: BoutiqueSize[] = active.map((s: any) => {
    const color = colors.find((c: any) => c.id === s.color_id)
    // un vêtement ou un objet à plusieurs couleurs : la couleur précise le format quand elle n'est pas déjà choisie
    const label = !byFormat && !only && color && colors.length > 1 ? `${color.name}, ${s.size}` : s.size
    return { id: String(s.id), label, price: priceFor(priced, s.size), stock: Math.max(0, Number(s.stock ?? 0)), image: imageOf(s.color_id), unit: ["tea", "skincare", "fragrance"].includes(p.product_type ?? "") ? unitPrice(s.size, priceFor(priced, s.size)) : null }
  })
  const span = priceSpan(priced, active.map((s: any) => s.size))
  const c = only ? colors.find((x: any) => x.id === only) : null
  return {
    id: Number(p.id),
    slug: String(p.slug),
    name: String(p.name),
    type: p.product_type ?? null,
    mode: getEffectiveAvailability({ availability: p.availability, product_sizes: active }),
    release: p.release_date ?? null,
    price: span.min,
    from: span.varies,
    sizes,
    image: imageOf(only),
    color: c ? { name: c.name, hex: c.hex } : null,
    compose: p.product_type === "set" && specs.set.mode === "pick" && specs.set.items.length + specs.set.custom.length > 0,
  }
}

export async function loadBoutique() {
  const [links, products] = await Promise.all([loadLinks(), loadProducts()])
  const byId = new Map(products.map((p) => [Number(p.id), p]))
  const items: BoutiqueItems = {}
  const auto: Partial<Record<BoutiqueKey, number | null>> = {}
  for (const { key } of BOUTIQUE_OBJECTS) {
    auto[key] = autoMatch(key, products)
    const id = links[key] ?? auto[key]
    const p = id ? byId.get(Number(id)) : null
    if (p) items[key] = toItem(key, p)
  }
  return { items, links, auto, products }
}

/** Le produit de cette fiche est-il posé dans la boutique ? Renvoie sa place (pour le lien « Voir dans la boutique »). */
export async function boutiqueKeyFor(productId: number): Promise<BoutiqueKey | null> {
  try {
    const { items } = await loadBoutique()
    return BOUTIQUE_OBJECTS.find((o) => items[o.key]?.id === productId)?.key ?? null
  } catch {
    return null
  }
}
