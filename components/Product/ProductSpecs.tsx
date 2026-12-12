"use client"

import { useLocale } from "next-intl"
import { hasSpecs, hasTea, MOMENTS, pick, st, THEINE, type Specs } from "@/lib/specs"

const H2 = "mb-4 text-[11px] font-light uppercase tracking-[0.3em] opacity-60"

/* Fiche d'un thé : repères d'infusion, origine, ingrédients, rituel en étapes. */
export default function ProductSpecs({ specs }: { specs: Specs | null | undefined }) {
  const locale = useLocale()
  if (!specs || !hasSpecs(specs)) return null
  const tea = specs.tea
  const dec = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)
  const theine = THEINE.find((x) => x.id === tea.theine)

  const cells: { label: string; value: React.ReactNode }[] = []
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
  if (tea.moments?.length) cells.push({ label: st("moment", locale), value: MOMENTS.filter((m) => tea.moments!.includes(m.id)).map((m) => pick(m.label, locale)).join(" · ") })

  return (
    <div className="space-y-10">
      {hasTea(specs) && cells.length > 0 && (
        <section aria-label={st("brew", locale)}>
          <h2 className={H2}>{st("brew", locale)}</h2>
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

      {specs.content.ritual.length > 0 && (
        <section aria-label={st("ritual", locale)}>
          <h2 className={H2}>{st("ritual", locale)}</h2>
          <ol className="space-y-4">
            {specs.content.ritual.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="font-info w-5 shrink-0 pt-0.5 text-[11px] font-light opacity-45">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[13px] font-light leading-[1.75] opacity-80">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(specs.content.origin || specs.content.ingredients) && (
        <section className="space-y-5">
          {specs.content.origin && (
            <div>
              <h2 className="mb-1.5 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{st("origin", locale)}</h2>
              <p className="text-[13px] font-light leading-[1.75] opacity-80">{specs.content.origin}</p>
            </div>
          )}
          {specs.content.ingredients && (
            <div>
              <h2 className="mb-1.5 text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{st("ingredients", locale)}</h2>
              <p className="whitespace-pre-line text-[13px] font-light leading-[1.75] opacity-80">{specs.content.ingredients}</p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
