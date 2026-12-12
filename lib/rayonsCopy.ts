import { getFygrancesCopy } from "@/lib/fygrancesCopy"
import { getKibanCategories, type KibanCategoryId } from "@/lib/kibanCategories"
import { sectionName } from "@/lib/rayons"

/* Textes par défaut des rubriques de départ, quand le titre ou le texte est laissé vide dans l'admin. */

const FY = ["parfums", "thes", "soins", "maison", "coffrets"] as const
const KIBAN: Record<string, KibanCategoryId> = { kiban: "kiban", objets: "collector", lampes: "lamps", "kiban-vetements": "clothing", "kiban-accessoires": "accessories" }

export function sectionTexts(s: { id: string; title?: string | null; body?: string | null }, locale: string): { title: string; body: string } {
  const body = s.body?.trim() ?? ""
  if ((FY as readonly string[]).includes(s.id)) {
    const c = getFygrancesCopy(locale).chapters[s.id as (typeof FY)[number]]
    return { title: s.title?.trim() || c.title, body: body || c.body }
  }
  const k = KIBAN[s.id]
  if (k) {
    const c = getKibanCategories(locale).find((x) => x.id === k)
    return { title: s.title?.trim() || c?.title || sectionName(s, locale), body: body || c?.body || "" }
  }
  return { title: sectionName(s, locale), body }
}
