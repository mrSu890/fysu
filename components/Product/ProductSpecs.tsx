"use client"

import { useLocale } from "next-intl"
import { hasSpecs, MOMENTS, pick, SKINS, st, THEINE, ZONES, type Moment, type Specs } from "@/lib/specs"

const H2 = "mb-4 text-[11px] font-light uppercase tracking-[0.3em] opacity-60"
const H3 = "mb-1.5 text-[11px] font-light uppercase tracking-[0.3em] opacity-60"
const BODY = "text-[13px] font-light leading-[1.75] opacity-80"

export type SpecsType = "tea" | "skincare" | "incense"

/* Fiche technique sur la page d'un produit : repères (infusion, soin ou combustion), rituel en étapes,
   origine, ingrédients ou composition, précautions. Rien ne s'affiche pour un champ vide. */
export default function ProductSpecs({ specs, type }: { specs: Specs | null | undefined; type: SpecsType }) {
  const locale = useLocale()
  if (!specs || !hasSpecs(specs)) return null
  const dec = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)
  const moments = (list?: Moment[]) => MOMENTS.filter((m) => list?.includes(m.id)).map((m) => pick(m.label, locale)).join(" · ")

  const cells: { label: string; value: React.ReactNode }[] = []
  let title = ""

  if (type === "tea") {
    const tea = specs.tea
    title = st("brew", locale)
    const theine = THEINE.find((x) => x.id === tea.theine)
    if (tea.temp !== undefined) cells.push({ label: st("temp", locale), value: `${tea.temp} °C` })
    if (tea.tmin !== undefined) cells.push({ label: st("time", locale), value: `${dec(tea.tmin)}${tea.tmax !== undefined ? `–${dec(tea.tmax)}` : ""} ${st("min", locale)}` })
    if (tea.grams !== undefined) cells.push({ label: st("dose", locale), value: `${dec(tea.grams)} g${tea.ml !== undefined ? ` / ${tea.ml} ml` : ""}` })
    if (tea.infusions !== undefined) cells.push({ label: st("infusions", locale), value: `× ${tea.infusions}` })
    if (theine)
      cells.push({
        label: st("theine", locale),
        value: (
          <span className="flex items-center gap-2">
            <span className="flex gap-1" aria-hidden>
              {[1, 2, 3].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: "currentColor", opacity: i <= theine.level ? 0.9 : 0.18 }} />)}
            </span>
            {pick(theine.label, locale)}
          </span>
        ),
      })
    if (tea.moments?.length) cells.push({ label: st("moment", locale), value: moments(tea.moments) })
  }

  if (type === "skincare") {
    const c = specs.care
    title = st("care", locale)
    if (c.skin?.length) cells.push({ label: st("skin", locale), value: SKINS.filter((x) => c.skin!.includes(x.id)).map((x) => pick(x.label, locale)).join(" · ") })
    if (c.zones?.length) cells.push({ label: st("zone", locale), value: ZONES.filter((x) => c.zones!.includes(x.id)).map((x) => pick(x.label, locale)).join(" · ") })
    if (specs.content.texture) cells.push({ label: st("texture", locale), value: specs.content.texture })
    if (c.moments?.length) cells.push({ label: st("moment", locale), value: moments(c.moments) })
    if (c.pao !== undefined) cells.push({ label: st("pao", locale), value: `${c.pao} ${st("months", locale)}` })
  }

  if (type === "incense") {
    const b = specs.burn
    title = st("burn", locale)
    if (b.time !== undefined) cells.push({ label: st("burnTime", locale), value: `${b.time} ${st(b.unit === "h" ? "hour" : "min", locale)}${b.pieces && b.pieces > 1 ? ` ${st("perPiece", locale)}` : ""}` })
    if (b.pieces !== undefined) cells.push({ label: st("pieces", locale), value: `${b.pieces} ${st("pcs", locale)}` })
    if (b.moments?.length) cells.push({ label: st("moment", locale), value: moments(b.moments) })
  }

  // les soins gardent leurs ingrédients et leur mode d'emploi dans les rubriques dépliables de la fiche
  const showText = type !== "skincare"
  const { origin, ingredients, safety, ritual } = specs.content
  if (cells.length === 0 && !origin && !(showText && (ingredients || safety || ritual.length))) return null

  return (
    <div className="space-y-10">
      {cells.length > 0 && (
        <section aria-label={title}>
          <h2 className={H2}>{title}</h2>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
            {cells.map((c) => (
              <div key={c.label} className="border-t border-foreground/15 pt-3">
                <dt className="font-info text-[10px] font-light uppercase tracking-[0.16em] opacity-55">{c.label}</dt>
                <dd className="mt-1.5 text-[15px] font-light tracking-tight">{c.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {showText && ritual.length > 0 && (
        <section aria-label={st("ritual", locale)}>
          <h2 className={H2}>{st("ritual", locale)}</h2>
          <ol className="space-y-4">
            {ritual.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="font-info w-5 shrink-0 pt-0.5 text-[11px] font-light opacity-45">{String(i + 1).padStart(2, "0")}</span>
                <span className={BODY}>{s}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(origin || (showText && (ingredients || safety))) && (
        <section className="space-y-5">
          {origin && (
            <div>
              <h2 className={H3}>{st("origin", locale)}</h2>
              <p className={BODY}>{origin}</p>
            </div>
          )}
          {showText && ingredients && (
            <div>
              <h2 className={H3}>{st(type === "tea" ? "ingredients" : "composition", locale)}</h2>
              <p className={`whitespace-pre-line ${BODY}`}>{ingredients}</p>
            </div>
          )}
          {showText && safety && (
            <div>
              <h2 className={H3}>{st("safety", locale)}</h2>
              <p className={`whitespace-pre-line ${BODY}`}>{safety}</p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
