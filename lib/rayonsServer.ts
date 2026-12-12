import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { cleanSpecs } from "@/lib/specs"
import { cleanRayons, defaultRayons, sectionsOf, sortByOrder, type RayonId, type RayonsSettings, type Section } from "@/lib/rayons"

/* ====================================================================
   RAYONS & RUBRIQUES (serveur) : lecture des réglages et placement des produits.
   Avant le premier enregistrement dans l'admin, on reprend ce qui existait déjà :
   titres, textes, images et ordres des anciens « univers » et chapitres FY'grances.
   ==================================================================== */

const KEY = "rayons"

export async function loadRayons(): Promise<RayonsSettings> {
  const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", KEY).maybeSingle()
  if (data?.value) return cleanRayons(data.value)

  // reprise de l'existant
  const out = defaultRayons()
  const [{ data: uni }, { data: chapters }] = await Promise.all([
    supabaseAdmin.from("site_settings").select("value").eq("key", "universes").maybeSingle(),
    supabaseAdmin.from("fygrances_chapters").select("id, title, body, image_url"),
  ])
  const old = (uni?.value && typeof uni.value === "object" ? uni.value : {}) as Record<string, any>
  for (const s of out.sections) {
    const u = old[s.id]
    if (u) {
      s.title = String(u.title ?? "").trim().slice(0, 60)
      s.body = String(u.body ?? "").trim().slice(0, 800)
      s.image_url = /^https?:\/\//.test(u.image_url ?? "") ? u.image_url : null
      s.visible = u.visible !== false
      s.order = Array.isArray(u.order) ? u.order.map(Number).filter((n: number) => Number.isInteger(n) && n > 0) : []
    }
    const c = ((chapters ?? []) as any[]).find((x) => x.id === s.id)
    if (c) {
      s.title = String(c.title ?? "").trim().slice(0, 60) || s.title
      s.body = String(c.body ?? "").trim().slice(0, 800) || s.body
      s.image_url = c.image_url || s.image_url
    }
  }
  return out
}

export async function saveRayons(value: unknown): Promise<{ value: RayonsSettings; error: string | null }> {
  const clean = cleanRayons(value)
  const { error } = await supabaseAdmin.from("site_settings").upsert({ key: KEY, value: clean })
  return { value: clean, error: error?.message ?? null }
}

/** Produits mis dans l'ancienne collection « kiban-collector » : ils restent dans Kiban tant qu'on ne choisit rien d'autre. */
export async function kibanLegacyIds(): Promise<Set<number>> {
  const { data } = await supabaseAdmin.from("collectionPages").select("products").eq("slug", "kiban-collector").maybeSingle()
  return new Set((Array.isArray(data?.products) ? data.products : []).map(Number).filter((n: number) => Number.isInteger(n)))
}

type Row = { id: number; product_type?: string | null; specs?: unknown }

/** Rubriques de chaque produit (choisies sur la fiche, sinon automatiques). */
export async function placeProducts(rows: Row[], settings: RayonsSettings): Promise<Map<number, string[]>> {
  const typeOf = new Map(rows.map((r) => [Number(r.id), r.product_type ?? "clothing"]))
  const parsed = rows.map((r) => ({ row: r, specs: cleanSpecs(r.specs) }))
  // pour un set, il faut aussi le type des produits qu'il contient
  const missing = Array.from(new Set(parsed.filter((x) => x.row.product_type === "set").flatMap((x) => x.specs.set.items))).filter((id) => !typeOf.has(id))
  const [kiban, extra] = await Promise.all([
    kibanLegacyIds(),
    missing.length ? supabaseAdmin.from("products").select("id, product_type").in("id", missing) : Promise.resolve({ data: [] as any[] }),
  ])
  for (const r of ((extra as any).data ?? []) as any[]) typeOf.set(Number(r.id), r.product_type ?? "clothing")

  const out = new Map<number, string[]>()
  for (const { row, specs } of parsed) {
    out.set(
      Number(row.id),
      sectionsOf(
        { id: Number(row.id), product_type: row.product_type, chosen: specs.sections, setItems: row.product_type === "set" ? specs.set.items : [] },
        settings.sections,
        (id) => typeOf.get(id),
        kiban
      )
    )
  }
  return out
}

/* ---------- données des pages publiques ---------- */

const SELECT = `
  *,
  product_images:product_images!product_images_productId_fkey (*),
  product_colors!product_colors_product_id_fkey (*),
  product_sizes ( stock, is_active )
`

async function visibleProducts(light: boolean) {
  const { data, error } = await supabaseAdmin
    .from("products")
    .select(light ? "id, product_type, specs, createdAt" : SELECT)
    .eq("is_hidden", false)
  if (error) console.error("rayons:", error.message)
  // produits archivés : jamais sur le site
  return ((data ?? []) as any[]).filter((p) => !p.is_archived)
}

/** Les produits de chaque rubrique visible, dans l'ordre réglé dans l'admin. */
async function build(light = false) {
  const settings = await loadRayons()
  const rows = await visibleProducts(light)
  const placed = await placeProducts(rows, settings)
  const bySection = new Map<string, any[]>()
  for (const s of settings.sections) {
    if (!s.visible) continue
    bySection.set(s.id, sortByOrder(rows.filter((p) => placed.get(Number(p.id))?.includes(s.id)), s.order))
  }
  return { settings, bySection }
}

const card = ({ specs, ...p }: any) => ({ ...p, main_image: p.product_images?.[0]?.url ?? null })
const sectionOut = (s: Section) => ({ id: s.id, rayon: s.rayon, title: s.title, body: s.body, image_url: s.image_url })

export type RayonPage = {
  head: { title: string; body: string; image_url: string | null }
  sections: { id: string; rayon: RayonId; title: string; body: string; image_url: string | null; products: number[] }[]
  products: any[]
}

/** Page « Tout voir » d'un rayon : en-tête, rubriques non vides et leurs produits (non traduits). */
export async function rayonPage(id: RayonId): Promise<RayonPage> {
  const { settings, bySection } = await build()
  const sections = settings.sections.filter((s) => s.rayon === id && s.visible && (bySection.get(s.id)?.length ?? 0) > 0)
  const used = new Map<number, any>()
  for (const s of sections) for (const p of bySection.get(s.id) ?? []) used.set(Number(p.id), p)
  return {
    head: settings.heads[id],
    sections: sections.map((s) => ({ ...sectionOut(s), products: (bySection.get(s.id) ?? []).map((p) => Number(p.id)) })),
    products: Array.from(used.values()).map(card),
  }
}

/** Une rubrique seule et ses produits (null si elle n'existe pas ou est masquée). */
export async function sectionPage(id: string) {
  const { settings, bySection } = await build()
  const s = settings.sections.find((x) => x.id === id && x.visible)
  if (!s) return null
  return { section: sectionOut(s), products: (bySection.get(s.id) ?? []).map(card) }
}

/** Pour le menu : rubriques visibles et non vides de chaque rayon. */
export async function rayonMenu() {
  const { settings, bySection } = await build(true)
  const menu: Record<RayonId, { id: string; title: string }[]> = { fygrances: [], clothing: [], kiban: [] }
  for (const s of settings.sections) {
    if (s.visible && (bySection.get(s.id)?.length ?? 0) > 0) menu[s.rayon].push({ id: s.id, title: s.title })
  }
  return menu
}
