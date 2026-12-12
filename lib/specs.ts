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
export type Specs = {
  tea: TeaSpecs
  content: { origin: string; ingredients: string; ritual: string[] }
}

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
  perKg: { fr: "le kilo", en: "per kg", nl: "per kg", ja: "1kgあたり", de: "pro kg", es: "el kilo", it: "al kg", pt: "por kg" },
  perL: { fr: "le litre", en: "per litre", nl: "per liter", ja: "1Lあたり", de: "pro Liter", es: "el litro", it: "al litro", pt: "por litro" },
}
export const st = (k: keyof typeof TITLES, locale: string) => pick(TITLES[k], locale)

export const emptySpecs = (): Specs => ({ tea: {}, content: { origin: "", ingredients: "", ritual: [] } })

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
  out.content = {
    origin: str(r.content?.origin, 200),
    ingredients: str(r.content?.ingredients, 1500),
    ritual: (Array.isArray(r.content?.ritual) ? r.content.ritual : []).map((s: unknown) => str(s, 400)).filter(Boolean).slice(0, 8),
  }
  return out
}

export const hasTea = (s: Specs) => Object.keys(s.tea).length > 0
export const hasSpecs = (s: Specs | null | undefined) =>
  !!s && (hasTea(s) || !!s.content.origin || !!s.content.ingredients || s.content.ritual.length > 0)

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

export const SPECS_SQL = "alter table products add column if not exists specs jsonb;"
