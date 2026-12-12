"use client"

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { MOMENTS, THEINE, type Moment, type Specs, type TeaSpecs } from "@/lib/specs"

const INPUT = "h-11 w-full rounded-xl border border-[#e0dbd3] bg-white px-3 text-[16px] outline-none focus:border-[#171717]"
const LABEL = "mb-1 block text-xs text-[#7a756d]"

/* Fiche technique d'un thé : infusion, origine, ingrédients, rituel. Un champ vide n'apparaît pas sur le site. */
export default function SpecsEditor({ value, onChange }: { value: Specs; onChange: (s: Specs) => void }) {
  const tea = value.tea
  const setTea = (p: Partial<Record<keyof TeaSpecs, unknown>>) => onChange({ ...value, tea: { ...tea, ...p } as TeaSpecs })
  const setContent = (p: Partial<Specs["content"]>) => onChange({ ...value, content: { ...value.content, ...p } })
  // champ nombre : on garde ce qui est tapé (même vide), le nettoyage se fait à l'enregistrement
  const n = (k: keyof TeaSpecs) => ({
    value: (tea[k] as number | string | undefined) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setTea({ [k]: e.target.value === "" ? undefined : e.target.value }),
    inputMode: "decimal" as const,
    className: INPUT,
  })
  const ritual = value.content.ritual
  const setStep = (i: number, v: string) => setContent({ ritual: ritual.map((s, j) => (j === i ? v : s)) })
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= ritual.length) return
    const next = [...ritual]
    ;[next[i], next[j]] = [next[j], next[i]]
    setContent({ ritual: next })
  }
  const moments = tea.moments ?? []
  const toggleMoment = (m: Moment) => setTea({ moments: moments.includes(m) ? moments.filter((x) => x !== m) : [...moments, m] })

  return (
    <div className="space-y-6 sm:col-span-2">
      <div>
        <p className="mb-1 text-sm font-medium">Infusion</p>
        <p className="mb-3 text-xs text-[#9a948a]">Les repères affichés sur la fiche. Laisse vide ce que tu ne veux pas montrer.</p>
        <div className="grid grid-cols-2 gap-3">
          <label><span className={LABEL}>Température (°C)</span><input {...n("temp")} placeholder="85" /></label>
          <label><span className={LABEL}>Infusions possibles</span><input {...n("infusions")} placeholder="2" /></label>
          <label><span className={LABEL}>Temps, de (min)</span><input {...n("tmin")} placeholder="3" /></label>
          <label><span className={LABEL}>à (min, facultatif)</span><input {...n("tmax")} placeholder="4" /></label>
          <label><span className={LABEL}>Dose (g par tasse)</span><input {...n("grams")} placeholder="2,5" /></label>
          <label><span className={LABEL}>Eau (ml par tasse)</span><input {...n("ml")} placeholder="200" /></label>
        </div>
        <p className={`${LABEL} mt-4`}>Théine</p>
        <div className="flex flex-wrap gap-2">
          {THEINE.map((t) => (
            <button key={t.id} type="button" onClick={() => setTea({ theine: tea.theine === t.id ? undefined : t.id })} aria-pressed={tea.theine === t.id} className={`rounded-full px-4 py-2.5 text-sm ${tea.theine === t.id ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{t.label.fr}</button>
          ))}
        </div>
        <p className={`${LABEL} mt-4`}>Moment de la journée</p>
        <div className="flex flex-wrap gap-2">
          {MOMENTS.map((m) => (
            <button key={m.id} type="button" onClick={() => toggleMoment(m.id)} aria-pressed={moments.includes(m.id)} className={`rounded-full px-4 py-2.5 text-sm ${moments.includes(m.id) ? "bg-[#171717] text-white" : "bg-white ring-1 ring-[#e0dbd3]"}`}>{m.label.fr}</button>
          ))}
        </div>
      </div>

      <div>
        <label className={LABEL} htmlFor="tea-origin">Origine (région, jardin, récolte)</label>
        <input id="tea-origin" value={value.content.origin} onChange={(e) => setContent({ origin: e.target.value })} maxLength={200} placeholder="Uji, Japon · récolte de printemps" className={INPUT} />
        <label className={`${LABEL} mt-4`} htmlFor="tea-ing">Ingrédients (liste complète, allergènes compris)</label>
        <textarea id="tea-ing" value={value.content.ingredients} onChange={(e) => setContent({ ingredients: e.target.value })} maxLength={1500} rows={3} placeholder="Thé vert, écorces de yuzu, fleurs de bleuet" className="w-full rounded-xl border border-[#e0dbd3] bg-white p-3 text-[16px] leading-relaxed outline-none focus:border-[#171717]" />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Rituel</p>
        <p className="mb-3 text-xs text-[#9a948a]">Les gestes, dans l'ordre, en phrases courtes. Ils s'affichent numérotés sur la fiche.</p>
        <div className="space-y-2">
          {ritual.map((s, i) => (
            <div key={i} className="flex items-start gap-2 rounded-2xl border border-[#e9e5df] bg-white p-2">
              <span className="mt-2.5 w-6 shrink-0 text-center text-sm tabular-nums text-[#9a948a]">{i + 1}</span>
              <textarea value={s} onChange={(e) => setStep(i, e.target.value)} maxLength={400} rows={2} aria-label={`Étape ${i + 1}`} className="min-w-0 flex-1 rounded-lg bg-[#f5f2ec] p-2 text-[16px] leading-snug outline-none" />
              <span className="flex shrink-0 flex-col">
                <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full p-1.5 text-[#7a756d] disabled:opacity-25"><ArrowUp size={14} /></button>
                <button type="button" aria-label="Descendre" disabled={i === ritual.length - 1} onClick={() => move(i, 1)} className="rounded-full p-1.5 text-[#7a756d] disabled:opacity-25"><ArrowDown size={14} /></button>
              </span>
              <button type="button" aria-label={`Retirer l'étape ${i + 1}`} onClick={() => setContent({ ritual: ritual.filter((_, j) => j !== i) })} className="mt-1 shrink-0 rounded-full p-2 text-[#b3261e]"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        {ritual.length < 8 && (
          <button type="button" onClick={() => setContent({ ritual: [...ritual, ""] })} className="mt-3 flex items-center gap-1.5 rounded-full bg-[#171717] px-4 py-2.5 text-sm text-white"><Plus size={15} />Ajouter une étape</button>
        )}
      </div>
    </div>
  )
}
