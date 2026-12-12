/* ====================================================================
   FICHE TECHNIQUE PAR TYPE DE PRODUIT (colonne products.specs, jsonb)
   Premier type : le thé (infusion, origine, ingrédients, rituel).
   Les textes libres sont rangés sous « content » : ils sont traduits automatiquement comme le reste de la fiche.
   Les nombres et les choix (théine, moments) ne sont pas des textes : leurs libellés sont ici, dans chaque langue.
   ==================================================================== */

type Lang = Record<string, string>
export const pick = (l: Lang, locale: string) => l[locale] ?? l[locale.split("-")[0]] ?? l.en ?? ""

export type Theine = "none" | "low" | "medium" | "high"
export type Moment = "morning" | "afternoon" | "evening"

export type TeaSpecs = {
  temp?: number // °C
  tmin?: number // minutes
  tmax?: number
  grams?: number // par tasse
  ml?: number // eau par tasse
  infusions?: number // nombre d'infusions possibles avec les mêmes feuilles
  theine?: Theine
  moments?: Moment[]
}
export type Skin = "all" | "dry" | "oily" | "combination" | "sensitive" | "mature"
export type Zone = "face" | "body" | "hands" | "hair" | "lips"
export type CareSpecs = {
  skin?: Skin[]
  zones?: Zone[]
  pao?: number // mois après ouverture
  moments?: Moment[]
}
export type BurnSpecs = {
  time?: number // durée de combustion
  unit?: "min" | "h"
  pieces?: number // nombre de pièces dans la boîte
  moments?: Moment[]
}
/** Un set : "fixed" = contenu fixe ; "pick" = le client choisit « count » éléments. Prix = prix du produit.
    Le contenu mélange deux sortes d'éléments :
    - items : des produits du site (details = leur format DANS le set, par ex. « 10 ml », quand il diffère de celui vendu) ;
    - custom : des éléments qui ne sont pas vendus seuls sur le site (un format voyage, un accessoire…). Leur « key » est négative. */
export type SetCustom = { key: number; name: string; detail: string; image: string | null }
/** formats : pour un produit du site, le format précis mis dans le set (identifiant du format), avec ses propres photos */
/** universes : univers où le set apparaît en plus de « Coffrets » (vide = déduit des produits qu'il contient) */
export type SetSpecs = { mode: "fixed" | "pick"; items: number[]; count: number; details: Record<string, string>; formats: Record<string, string>; custom: SetCustom[]; universes: string[] }
export type Specs = {
  set: SetSpecs
  tea: TeaSpecs
  care: CareSpecs
  burn: BurnSpecs
  /** prix par format, quand il diffère du prix du produit : { "100 g": 42 } (clé = nom du format en minuscules) */
  prices: Record<string, number>
  content: { origin: string; ingredients: string; texture: string; safety: string; ritual: string[] }
  /** rubriques choisies sur la fiche (Rayons & rubriques) ; vide = automatique selon le type */
  sections: string[]
}

export const SKINS: { id: Skin; label: Lang }[] = [
  { id: "all", label: { fr: "Toutes peaux", en: "All skin types", nl: "Alle huidtypes", ja: "すべての肌", de: "Alle Hauttypen", es: "Todo tipo de piel", it: "Tutti i tipi di pelle", pt: "Todos os tipos de pele" } },
  { id: "dry", label: { fr: "Sèche", en: "Dry", nl: "Droog", ja: "乾燥肌", de: "Trocken", es: "Seca", it: "Secca", pt: "Seca" } },
  { id: "oily", label: { fr: "Grasse", en: "Oily", nl: "Vet", ja: "脂性肌", de: "Fettig", es: "Grasa", it: "Grassa", pt: "Oleosa" } },
  { id: "combination", label: { fr: "Mixte", en: "Combination", nl: "Gemengd", ja: "混合肌", de: "Mischhaut", es: "Mixta", it: "Mista", pt: "Mista" } },
  { id: "sensitive", label: { fr: "Sensible", en: "Sensitive", nl: "Gevoelig", ja: "敏感肌", de: "Empfindlich", es: "Sensible", it: "Sensibile", pt: "Sensível" } },
  { id: "mature", label: { fr: "Mature", en: "Mature", nl: "Rijp", ja: "年齢肌", de: "Reif", es: "Madura", it: "Matura", pt: "Madura" } },
]
export const ZONES: { id: Zone; label: Lang }[] = [
  { id: "face", label: { fr: "Visage", en: "Face", nl: "Gezicht", ja: "顔", de: "Gesicht", es: "Rostro", it: "Viso", pt: "Rosto" } },
  { id: "body", label: { fr: "Corps", en: "Body", nl: "Lichaam", ja: "ボディ", de: "Körper", es: "Cuerpo", it: "Corpo", pt: "Corpo" } },
  { id: "hands", label: { fr: "Mains", en: "Hands", nl: "Handen", ja: "手", de: "Hände", es: "Manos", it: "Mani", pt: "Mãos" } },
  { id: "hair", label: { fr: "Cheveux", en: "Hair", nl: "Haar", ja: "髪", de: "Haar", es: "Cabello", it: "Capelli", pt: "Cabelo" } },
  { id: "lips", label: { fr: "Lèvres", en: "Lips", nl: "Lippen", ja: "唇", de: "Lippen", es: "Labios", it: "Labbra", pt: "Lábios" } },
]

export const THEINE: { id: Theine; level: number; label: Lang }[] = [
  { id: "none", level: 0, label: { fr: "Sans théine", en: "Caffeine-free", nl: "Zonder theïne", ja: "ノンカフェイン", de: "Ohne Tein", es: "Sin teína", it: "Senza teina", pt: "Sem teína" } },
  { id: "low", level: 1, label: { fr: "Faible", en: "Low", nl: "Laag", ja: "少なめ", de: "Niedrig", es: "Baja", it: "Bassa", pt: "Baixa" } },
  { id: "medium", level: 2, label: { fr: "Moyenne", en: "Medium", nl: "Gemiddeld", ja: "ふつう", de: "Mittel", es: "Media", it: "Media", pt: "Média" } },
  { id: "high", level: 3, label: { fr: "Élevée", en: "High", nl: "Hoog", ja: "多め", de: "Hoch", es: "Alta", it: "Alta", pt: "Alta" } },
]
export const MOMENTS: { id: Moment; label: Lang }[] = [
  { id: "morning", label: { fr: "Matin", en: "Morning", nl: "Ochtend", ja: "朝", de: "Morgen", es: "Mañana", it: "Mattina", pt: "Manhã" } },
  { id: "afternoon", label: { fr: "Après-midi", en: "Afternoon", nl: "Middag", ja: "午後", de: "Nachmittag", es: "Tarde", it: "Pomeriggio", pt: "Tarde" } },
  { id: "evening", label: { fr: "Soir", en: "Evening", nl: "Avond", ja: "夜", de: "Abend", es: "Noche", it: "Sera", pt: "Noite" } },
]

const TITLES: Record<string, Lang> = {
  brew: { fr: "Infusion", en: "Brewing", nl: "Zetten", ja: "淹れ方", de: "Zubereitung", es: "Infusión", it: "Infusione", pt: "Infusão" },
  temp: { fr: "Température", en: "Temperature", nl: "Temperatuur", ja: "温度", de: "Temperatur", es: "Temperatura", it: "Temperatura", pt: "Temperatura" },
  time: { fr: "Temps", en: "Time", nl: "Tijd", ja: "時間", de: "Ziehzeit", es: "Tiempo", it: "Tempo", pt: "Tempo" },
  dose: { fr: "Dose", en: "Dose", nl: "Dosis", ja: "茶葉の量", de: "Menge", es: "Dosis", it: "Dose", pt: "Dose" },
  infusions: { fr: "Infusions", en: "Infusions", nl: "Opgietingen", ja: "煎数", de: "Aufgüsse", es: "Infusiones", it: "Infusioni", pt: "Infusões" },
  theine: { fr: "Théine", en: "Caffeine", nl: "Theïne", ja: "カフェイン", de: "Tein", es: "Teína", it: "Teina", pt: "Teína" },
  moment: { fr: "Moment", en: "Moment", nl: "Moment", ja: "おすすめの時間", de: "Tageszeit", es: "Momento", it: "Momento", pt: "Momento" },
  origin: { fr: "Origine", en: "Origin", nl: "Herkomst", ja: "産地", de: "Herkunft", es: "Origen", it: "Origine", pt: "Origem" },
  ingredients: { fr: "Ingrédients", en: "Ingredients", nl: "Ingrediënten", ja: "原材料", de: "Zutaten", es: "Ingredientes", it: "Ingredienti", pt: "Ingredientes" },
  ritual: { fr: "Rituel", en: "Ritual", nl: "Ritueel", ja: "楽しみ方", de: "Ritual", es: "Ritual", it: "Rituale", pt: "Ritual" },
  min: { fr: "min", en: "min", ja: "分" },
  hour: { fr: "h", en: "h", ja: "時間" },
  care: { fr: "Le soin", en: "The care", nl: "De verzorging", ja: "ケアについて", de: "Die Pflege", es: "El cuidado", it: "La cura", pt: "O cuidado" },
  skin: { fr: "Peau", en: "Skin", nl: "Huid", ja: "肌タイプ", de: "Haut", es: "Piel", it: "Pelle", pt: "Pele" },
  zone: { fr: "Zone", en: "Area", nl: "Zone", ja: "使用部位", de: "Bereich", es: "Zona", it: "Zona", pt: "Zona" },
  texture: { fr: "Texture", en: "Texture", nl: "Textuur", ja: "テクスチャー", de: "Textur", es: "Textura", it: "Texture", pt: "Textura" },
  pao: { fr: "Après ouverture", en: "After opening", nl: "Na opening", ja: "開封後", de: "Nach dem Öffnen", es: "Tras abrir", it: "Dopo l'apertura", pt: "Após abertura" },
  months: { fr: "mois", en: "months", nl: "maanden", ja: "か月", de: "Monate", es: "meses", it: "mesi", pt: "meses" },
  burn: { fr: "Combustion", en: "Burning", nl: "Branden", ja: "燃焼", de: "Abbrennen", es: "Combustión", it: "Combustione", pt: "Combustão" },
  burnTime: { fr: "Durée", en: "Burn time", nl: "Brandtijd", ja: "燃焼時間", de: "Brenndauer", es: "Duración", it: "Durata", pt: "Duração" },
  perPiece: { fr: "par pièce", en: "each", nl: "per stuk", ja: "1本あたり", de: "pro Stück", es: "por pieza", it: "al pezzo", pt: "por peça" },
  pieces: { fr: "Contenu", en: "Contents", nl: "Inhoud", ja: "内容", de: "Inhalt", es: "Contenido", it: "Contenuto", pt: "Conteúdo" },
  pcs: { fr: "pièces", en: "pieces", nl: "stuks", ja: "本", de: "Stück", es: "piezas", it: "pezzi", pt: "peças" },
  composition: { fr: "Composition", en: "Composition", nl: "Samenstelling", ja: "成分", de: "Zusammensetzung", es: "Composición", it: "Composizione", pt: "Composição" },
  safety: { fr: "Précautions", en: "Precautions", nl: "Voorzorgen", ja: "ご注意", de: "Hinweise", es: "Precauciones", it: "Precauzioni", pt: "Precauções" },
  inSet: { fr: "Dans ce set", en: "In this set", nl: "In deze set", ja: "セット内容", de: "In diesem Set", es: "En este set", it: "In questo set", pt: "Neste conjunto" },
  choose: { fr: "Compose ton set", en: "Build your set", nl: "Stel je set samen", ja: "セットを選ぶ", de: "Stelle dein Set zusammen", es: "Compón tu set", it: "Componi il tuo set", pt: "Monta o teu conjunto" },
  chosen: { fr: "choisis", en: "chosen", nl: "gekozen", ja: "選択済み", de: "gewählt", es: "elegidos", it: "scelti", pt: "escolhidos" },
  addSet: { fr: "Ajouter le set", en: "Add the set", nl: "Set toevoegen", ja: "セットを追加", de: "Set hinzufügen", es: "Añadir el set", it: "Aggiungi il set", pt: "Adicionar o conjunto" },
  pickMore: { fr: "Encore", en: "Pick", nl: "Nog", ja: "あと", de: "Noch", es: "Faltan", it: "Ancora", pt: "Faltam" },
  soldOut: { fr: "Épuisé", en: "Sold out", nl: "Uitverkocht", ja: "売り切れ", de: "Ausverkauft", es: "Agotado", it: "Esaurito", pt: "Esgotado" },
  added: { fr: "Ajouté", en: "Added", nl: "Toegevoegd", ja: "追加しました", de: "Hinzugefügt", es: "Añadido", it: "Aggiunto", pt: "Adicionado" },
  from: { fr: "À partir de", en: "From", nl: "Vanaf", ja: "〜", de: "Ab", es: "Desde", it: "Da", pt: "A partir de" },
  perKg: { fr: "le kilo", en: "per kg", nl: "per kg", ja: "1kgあたり", de: "pro kg", es: "el kilo", it: "al kg", pt: "por kg" },
  perL: { fr: "le litre", en: "per litre", nl: "per liter", ja: "1Lあたり", de: "pro Liter", es: "el litro", it: "al litro", pt: "por litro" },
}
export const st = (k: keyof typeof TITLES, locale: string) => pick(TITLES[k], locale)

export const emptySpecs = (): Specs => ({ set: { mode: "fixed", items: [], count: 0, details: {}, formats: {}, custom: [], universes: [] }, tea: {}, care: {}, burn: {}, prices: {}, content: { origin: "", ingredients: "", texture: "", safety: "", ritual: [] }, sections: [] })

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const num = (v: unknown, min: number, max: number, dec = 0) => {
  if (v === "" || v === null || v === undefined) return undefined
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > max) return undefined
  const k = 10 ** dec
  return Math.round(n * k) / k
}

/** Nettoie ce qui vient de l'admin ou de la base. */
export function cleanSpecs(raw: unknown): Specs {
  const out = emptySpecs()
  if (!raw || typeof raw !== "object") return out
  const r = raw as Record<string, any>
  const t = (r.tea ?? {}) as Record<string, unknown>
  const tea: TeaSpecs = {}
  const temp = num(t.temp, 20, 100)
  const tmin = num(t.tmin, 0.5, 60, 1)
  let tmax = num(t.tmax, 0.5, 60, 1)
  if (tmin !== undefined && tmax !== undefined && tmax <= tmin) tmax = undefined
  const grams = num(t.grams, 0.1, 50, 1)
  const ml = num(t.ml, 10, 2000)
  const infusions = num(t.infusions, 1, 20)
  if (temp !== undefined) tea.temp = temp
  if (tmin !== undefined) tea.tmin = tmin
  if (tmax !== undefined) tea.tmax = tmax
  if (grams !== undefined) tea.grams = grams
  if (ml !== undefined) tea.ml = ml
  if (infusions !== undefined) tea.infusions = infusions
  if (THEINE.some((x) => x.id === t.theine)) tea.theine = t.theine as Theine
  const moments = (Array.isArray(t.moments) ? t.moments : []).filter((m): m is Moment => MOMENTS.some((x) => x.id === m))
  if (moments.length) tea.moments = MOMENTS.map((m) => m.id).filter((id) => moments.includes(id))
  out.tea = tea

  const pickMoments = (v: unknown) => {
    const list = (Array.isArray(v) ? v : []).filter((m): m is Moment => MOMENTS.some((x) => x.id === m))
    return MOMENTS.map((m) => m.id).filter((id) => list.includes(id))
  }
  const c = (r.care ?? {}) as Record<string, unknown>
  const skin = SKINS.map((x) => x.id).filter((id) => Array.isArray(c.skin) && c.skin.includes(id))
  const zones = ZONES.map((x) => x.id).filter((id) => Array.isArray(c.zones) && c.zones.includes(id))
  const pao = num(c.pao, 1, 60)
  if (skin.length) out.care.skin = skin
  if (zones.length) out.care.zones = zones
  if (pao !== undefined) out.care.pao = pao
  if (pickMoments(c.moments).length) out.care.moments = pickMoments(c.moments)

  const b = (r.burn ?? {}) as Record<string, unknown>
  const time = num(b.time, 1, 500)
  const pieces = num(b.pieces, 1, 1000)
  if (time !== undefined) {
    out.burn.time = time
    out.burn.unit = b.unit === "h" ? "h" : "min"
  }
  if (pieces !== undefined) out.burn.pieces = pieces
  if (pickMoments(b.moments).length) out.burn.moments = pickMoments(b.moments)

  const rs = (r.set ?? {}) as Record<string, any>
  const items = Array.from(new Set((Array.isArray(rs.items) ? rs.items : []).map(Number).filter((n: number) => Number.isInteger(n) && n > 0))).slice(0, 30) as number[]
  const custom: SetCustom[] = (Array.isArray(rs.custom) ? rs.custom : [])
    .map((c: any) => ({ name: str(c?.name, 80), detail: str(c?.detail, 60), image: /^https?:\/\//.test(str(c?.image, 600)) ? str(c?.image, 600) : null }))
    .filter((c: { name: string }) => c.name)
    .slice(0, 30)
    // clé négative, stable d'un enregistrement à l'autre tant que l'ordre ne change pas
    .map((c: Omit<SetCustom, "key">, i: number) => ({ key: -(i + 1), ...c }))
  const details: Record<string, string> = {}
  for (const id of items) {
    const d = str(rs.details?.[id], 60)
    if (d) details[String(id)] = d
  }
  const formats: Record<string, string> = {}
  for (const id of items) {
    const f = str(rs.formats?.[id], 64)
    if (f) formats[String(id)] = f
  }
  const mode = rs.mode === "pick" ? "pick" : "fixed"
  // le même élément peut être choisi plusieurs fois : le nombre à choisir peut dépasser le nombre d'éléments proposés
  const count = mode === "pick" ? Math.max(1, Math.min(30, Math.round(Number(rs.count)) || 1)) : 0
  const universes = (Array.isArray(rs.universes) ? rs.universes : []).filter((u: unknown): u is string => typeof u === "string" && /^[a-z]{2,20}$/.test(u)).slice(0, 8)
  out.set = { mode, items, count, details, formats, custom, universes: [] }

  // rubriques choisies ; un ancien set réglé avec des « univers » garde sa place (Coffrets + ces univers)
  const sections = (Array.isArray(r.sections) ? r.sections : []).filter((u: unknown): u is string => typeof u === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(u))
  out.sections = Array.from(new Set(sections.length ? sections : universes.length ? ["coffrets", ...universes] : [])).slice(0, 8) as string[]

  if (r.prices && typeof r.prices === "object" && !Array.isArray(r.prices)) {
    for (const [k, v] of Object.entries(r.prices as Record<string, unknown>).slice(0, 30)) {
      const key = sizeKey(k)
      const price = num(typeof v === "string" ? v.replace(",", ".") : v, 0.01, 100000, 2)
      if (key && price !== undefined) out.prices[key] = price
    }
  }

  out.content = {
    origin: str(r.content?.origin, 200),
    ingredients: str(r.content?.ingredients, 1500),
    texture: str(r.content?.texture, 200),
    safety: str(r.content?.safety, 800),
    ritual: (Array.isArray(r.content?.ritual) ? r.content.ritual : []).map((s: unknown) => str(s, 400)).filter(Boolean).slice(0, 8),
  }
  return out
}

export const hasTea = (s: Specs) => Object.keys(s.tea).length > 0
export const hasSpecs = (s: Specs | null | undefined) =>
  !!s &&
  (hasTea(s) ||
    s.set.items.length + s.set.custom.length > 0 ||
    Object.keys(s.care).length > 0 ||
    Object.keys(s.burn).length > 0 ||
    Object.keys(s.prices).length > 0 ||
    !!s.content.origin ||
    !!s.content.ingredients ||
    !!s.content.texture ||
    !!s.content.safety ||
    s.content.ritual.length > 0)

/* ---------- prix par format ---------- */
export const sizeKey = (label: string | null | undefined) => (label ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 60)

type Priced = { price: number; specs?: unknown }
const pricesOf = (p: Priced): Record<string, number> => {
  const raw = (p.specs as { prices?: unknown } | null | undefined)?.prices
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, number>) : {}
}
/** Le prix d'un format : son prix propre s'il en a un, sinon le prix du produit. Même calcul sur le site et au paiement. */
export function priceFor(product: Priced, sizeLabel: string | null | undefined): number {
  const v = Number(pricesOf(product)[sizeKey(sizeLabel)])
  return Number.isFinite(v) && v > 0 ? v : Number(product.price)
}
/** Le prix le plus bas parmi les formats donnés, et s'il y en a plusieurs différents. */
export function priceSpan(product: Priced, sizeLabels: string[]): { min: number; varies: boolean } {
  const all = (sizeLabels.length ? sizeLabels : [""]).map((l) => priceFor(product, l))
  const min = Math.min(...all)
  return { min, varies: all.some((v) => v !== min) }
}

/** Prix au kilo ou au litre à partir du format choisi (« 50 g », « 100g », « 1 kg », « 30 ml », « 1 l »). null si le format n'est pas un poids ou un volume. */
export function unitPrice(sizeLabel: string | null | undefined, price: number): { value: number; unit: "kg" | "l" } | null {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i.exec(sizeLabel ?? "")
  if (!m || !(price > 0)) return null
  const q = Number(m[1].replace(",", "."))
  if (!(q > 0)) return null
  const u = m[2].toLowerCase()
  if (u === "g") return { value: (price / q) * 1000, unit: "kg" }
  if (u === "kg") return { value: price / q, unit: "kg" }
  if (u === "ml") return { value: (price / q) * 1000, unit: "l" }
  if (u === "cl") return { value: (price / q) * 100, unit: "l" }
  return { value: price / q, unit: "l" }
}

/* ---------- sets ---------- */
/** Dans le panier, un set composé porte ses choix dans l'identifiant du format : « <format>|12.45.-1 »
    (nombre positif = produit du site, négatif = élément hors catalogue du set). */
export const packChoice = (sizeId: string, ids: number[]) => `${sizeId}|${[...ids].sort((a, b) => a - b).join(".")}`
export function unpackChoice(raw: string): { sizeId: string; ids: number[] } {
  const [sizeId, rest = ""] = raw.split("|")
  // ancien format des tout premiers paniers : « 12-45-78 »
  const parts = rest.includes(".") || /^-?\d+$/.test(rest) ? rest.split(".") : rest.split("-")
  const ids = parts.map(Number).filter((n) => Number.isInteger(n) && n !== 0)
  return { sizeId, ids }
}

export const SPECS_SQL = "alter table products add column if not exists specs jsonb;"
