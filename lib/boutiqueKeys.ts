/* ====================================================================
   LES OBJETS DE LA BOUTIQUE 3D (/boutique)
   Chaque objet posé dans la boutique a une clé. Il est relié à un vrai produit du site
   (voir lib/boutique.ts) : automatiquement, ou à la main dans Admin > Boutique 3D.
   ==================================================================== */

export const BOUTIQUE_OBJECTS = [
  { key: "parfum-sukha", label: "Parfum Sukha", place: "Comptoir" },
  { key: "parfum-saudade", label: "Parfum Saudade", place: "Comptoir" },
  { key: "parfum-limerence", label: "Parfum Limerence", place: "Comptoir" },
  { key: "coffret", label: "Coffret de trois petits flacons", place: "Comptoir" },
  { key: "soin-gel", label: "Gel lavant Sukha", place: "Soins" },
  { key: "soin-lait", label: "Lait hydratant Sukha", place: "Soins" },
  { key: "kiban-noir", label: "Kiban noir", place: "Kiban Collector" },
  { key: "kiban-blanc", label: "Kiban blanc", place: "Kiban Collector" },
  { key: "kiban-jaune", label: "Kiban jaune", place: "Kiban Collector" },
  { key: "kiban-bleu", label: "Kiban bleu", place: "Kiban Collector" },
  { key: "lampe", label: "Lampe papier et bois brûlé", place: "Kiban Collector" },
  { key: "encens", label: "Porte-encens inox", place: "Kiban Collector" },
  { key: "encens-bronze", label: "Porte-encens bronze", place: "Kiban Collector" },
  { key: "the-sukha", label: "Thé Sukha", place: "Salon de thé" },
  { key: "the-limerence", label: "Thé Limerence", place: "Salon de thé" },
  { key: "the-saudade", label: "Thé Saudade", place: "Salon de thé" },
] as const

export type BoutiqueKey = (typeof BOUTIQUE_OBJECTS)[number]["key"]
export const isBoutiqueKey = (v: unknown): v is BoutiqueKey => BOUTIQUE_OBJECTS.some((o) => o.key === v)

/** Choix faits à la main : numéro du produit, ou 0 = « aucun produit ». Une clé absente = automatique. */
export type BoutiqueLinks = Partial<Record<BoutiqueKey, number>>

export function cleanLinks(raw: unknown): BoutiqueLinks {
  const out: BoutiqueLinks = {}
  if (!raw || typeof raw !== "object") return out
  for (const { key } of BOUTIQUE_OBJECTS) {
    const v = (raw as Record<string, unknown>)[key]
    if (v === null || v === undefined || v === "") continue
    const n = Number(v)
    if (Number.isInteger(n) && n >= 0) out[key] = n
  }
  return out
}

type Candidate = { id: number; name: string; slug: string; product_type?: string | null; product_colors?: { id: string; name: string; hex: string }[] | null }

const norm = (s: unknown) =>
  String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

const COLORS: Record<string, RegExp> = {
  "kiban-noir": /\b(noir|black|zwart|nero|kuro)\b/,
  "kiban-blanc": /\b(blanc|blanche|white|wit|ivoire|ivory|cream|creme|ecru)\b/,
  "kiban-jaune": /\b(jaune|yellow|geel|ambre|amber|orange|ocre|ochre)\b/,
  "kiban-bleu": /\b(bleu|bleue|blue|blauw|indigo)\b/,
  encens: /\b(inox|acier|steel|stainless|staal|argent|silver|zilver)\b/,
  "encens-bronze": /\b(bronze|brons|laiton|brass|cuivre|copper)\b/,
}

/** Le format ou la couleur du produit qui correspond à l'objet (ex. le kiban bleu d'une fiche à plusieurs couleurs). */
export function colorOf(key: BoutiqueKey, p: Candidate): string | null {
  const re = COLORS[key]
  if (!re) return null
  return (p.product_colors ?? []).find((c) => re.test(norm(c.name)))?.id ?? null
}

/** Trouve tout seul le produit du site qui correspond à un objet. Dans le doute : rien (à relier dans l'admin). */
export function autoMatch(key: BoutiqueKey, products: Candidate[]): number | null {
  const type = (t: string) => products.filter((p) => p.product_type === t)
  const has = (p: Candidate, re: RegExp) => re.test(norm(`${p.name} ${p.slug}`))
  const one = (list: Candidate[]) => (list.length === 1 ? list[0].id : null)
  const first = (list: Candidate[]) => list[0]?.id ?? null

  const [kind, scent] = key.split("-")
  if (kind === "parfum") {
    const re = new RegExp(`\\b${scent}`)
    return (
      first(type("fragrance").filter((p) => has(p, re))) ??
      one(products.filter((p) => has(p, re) && !["tea", "skincare", "set", "incense", "home"].includes(p.product_type ?? "")))
    )
  }
  if (kind === "the") return first(type("tea").filter((p) => has(p, new RegExp(`\\b${scent}`))))
  if (kind === "soin") {
    const list = type("skincare").filter((p) => has(p, scent === "gel" ? /\b(gel|wash|lavant|savon|soap|douche|shower|cleans)/ : /\b(lait|milk|lotion|hydrat|moistur|creme|cream)/))
    return first(list.filter((p) => has(p, /\bsukha/))) ?? one(list)
  }
  if (key === "coffret") {
    const sets = type("set")
    return first(sets.filter((p) => has(p, /(7[.,\s-]?5|travel|voyage|discover|decouverte|trio|sample)/))) ?? one(sets)
  }
  if (kind === "kiban") {
    const kibans = products.filter((p) => p.product_type === "kiban" || (has(p, /\bkiban\b/) && !["lamp", "incense", "home"].includes(p.product_type ?? "")))
    return first(kibans.filter((p) => COLORS[key].test(norm(`${p.name} ${p.slug.replace(/-/g, " ")}`)))) ?? one(kibans.filter((p) => colorOf(key, p)))
  }
  if (key === "lampe") {
    const lamps = type("lamp")
    return one(lamps.filter((p) => has(p, /(papier|paper|washi|brule|burnt|charred|yakisugi)/))) ?? one(lamps)
  }
  // les deux porte-encens : deux fiches, ou une seule fiche avec les deux métaux en couleurs
  const holders = products.filter((p) => has(p, /(porte[\s-]?encens|incense[\s-]?(holder|burner|stand))/))
  const named = (k: string) => holders.filter((p) => COLORS[k].test(norm(`${p.name} ${p.slug.replace(/-/g, " ")}`)))
  if (key === "encens-bronze") return first(named(key)) ?? one(holders.filter((p) => colorOf(key, p)))
  return first(named(key)) ?? one(holders.filter((p) => !named("encens-bronze").includes(p)))
}
