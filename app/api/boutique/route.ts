import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { localize } from "@/lib/translate"
import { internalRequest, readRoute } from "@/lib/serverData"
import { GET as getProductRoute } from "@/app/api/products/[slug]/route"
import { registerExtraCopy } from "@/lib/extraCopy"
import { formatReleaseDate, getAvailabilityCopy } from "@/lib/availability"
import { getTypeCopy } from "@/lib/productTypes"
import { gaugeLabel, t as scentT, type Gauge } from "@/lib/scent"
import { cleanSpecs, MOMENTS, pick, SKINS, st, THEINE, ZONES } from "@/lib/specs"
import { FREE_SHIPPING_FROM_CENTS } from "@/lib/shipping"
import { hasShopCopy, shopCopy } from "@/lib/boutiqueCopy"
import { isBoutiqueKey } from "@/lib/boutiqueKeys"
import { addRequest, loadBoutique } from "@/lib/boutique"
import { locales } from "@/i18n/routing"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* ====================================================================
   BOUTIQUE 3D (public)
   GET             : les textes dans la langue du visiteur + les vrais produits (prix, stock, disponibilité)
   GET ?fiche=slug : le contenu de la fiche d'un produit, prêt à afficher dans la boutique
   POST            : « me prévenir » pour un objet qui n'a pas encore de fiche sur le site
   ==================================================================== */

async function visitorLocale() {
  const raw = (await cookies()).get("NEXT_LOCALE")?.value ?? "en"
  const locale = (locales as readonly string[]).includes(raw) ? raw : "en"
  try {
    registerExtraCopy(locale, (await import(`@/messages/${locale}.json`)).default)
  } catch {}
  return locale
}

type Block =
  | { kind: "text"; title?: string; text: string; lead?: boolean }
  | { kind: "notes"; title: string; rows: { label: string; notes: { name: string; image: string }[] }[] }
  | { kind: "gauges"; title: string; rows: { label: string; value: number }[] }
  | { kind: "rows"; title: string; rows: { label: string; value: string }[] }
  | { kind: "steps"; title: string; steps: string[] }

async function sheet(slug: string, locale: string) {
  const p = await readRoute<Record<string, any>>(() =>
    getProductRoute(internalRequest(`/api/products/${slug}`), { params: Promise.resolve({ slug }) })
  )
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const clean = (v: unknown) => String(v ?? "").replace(/\\n/g, "\n").trim()
  const blocks: Block[] = []
  const text = (title: string | undefined, v: unknown, lead = false) => {
    const s = clean(v)
    if (s) blocks.push({ kind: "text", ...(title ? { title } : {}), text: s, ...(lead ? { lead } : {}) })
  }
  const messages = ((await import(`@/messages/${locale}.json`).catch(() => import("@/messages/en.json"))) as any).default?.Product ?? {}
  const type = getTypeCopy(p.product_type, locale)

  text(undefined, p.evocation, true)
  text(undefined, p.description)

  // notes et jauges
  const n = p.scent?.notes
  if (n) {
    const groups = (["top", "heart", "base"] as const).filter((k) => n[k]?.length)
    const simple = ["incense", "home"].includes(p.product_type) || groups.length === 1
    if (groups.length)
      blocks.push({
        kind: "notes",
        title: scentT(p.product_type === "tea" ? "aromas" : "notes", locale),
        rows: groups.map((k) => ({ label: simple ? "" : scentT(k, locale), notes: n[k].map((x: any) => ({ name: x.name, image: x.image })) })),
      })
  }
  const gauges = ((p.scent?.gauges ?? []) as Gauge[]).map((g) => ({ label: gaugeLabel(g, locale), value: g.value })).filter((g) => g.label)
  if (gauges.length) blocks.push({ kind: "gauges", title: scentT(p.product_type === "tea" ? "tasting" : "profile", locale), rows: gauges })

  // fiche technique : mêmes repères que sur la page produit
  const s = cleanSpecs(p.specs)
  const dec = (x: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(x)
  const rows: { label: string; value: string }[] = []
  const row = (label: string, value: string | undefined | false) => value && rows.push({ label, value })
  const moments = (list?: string[]) => MOMENTS.filter((m) => list?.includes(m.id)).map((m) => pick(m.label, locale)).join(", ")
  if (p.product_type === "tea") {
    const tea = s.tea
    row(st("temp", locale), tea.temp !== undefined && `${tea.temp} °C`)
    row(st("time", locale), tea.tmin !== undefined && `${dec(tea.tmin)}${tea.tmax !== undefined ? `–${dec(tea.tmax)}` : ""} ${st("min", locale)}`)
    row(st("dose", locale), tea.grams !== undefined && `${dec(tea.grams)} g${tea.ml !== undefined ? ` / ${tea.ml} ml` : ""}`)
    row(st("infusions", locale), tea.infusions !== undefined && String(tea.infusions))
    const th = THEINE.find((x) => x.id === tea.theine)
    row(st("theine", locale), th && pick(th.label, locale))
    row(st("moment", locale), moments(tea.moments))
    if (rows.length) blocks.push({ kind: "rows", title: st("brew", locale), rows })
  } else if (p.product_type === "skincare") {
    row(st("skin", locale), SKINS.filter((x) => s.care.skin?.includes(x.id)).map((x) => pick(x.label, locale)).join(", "))
    row(st("zone", locale), ZONES.filter((x) => s.care.zones?.includes(x.id)).map((x) => pick(x.label, locale)).join(", "))
    row(st("texture", locale), s.content.texture)
    row(st("moment", locale), moments(s.care.moments))
    row(st("pao", locale), s.care.pao !== undefined && `${s.care.pao} ${st("months", locale)}`)
    if (rows.length) blocks.push({ kind: "rows", title: st("care", locale), rows })
  }
  if (s.content.ritual.length) blocks.push({ kind: "steps", title: st("ritual", locale), steps: s.content.ritual })
  if (p.product_type !== "skincare") {
    text(st("origin", locale), s.content.origin)
    text(st(p.product_type === "tea" ? "ingredients" : "composition", locale), s.content.ingredients)
    text(st("safety", locale), s.content.safety)
  }

  // contenu d'un coffret
  if (p.set_items?.length)
    blocks.push({ kind: "rows", title: st("inSet", locale), rows: p.set_items.map((i: any) => ({ label: i.name, value: i.detail || "" })) })

  text(type.details ?? messages.details, p.details)
  if (type.sizeFit !== false) text(type.sizeFit ?? messages.sizeFit, p.size_fit)
  if (type.care !== false) text(type.care ?? messages.careInstructions, p.care_instructions)
  text(messages.shipping, p.shipping)

  return NextResponse.json({ blocks }, { headers: { "Cache-Control": "private, max-age=60" } })
}

export async function GET(req: Request) {
  const locale = await visitorLocale()
  const slug = new URL(req.url).searchParams.get("fiche")
  if (slug) return sheet(slug, locale)

  const a = getAvailabilityCopy(locale)
  const base = shopCopy(locale)
  // langues sans texte écrit à la main : la traduction automatique du site (gardée en base)
  const content = hasShopCopy(locale) ? base : ((await localize({ content: base }).catch(() => ({ content: base }))) as { content: typeof base }).content
  const { items } = await loadBoutique().catch((e) => {
    console.error("boutique:", e)
    return { items: {} as Awaited<ReturnType<typeof loadBoutique>>["items"] }
  })

  const products = Object.fromEntries(
    Object.entries(items).map(([k, i]) => {
      const date = formatReleaseDate(i.release, locale)
      const status =
        i.mode === "preorder" ? (date ? a.expected.replace("{date}", date) : a.badgePreorder)
        : i.mode === "coming_soon" ? (date ? a.availableOn.replace("{date}", date) : a.comingSoon)
        : i.mode === "sold_out" ? a.soldOut
        : ""
      return [k, { ...i, status }]
    })
  )
  return NextResponse.json(
    {
      locale,
      text: content,
      form: { email: a.emailLabel, name: a.nameLabel, message: a.messageLabel, placeholder: a.messagePlaceholder, send: a.send, thanks: a.thanksNotify, thanksQuote: a.thanksQuote, invalid: a.invalidEmail, required: a.messageRequired, error: a.error, from: st("from", locale) },
      freeFrom: FREE_SHIPPING_FROM_CENTS / 100,
      products,
    },
    { headers: { "Cache-Control": "private, max-age=20" } }
  )
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  // piège anti-robots : ce champ caché doit rester vide
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true })
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!isBoutiqueKey(body.key)) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) return NextResponse.json({ error: "Invalid email" }, { status: 400 })
  const ok = await addRequest({
    key: body.key,
    email,
    message: typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "",
    locale: await visitorLocale(),
    at: new Date().toISOString(),
  })
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Unable to save" }, { status: 500 })
}
