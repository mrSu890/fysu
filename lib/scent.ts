/* ====================================================================
   PROFIL OLFACTIF d'un parfum : jauges (0 à 10), notes (images de la bibliothèque), album de musique lié
   Stocké dans la colonne products.scent (jsonb). Une jauge absente = non affichée.
   ==================================================================== */

export type NoteRef = { id: string; name: string; image: string; description?: string }
export type NoteLevel = "top" | "heart" | "base"
/** Une jauge : soit un modèle (key) dont le nom est déjà traduit, soit libre (name). name l'emporte s'il est rempli. */
export type Gauge = { key?: string; name: string; value: number; color: string }
export type Scent = {
  gauges: Gauge[]
  notes: Record<NoteLevel, NoteRef[]>
  album_slug: string | null
}

type Lang = Record<string, string>
/** kind absent = parfum ; "tea" = modèle proposé pour un thé */
export type GaugeDef = { key: string; color: string; label: Lang; low: Lang; high: Lang; kind?: "tea" }
/** "simple" = un seul groupe de notes, sans pyramide (encens, bougie) */
export type ScentKind = "fragrance" | "tea" | "simple"

// couleurs franches, comme les jauges d'une carte de cocktails
export const GAUGES: GaugeDef[] = [
  { key: "intensity", color: "#e4572e", label: { fr: "Intensité", en: "Intensity", nl: "Intensiteit", ja: "強さ", de: "Intensität", es: "Intensidad", it: "Intensità", pt: "Intensidade" }, low: { fr: "Léger", en: "Light" }, high: { fr: "Puissant", en: "Bold" } },
  { key: "sillage", color: "#f2a541", label: { fr: "Sillage", en: "Sillage", nl: "Sillage", ja: "シヤージュ", de: "Sillage", es: "Estela", it: "Scia", pt: "Rastro" }, low: { fr: "Discret", en: "Discreet" }, high: { fr: "Enveloppant", en: "Enveloping" } },
  { key: "projection", color: "#2a9d8f", label: { fr: "Projection", en: "Projection", nl: "Projectie", ja: "拡散", de: "Projektion", es: "Proyección", it: "Proiezione", pt: "Projeção" }, low: { fr: "Intime", en: "Intimate" }, high: { fr: "Affirmée", en: "Strong" } },
  { key: "longevity", color: "#3d5a80", label: { fr: "Tenue", en: "Longevity", nl: "Houdbaarheid", ja: "持続", de: "Haltbarkeit", es: "Duración", it: "Tenuta", pt: "Duração" }, low: { fr: "Quelques heures", en: "A few hours" }, high: { fr: "Toute la journée", en: "All day" } },
  { key: "freshness", color: "#4cc9f0", label: { fr: "Fraîcheur", en: "Freshness", nl: "Frisheid", ja: "爽やかさ", de: "Frische", es: "Frescura", it: "Freschezza", pt: "Frescor" }, low: { fr: "Chaud", en: "Warm" }, high: { fr: "Vif", en: "Crisp" } },
  { key: "sweetness", color: "#e56b9b", label: { fr: "Douceur", en: "Sweetness", nl: "Zoetheid", ja: "甘さ", de: "Süße", es: "Dulzor", it: "Dolcezza", pt: "Doçura" }, low: { fr: "Sec", en: "Dry" }, high: { fr: "Gourmand", en: "Sweet" } },
  { key: "woody", color: "#8a5a44", label: { fr: "Boisé", en: "Woodiness", nl: "Houtig", ja: "ウッディ", de: "Holzig", es: "Amaderado", it: "Legnoso", pt: "Amadeirado" }, low: { fr: "Aérien", en: "Airy" }, high: { fr: "Profond", en: "Deep" } },
  // modèles pour le thé
  { key: "body", kind: "tea", color: "#b5651d", label: { fr: "Corps", en: "Body", nl: "Body", ja: "コク", de: "Körper", es: "Cuerpo", it: "Corpo", pt: "Corpo" }, low: { fr: "Léger", en: "Light" }, high: { fr: "Rond", en: "Full" } },
  { key: "bitterness", kind: "tea", color: "#6b8e23", label: { fr: "Amertume", en: "Bitterness", nl: "Bitterheid", ja: "苦み", de: "Bitterkeit", es: "Amargor", it: "Amarezza", pt: "Amargor" }, low: { fr: "Aucune", en: "None" }, high: { fr: "Marquée", en: "Pronounced" } },
  { key: "astringency", kind: "tea", color: "#9c6644", label: { fr: "Astringence", en: "Astringency", nl: "Wrangheid", ja: "渋み", de: "Adstringenz", es: "Astringencia", it: "Astringenza", pt: "Adstringência" }, low: { fr: "Souple", en: "Smooth" }, high: { fr: "Vive", en: "Brisk" } },
  { key: "umami", kind: "tea", color: "#2a9d8f", label: { fr: "Umami", en: "Umami", ja: "旨み" }, low: { fr: "Discret", en: "Subtle" }, high: { fr: "Intense", en: "Rich" } },
  { key: "roast", kind: "tea", color: "#5c4033", label: { fr: "Torréfié", en: "Roast", nl: "Geroosterd", ja: "焙煎", de: "Röstung", es: "Tostado", it: "Tostato", pt: "Torrado" }, low: { fr: "Vert", en: "Green" }, high: { fr: "Grillé", en: "Toasted" } },
]

export const pick = (l: Lang, locale: string) => l[locale] ?? l[locale.split("-")[0]] ?? l.en ?? Object.values(l)[0] ?? ""

const TITLES: Record<string, Lang> = {
  profile: { fr: "Profil olfactif", en: "Scent profile", nl: "Geurprofiel", ja: "香りのプロフィール", de: "Duftprofil", es: "Perfil olfativo", it: "Profilo olfattivo", pt: "Perfil olfativo" },
  top: { fr: "Notes de tête", en: "Top notes", nl: "Topnoten", ja: "トップノート", de: "Kopfnoten", es: "Notas de salida", it: "Note di testa", pt: "Notas de topo" },
  heart: { fr: "Notes de cœur", en: "Heart notes", nl: "Hartnoten", ja: "ハートノート", de: "Herznoten", es: "Notas de corazón", it: "Note di cuore", pt: "Notas de coração" },
  base: { fr: "Notes de fond", en: "Base notes", nl: "Basisnoten", ja: "ベースノート", de: "Basisnoten", es: "Notas de fondo", it: "Note di fondo", pt: "Notas de fundo" },
  tasting: { fr: "Profil de dégustation", en: "Tasting profile", nl: "Smaakprofiel", ja: "味わいのプロフィール", de: "Geschmacksprofil", es: "Perfil de cata", it: "Profilo di degustazione", pt: "Perfil de degustação" },
  aromas: { fr: "Arômes", en: "Aromas", nl: "Aroma's", ja: "香り", de: "Aromen", es: "Aromas", it: "Aromi", pt: "Aromas" },
  notes: { fr: "Notes", en: "Notes", nl: "Noten", ja: "ノート", de: "Noten", es: "Notas", it: "Note", pt: "Notas" },
  album: { fr: "Écouter l'album", en: "Listen to the album", nl: "Luister naar het album", ja: "アルバムを聴く", de: "Album anhören", es: "Escuchar el álbum", it: "Ascolta l'album", pt: "Ouvir o álbum" },
  play: { fr: "Écouter", en: "Play", nl: "Afspelen", ja: "再生", de: "Abspielen", es: "Escuchar", it: "Ascolta", pt: "Ouvir" },
  pause: { fr: "Pause", en: "Pause", ja: "一時停止" },
  close: { fr: "Fermer", en: "Close", nl: "Sluiten", ja: "閉じる", de: "Schließen", es: "Cerrar", it: "Chiudi", pt: "Fechar" },
  tracks: { fr: "titres", en: "tracks", nl: "nummers", ja: "曲", de: "Titel", es: "temas", it: "brani", pt: "faixas" },
}
export const t = (k: keyof typeof TITLES, locale: string) => pick(TITLES[k], locale)

export const emptyScent = (): Scent => ({ gauges: [], notes: { top: [], heart: [], base: [] }, album_slug: null })

export const MAX_GAUGES = 12
export const presetOf = (key?: string) => GAUGES.find((g) => g.key === key)
/** Nom affiché d'une jauge : le nom écrit dans l'admin, sinon celui du modèle dans la langue du site. */
export const gaugeLabel = (g: Gauge, locale: string) => g.name || (presetOf(g.key) ? pick(presetOf(g.key)!.label, locale) : "")

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const HEX = /^#[0-9a-f]{6}$/i
const level = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : null }

/** Nettoie ce qui vient de l'admin ou de la base : jamais de surprise à l'affichage. */
export function cleanScent(raw: unknown): Scent {
  const out = emptyScent()
  if (!raw || typeof raw !== "object") return out
  const r = raw as Record<string, any>
  if (Array.isArray(r.gauges)) {
    for (const g of r.gauges.slice(0, MAX_GAUGES)) {
      const preset = presetOf(g?.key)
      const name = str(g?.name, 40)
      const value = level(g?.value)
      if (value === null || (!preset && !name)) continue
      out.gauges.push({ ...(preset ? { key: preset.key } : {}), name, value, color: HEX.test(g?.color ?? "") ? String(g.color).toLowerCase() : preset?.color ?? "#8a8a8a" })
    }
  } else if (r.gauges && typeof r.gauges === "object") {
    // ancien format : { intensity: 7, … }
    for (const g of GAUGES) {
      const value = g.key in r.gauges ? level(r.gauges[g.key]) : null
      if (value !== null) out.gauges.push({ key: g.key, name: "", value, color: g.color })
    }
  }
  for (const lvl of ["top", "heart", "base"] as NoteLevel[]) {
    const list = Array.isArray(r.notes?.[lvl]) ? r.notes[lvl] : []
    out.notes[lvl] = list
      .map((n: any) => ({ id: str(n?.id, 64), name: str(n?.name, 60), image: str(n?.image, 600), ...(str(n?.description, 1200) ? { description: str(n?.description, 1200) } : {}) }))
      .filter((n: NoteRef) => n.id && n.name && /^https?:\/\//.test(n.image))
      .slice(0, 8)
  }
  const slug = str(r.album_slug, 80)
  out.album_slug = slug || null
  return out
}

export const hasScent = (s: Scent | null | undefined) =>
  !!s && (s.gauges.length > 0 || s.notes.top.length + s.notes.heart.length + s.notes.base.length > 0 || !!s.album_slug)

/** Les modèles de jauges proposés dans l'admin selon le type de produit. */
export const presetsFor = (kind: ScentKind) => GAUGES.filter((g) => (kind === "tea" ? g.kind === "tea" || g.key === "sweetness" || g.key === "freshness" : !g.kind))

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
  description text,
  created_at timestamptz default now()
);
alter table scent_notes add column if not exists description text;
alter table scent_notes enable row level security;`
