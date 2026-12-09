/* ====================================================================
   PROFIL OLFACTIF d'un parfum : jauges (0 à 10), notes (images de la bibliothèque), album de musique lié
   Stocké dans la colonne products.scent (jsonb). Une jauge absente = non affichée.
   ==================================================================== */

export type NoteRef = { id: string; name: string; image: string }
export type NoteLevel = "top" | "heart" | "base"
export type Scent = {
  gauges: Record<string, number>
  notes: Record<NoteLevel, NoteRef[]>
  album_slug: string | null
}

type Lang = Record<string, string>
export type GaugeDef = { key: string; color: string; label: Lang; low: Lang; high: Lang }

// couleurs franches, comme les jauges d'une carte de cocktails
export const GAUGES: GaugeDef[] = [
  { key: "intensity", color: "#e4572e", label: { fr: "Intensité", en: "Intensity", nl: "Intensiteit", ja: "強さ", de: "Intensität", es: "Intensidad", it: "Intensità", pt: "Intensidade" }, low: { fr: "Léger", en: "Light" }, high: { fr: "Puissant", en: "Bold" } },
  { key: "sillage", color: "#f2a541", label: { fr: "Sillage", en: "Sillage", nl: "Sillage", ja: "シヤージュ", de: "Sillage", es: "Estela", it: "Scia", pt: "Rastro" }, low: { fr: "Discret", en: "Discreet" }, high: { fr: "Enveloppant", en: "Enveloping" } },
  { key: "projection", color: "#2a9d8f", label: { fr: "Projection", en: "Projection", nl: "Projectie", ja: "拡散", de: "Projektion", es: "Proyección", it: "Proiezione", pt: "Projeção" }, low: { fr: "Intime", en: "Intimate" }, high: { fr: "Affirmée", en: "Strong" } },
  { key: "longevity", color: "#3d5a80", label: { fr: "Tenue", en: "Longevity", nl: "Houdbaarheid", ja: "持続", de: "Haltbarkeit", es: "Duración", it: "Tenuta", pt: "Duração" }, low: { fr: "Quelques heures", en: "A few hours" }, high: { fr: "Toute la journée", en: "All day" } },
  { key: "freshness", color: "#4cc9f0", label: { fr: "Fraîcheur", en: "Freshness", nl: "Frisheid", ja: "爽やかさ", de: "Frische", es: "Frescura", it: "Freschezza", pt: "Frescor" }, low: { fr: "Chaud", en: "Warm" }, high: { fr: "Vif", en: "Crisp" } },
  { key: "sweetness", color: "#e56b9b", label: { fr: "Douceur", en: "Sweetness", nl: "Zoetheid", ja: "甘さ", de: "Süße", es: "Dulzor", it: "Dolcezza", pt: "Doçura" }, low: { fr: "Sec", en: "Dry" }, high: { fr: "Gourmand", en: "Sweet" } },
  { key: "woody", color: "#8a5a44", label: { fr: "Boisé", en: "Woodiness", nl: "Houtig", ja: "ウッディ", de: "Holzig", es: "Amaderado", it: "Legnoso", pt: "Amadeirado" }, low: { fr: "Aérien", en: "Airy" }, high: { fr: "Profond", en: "Deep" } },
]

export const pick = (l: Lang, locale: string) => l[locale] ?? l[locale.split("-")[0]] ?? l.en ?? Object.values(l)[0] ?? ""

const TITLES: Record<string, Lang> = {
  profile: { fr: "Profil olfactif", en: "Scent profile", nl: "Geurprofiel", ja: "香りのプロフィール", de: "Duftprofil", es: "Perfil olfativo", it: "Profilo olfattivo", pt: "Perfil olfativo" },
  top: { fr: "Notes de tête", en: "Top notes", nl: "Topnoten", ja: "トップノート", de: "Kopfnoten", es: "Notas de salida", it: "Note di testa", pt: "Notas de topo" },
  heart: { fr: "Notes de cœur", en: "Heart notes", nl: "Hartnoten", ja: "ハートノート", de: "Herznoten", es: "Notas de corazón", it: "Note di cuore", pt: "Notas de coração" },
  base: { fr: "Notes de fond", en: "Base notes", nl: "Basisnoten", ja: "ベースノート", de: "Basisnoten", es: "Notas de fondo", it: "Note di fondo", pt: "Notas de fundo" },
  album: { fr: "Écouter l'album", en: "Listen to the album", nl: "Luister naar het album", ja: "アルバムを聴く", de: "Album anhören", es: "Escuchar el álbum", it: "Ascolta l'album", pt: "Ouvir o álbum" },
  tracks: { fr: "titres", en: "tracks", nl: "nummers", ja: "曲", de: "Titel", es: "temas", it: "brani", pt: "faixas" },
}
export const t = (k: keyof typeof TITLES, locale: string) => pick(TITLES[k], locale)

export const emptyScent = (): Scent => ({ gauges: {}, notes: { top: [], heart: [], base: [] }, album_slug: null })

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")

/** Nettoie ce qui vient de l'admin ou de la base : jamais de surprise à l'affichage. */
export function cleanScent(raw: unknown): Scent {
  const out = emptyScent()
  if (!raw || typeof raw !== "object") return out
  const r = raw as Record<string, any>
  for (const g of GAUGES) {
    const v = Number(r.gauges?.[g.key])
    if (r.gauges && g.key in r.gauges && Number.isFinite(v)) out.gauges[g.key] = Math.max(0, Math.min(10, Math.round(v)))
  }
  for (const lvl of ["top", "heart", "base"] as NoteLevel[]) {
    const list = Array.isArray(r.notes?.[lvl]) ? r.notes[lvl] : []
    out.notes[lvl] = list
      .map((n: any) => ({ id: str(n?.id, 64), name: str(n?.name, 60), image: str(n?.image, 600) }))
      .filter((n: NoteRef) => n.id && n.name && /^https?:\/\//.test(n.image))
      .slice(0, 8)
  }
  const slug = str(r.album_slug, 80)
  out.album_slug = slug || null
  return out
}

export const hasScent = (s: Scent | null | undefined) =>
  !!s && (Object.keys(s.gauges).length > 0 || s.notes.top.length + s.notes.heart.length + s.notes.base.length > 0 || !!s.album_slug)

/** Nom lisible à partir d'un nom de fichier : « bergamote_sicile-2.png » -> « Bergamote sicile » */
export function noteNameFromFile(file: string) {
  const base = file.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\s*\(\d+\)\s*$/, "").replace(/\s+\d+$/, "").trim()
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "Note"
}

export const SCENT_SQL = `alter table products add column if not exists scent jsonb;
create table if not exists scent_notes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text not null,
  created_at timestamptz default now()
);
alter table scent_notes enable row level security;`
