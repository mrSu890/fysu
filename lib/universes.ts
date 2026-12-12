/* ====================================================================
   UNIVERS DU SITE : Parfums, Thés, Soins, Maison, Coffrets, Vestiaire
   Un produit va seul dans son univers, selon son type (réglé sur sa fiche dans l'admin).
   Ce qui se règle dans l'admin (titre, texte, image, visible, ordre des produits) est gardé dans
   site_settings, clé « universes » : aucune nouvelle table.
   Kiban (objets d'intérieur, vitrine artistique) garde sa propre page et n'est pas un univers.
   ==================================================================== */

type Lang = Record<string, string>
export type UniverseDef = { id: string; types: string[]; label: Lang }

export const UNIVERSES: UniverseDef[] = [
  { id: "parfums", types: ["fragrance"], label: { fr: "Parfums", en: "Fragrances", nl: "Parfums", ja: "フレグランス", de: "Düfte", es: "Perfumes", it: "Profumi", pt: "Perfumes" } },
  { id: "thes", types: ["tea"], label: { fr: "Thés", en: "Teas", nl: "Thee", ja: "お茶", de: "Tees", es: "Tés", it: "Tè", pt: "Chás" } },
  { id: "soins", types: ["skincare"], label: { fr: "Soins", en: "Care", nl: "Verzorging", ja: "ケア", de: "Pflege", es: "Cuidado", it: "Cura", pt: "Cuidados" } },
  { id: "maison", types: ["incense", "home"], label: { fr: "Maison", en: "Home", nl: "Huis", ja: "ホーム", de: "Zuhause", es: "Casa", it: "Casa", pt: "Casa" } },
  { id: "coffrets", types: ["set"], label: { fr: "Coffrets", en: "Sets", nl: "Sets", ja: "セット", de: "Sets", es: "Sets", it: "Set", pt: "Conjuntos" } },
  { id: "vestiaire", types: ["clothing", "shoes", "accessory"], label: { fr: "Vestiaire", en: "Wardrobe", nl: "Garderobe", ja: "ワードローブ", de: "Garderobe", es: "Vestuario", it: "Guardaroba", pt: "Guarda-roupa" } },
]

export const universeOf = (type: string | null | undefined) => UNIVERSES.find((u) => u.types.includes(type ?? "clothing")) ?? null
export const universeById = (id: string) => UNIVERSES.find((u) => u.id === id) ?? null
export const universeLabel = (u: UniverseDef, locale: string) => u.label[locale] ?? u.label[locale.split("-")[0]] ?? u.label.en

export type UniverseSettings = { title: string; body: string; image_url: string | null; visible: boolean; order: number[] }
export type UniversesSettings = Record<string, UniverseSettings>

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")

export function cleanUniverses(raw: unknown): UniversesSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>
  const out: UniversesSettings = {}
  for (const u of UNIVERSES) {
    const x = r[u.id] ?? {}
    const img = str(x.image_url, 600)
    out[u.id] = {
      title: str(x.title, 60),
      body: str(x.body, 600),
      image_url: /^https?:\/\//.test(img) ? img : null,
      visible: x.visible !== false,
      order: (Array.isArray(x.order) ? x.order : []).map(Number).filter((n: number) => Number.isInteger(n) && n > 0).slice(0, 500),
    }
  }
  return out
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

/** Univers d'un set : ceux choisis dans l'admin, sinon ceux des produits qu'il contient ; toujours « Coffrets » en plus. */
export function setUniverses(set: { items: number[]; universes: string[] } | null | undefined, typeOf: (id: number) => string | undefined): string[] {
  const chosen = (set?.universes ?? []).filter((id) => UNIVERSES.some((u) => u.id === id))
  const auto = (set?.items ?? []).map((id) => universeOf(typeOf(id))?.id).filter((x): x is string => !!x && x !== "coffrets")
  return Array.from(new Set(["coffrets", ...(chosen.length ? chosen : auto)]))
}

/* Les univers qui sont aussi des chapitres de la page FY'grances : un seul titre, texte et image pour les deux,
   rangés dans la table fygrances_chapters (celle que la page FY'grances lisait déjà). */
export const CHAPTER_IDS = ["parfums", "thes", "soins", "maison"]

type ChapterRow = { id: string; title?: string | null; body?: string | null; image_url?: string | null }
/** Remplit les réglages des univers-chapitres avec le titre, le texte et l'image du chapitre. */
export function withChapters(all: UniversesSettings, rows: ChapterRow[] | null | undefined): UniversesSettings {
  const out = { ...all }
  for (const r of rows ?? []) {
    if (!CHAPTER_IDS.includes(r.id) || !out[r.id]) continue
    out[r.id] = { ...out[r.id], title: (r.title ?? "").trim(), body: (r.body ?? "").trim(), image_url: r.image_url || null }
  }
  return out
}
