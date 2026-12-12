/* ====================================================================
   RAYONS & RUBRIQUES : la structure de la boutique
   - 3 rayons : FY'grances (bien-être, odeurs), Clothing (vêtements), Kiban Collector (objets d'intérieur).
   - Chaque rayon a ses rubriques (Parfums, Thés… / Pyjamas, Hauts… / Kibans, Lampes…), créées dans l'admin.
   - Un produit va seul dans la rubrique de son rayon qui accepte son type (rubrique « automatique »),
     sauf si on choisit sa ou ses rubriques sur sa fiche (specs.sections).
   - Un set va aussi, tout seul, dans la rubrique de ce qu'il contient (un coffret de parfums est aussi dans Parfums).
   Tout est gardé dans site_settings, clé « rayons » : aucune nouvelle table.
   Ce fichier ne touche pas à la base : il sert au site, à l'admin et aux routes.
   ==================================================================== */

export type RayonId = "fygrances" | "clothing" | "kiban"
type Lang = Record<string, string>

export type RayonDef = { id: RayonId; label: string; path: string; types: string[] }

/** Types de produits rangés par défaut dans chaque rayon. */
export const RAYONS: RayonDef[] = [
  { id: "fygrances", label: "FY'grances", path: "/fygrances", types: ["fragrance", "tea", "skincare", "incense", "home", "set", "other"] },
  { id: "clothing", label: "Clothing", path: "/clothing", types: ["clothing", "shoes", "accessory"] },
  { id: "kiban", label: "Kiban Collector", path: "/kiban-collector", types: ["kiban", "collector", "lamp"] },
]
export const rayonById = (id: string) => RAYONS.find((r) => r.id === id) ?? null
export const rayonOfType = (type: string | null | undefined): RayonId => RAYONS.find((r) => r.types.includes(type ?? "clothing"))?.id ?? "fygrances"

export type Section = {
  id: string // sert dans les liens : /univers/<id>
  rayon: RayonId
  title: string // vide = nom par défaut (traduit)
  body: string
  image_url: string | null
  visible: boolean
  types: string[] // types de produits qui arrivent seuls ici
  order: number[] // ordre des produits (les nouveaux passent devant)
}
export type RayonHead = { title: string; body: string; image_url: string | null }
export type RayonsSettings = { heads: Record<RayonId, RayonHead>; sections: Section[] }

/* ---------- noms par défaut des rubriques de départ (8 langues) ---------- */
export const BUILTIN_LABELS: Record<string, Lang> = {
  parfums: { fr: "Parfums", en: "Fragrances", nl: "Parfums", ja: "フレグランス", de: "Düfte", es: "Perfumes", it: "Profumi", pt: "Perfumes" },
  thes: { fr: "Thés", en: "Teas", nl: "Thee", ja: "お茶", de: "Tees", es: "Tés", it: "Tè", pt: "Chás" },
  soins: { fr: "Soins", en: "Care", nl: "Verzorging", ja: "ケア", de: "Pflege", es: "Cuidado", it: "Cura", pt: "Cuidados" },
  maison: { fr: "Maison", en: "Home", nl: "Huis", ja: "ホーム", de: "Zuhause", es: "Casa", it: "Casa", pt: "Casa" },
  coffrets: { fr: "Coffrets", en: "Sets", nl: "Sets", ja: "セット", de: "Sets", es: "Sets", it: "Set", pt: "Conjuntos" },
  vestiaire: { fr: "Vêtements", en: "Clothing", nl: "Kleding", ja: "ウェア", de: "Kleidung", es: "Ropa", it: "Abbigliamento", pt: "Roupa" },
  kiban: { fr: "Kibans", en: "Kibans", nl: "Kibans", ja: "Kiban", de: "Kibans", es: "Kibans", it: "Kiban", pt: "Kibans" },
  objets: { fr: "Objets de design", en: "Design objects", nl: "Designobjecten", ja: "デザインオブジェ", de: "Designobjekte", es: "Objetos de diseño", it: "Oggetti di design", pt: "Objetos de design" },
  "kiban-vetements": { fr: "Vêtements", en: "Clothing", nl: "Kleding", ja: "ウェア", de: "Kleidung", es: "Ropa", it: "Abbigliamento", pt: "Roupa" },
  "kiban-accessoires": { fr: "Accessoires", en: "Accessories", nl: "Accessoires", ja: "アクセサリー", de: "Accessoires", es: "Accesorios", it: "Accessori", pt: "Acessórios" },
}
const pickLang = (l: Lang, locale: string) => l[locale] ?? l[locale.split("-")[0]] ?? l.en

/** Nom affiché d'une rubrique : le titre écrit dans l'admin, sinon son nom par défaut dans la langue du site. */
export function sectionName(s: { id: string; title?: string | null }, locale: string): string {
  if (s.title?.trim()) return s.title.trim()
  const l = BUILTIN_LABELS[s.id]
  return l ? pickLang(l, locale) : s.id
}

/* ---------- réglages de départ (avant le premier enregistrement) ---------- */
const sec = (id: string, rayon: RayonId, types: string[]): Section => ({ id, rayon, title: "", body: "", image_url: null, visible: true, types, order: [] })
export function defaultRayons(): RayonsSettings {
  return {
    heads: { fygrances: { title: "", body: "", image_url: null }, clothing: { title: "", body: "", image_url: null }, kiban: { title: "", body: "", image_url: null } },
    sections: [
      sec("parfums", "fygrances", ["fragrance"]),
      sec("thes", "fygrances", ["tea"]),
      sec("soins", "fygrances", ["skincare"]),
      sec("maison", "fygrances", ["incense", "home", "other"]),
      sec("coffrets", "fygrances", ["set"]),
      sec("vestiaire", "clothing", ["clothing", "shoes", "accessory"]),
      sec("kiban", "kiban", ["kiban"]),
      sec("objets", "kiban", ["collector", "lamp"]),
      sec("kiban-vetements", "kiban", ["clothing", "shoes"]),
      sec("kiban-accessoires", "kiban", ["accessory"]),
    ],
  }
}

/* ---------- nettoyage de ce qui vient de l'admin ou de la base ---------- */
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const url = (v: unknown) => {
  const s = str(v, 600)
  return /^https?:\/\//.test(s) ? s : null
}
export const SECTION_ID = /^[a-z0-9][a-z0-9-]{0,39}$/
/** Transforme un titre en identifiant de lien : « Pyjamas & nuit » → « pyjamas-nuit ». */
export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "rubrique"

const head = (x: any): RayonHead => ({ title: str(x?.title, 60), body: str(x?.body, 800), image_url: url(x?.image_url) })

export function cleanRayons(raw: unknown): RayonsSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>
  if (!Array.isArray(r.sections)) return defaultRayons()
  const seen = new Set<string>()
  const sections: Section[] = []
  for (const x of r.sections.slice(0, 60)) {
    const id = str(x?.id, 40)
    const rayon = rayonById(str(x?.rayon, 20))?.id
    if (!SECTION_ID.test(id) || !rayon || seen.has(id)) continue
    seen.add(id)
    sections.push({
      id,
      rayon,
      title: str(x?.title, 60),
      body: str(x?.body, 800),
      image_url: url(x?.image_url),
      visible: x?.visible !== false,
      types: (Array.isArray(x?.types) ? x.types : []).filter((t: unknown): t is string => typeof t === "string" && /^[a-z]{2,20}$/.test(t)).slice(0, 15),
      order: (Array.isArray(x?.order) ? x.order : []).map(Number).filter((n: number) => Number.isInteger(n) && n > 0).slice(0, 500),
    })
  }
  // les lampes font partie des objets de design : l'ancienne rubrique « Lampes » de départ rejoint « Objets de design »
  const lampes = sections.find((s) => s.id === "lampes" && !s.title)
  const objets = sections.find((s) => s.id === "objets")
  if (lampes && objets) {
    objets.types = Array.from(new Set([...objets.types, ...lampes.types]))
    objets.order = [...objets.order, ...lampes.order.filter((id) => !objets.order.includes(id))]
    sections.splice(sections.indexOf(lampes), 1)
  }
  const h = (r.heads ?? {}) as Record<string, unknown>
  return { heads: { fygrances: head(h.fygrances), clothing: head(h.clothing), kiban: head(h.kiban) }, sections }
}

/** Range des produits selon l'ordre choisi dans l'admin ; les nouveaux (pas encore rangés) passent devant. */
export function sortByOrder<T extends { id: number; createdAt?: string | null }>(list: T[], order: number[]): T[] {
  const pos = new Map(order.map((id, i) => [id, i]))
  return [...list].sort((a, b) => {
    const pa = pos.get(a.id)
    const pb = pos.get(b.id)
    if (pa !== undefined && pb !== undefined) return pa - pb
    if (pa !== undefined) return 1
    if (pb !== undefined) return -1
    return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
  })
}

/* ---------- où va chaque produit ---------- */
export type PlaceInput = {
  id: number
  product_type?: string | null
  chosen: string[] // rubriques choisies sur la fiche (vide = automatique)
  setItems?: number[] // pour un set : les produits qu'il contient
}

/** Rubrique automatique d'un type dans un rayon : la première qui accepte ce type, sinon la première du rayon. */
export function autoSection(sections: Section[], rayon: RayonId, type: string): Section | null {
  const mine = sections.filter((s) => s.rayon === rayon)
  return mine.find((s) => s.types.includes(type)) ?? mine[0] ?? null
}

/** Rayon d'un type : son rayon habituel, sauf si seule une rubrique d'un autre rayon accepte ce type. */
export function rayonFor(sections: Section[], type: string): RayonId {
  const usual = rayonOfType(type)
  if (sections.some((s) => s.rayon === usual && s.types.includes(type))) return usual
  return sections.find((s) => s.types.includes(type))?.rayon ?? usual
}

/**
 * Rubriques d'un produit.
 * kibanIds : produits mis dans l'ancienne collection Kiban (ils y restent tant qu'on ne choisit rien d'autre).
 */
export function sectionsOf(p: PlaceInput, sections: Section[], typeOf: (id: number) => string | undefined, kibanIds: Set<number>): string[] {
  const known = new Set(sections.map((s) => s.id))
  const chosen = p.chosen.filter((id) => known.has(id))
  if (chosen.length) return chosen
  const type = p.product_type ?? "clothing"
  const rayon = kibanIds.has(p.id) ? "kiban" : rayonFor(sections, type)
  const out = [autoSection(sections, rayon, type)?.id]
  // un set apparaît aussi dans la rubrique de ce qu'il contient
  for (const item of p.setItems ?? []) {
    const t = typeOf(item)
    if (t && t !== "set") out.push(autoSection(sections, rayonFor(sections, t), t)?.id)
  }
  return Array.from(new Set(out.filter((x): x is string => !!x)))
}
