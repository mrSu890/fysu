"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Check, ImagePlus, RefreshCw, Search, Trash2, X } from "lucide-react"
import { AdminButton, EmptyState, PageHeader, Skeleton } from "@/components/Admin/ui/kit"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { uploadStoryFile } from "@/lib/storyUpload"
import { noteNameFromFile, SCENT_SQL } from "@/lib/scent"

type Note = { id: string; name: string; image_url: string; description?: string | null }

/* Bibliothèque de notes : on envoie les images d'un coup (le nom vient du nom du fichier), puis on les choisit
   par image sur la fiche de chaque parfum. Toucher une note ouvre sa fiche : nom, image, texte d'information. */
export default function NotesPage() {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [missing, setMissing] = useState(false)
  const [noDesc, setNoDesc] = useState(false)
  const [q, setQ] = useState("")
  const [busy, setBusy] = useState("")
  const [edit, setEdit] = useState<Note | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const load = useCallback(() => {
    api.get<{ notes: Note[]; missing: boolean; noDesc: boolean }>("/api/admin/notes").then((r) => { setNotes(r.notes); setMissing(r.missing); setNoDesc(r.noDesc) }).catch((e) => notify.error(errorMessage(e)))
  }, [])
  useEffect(load, [load])

  async function add(files: FileList | null) {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"))
    if (!list.length) return
    const done: { name: string; image_url: string }[] = []
    try {
      for (let i = 0; i < list.length; i++) {
        setBusy(`Envoi ${i + 1} / ${list.length}…`)
        done.push({ name: noteNameFromFile(list[i].name), image_url: await uploadStoryFile(list[i], "story-media") })
      }
      setBusy("Enregistrement…")
      await api.post("/api/admin/notes", { op: "create", notes: done })
      notify.success(done.length > 1 ? `${done.length} notes ajoutées` : "Note ajoutée")
      load()
    } catch (e) {
      notify.error(errorMessage(e))
      if (done.length) load()
    } finally {
      setBusy("")
      if (input.current) input.current.value = ""
    }
  }

  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  const shown = useMemo(() => (notes ?? []).filter((n) => norm(n.name).includes(norm(q.trim()))), [notes, q])

  return (
    <>
      <PageHeader title="Notes olfactives" description="Ta bibliothèque d'images de notes (bergamote, vanille, oud…). Touche une note pour changer son nom, son image ou écrire son texte d'information." />
      {(missing || noDesc) && (
        <div className="mb-4 rounded-xl bg-[#fff6e5] p-3 text-sm text-[#7a5200]">
          <p>{missing ? "La bibliothèque n'est pas encore activée" : "Pour écrire un texte sur chaque note"} : lance ce SQL dans Supabase (SQL Editor), puis recharge cette page.</p>
          <pre className="mt-2 select-all overflow-x-auto whitespace-pre-wrap rounded-lg bg-white p-2 text-xs text-[#171717]">{missing ? SCENT_SQL : "alter table scent_notes add column if not exists description text;"}</pre>
        </div>
      )}
      {/* recherche toujours visible : elle reste collée en haut quand on fait défiler */}
      <div className="sticky top-14 z-10 -mx-1 mb-3 flex items-center gap-2 bg-[#f6f4f0]/90 px-1 py-2 backdrop-blur">
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-[#e0dbd3]">
          <Search size={16} className="shrink-0 text-[#9a948a]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={notes?.length ? `Chercher parmi ${notes.length} notes` : "Chercher une note"} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
          {q && <button type="button" aria-label="Effacer la recherche" onClick={() => setQ("")} className="shrink-0 rounded-full p-1 text-[#9a948a]"><X size={15} /></button>}
        </label>
        <AdminButton variant="primary" icon={ImagePlus} onClick={() => input.current?.click()} disabled={!!busy || missing}>{busy || "Ajouter"}</AdminButton>
      </div>
      {!notes ? <Skeleton className="h-40 w-full" /> : notes.length === 0 ? (
        <EmptyState title="Aucune note" description="Envoie plusieurs images d'un coup : le nom de chaque fichier devient le nom de la note, tu pourras le corriger ici." />
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-[#9a948a]">Aucune note ne correspond à « {q} ».</p>
      ) : (
        <div className="grid grid-cols-4 gap-x-2 gap-y-4 pb-24 sm:grid-cols-6 lg:grid-cols-8">
          {shown.map((n) => (
            <button key={n.id} type="button" onClick={() => setEdit(n)} className="min-w-0 text-center">
              <span className="relative block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={n.image_url} alt="" loading="lazy" className="aspect-square w-full rounded-full bg-white object-cover ring-1 ring-[#e9e5df]" />
                {n.description && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#34c759] ring-2 ring-[#f6f4f0]" title="Texte d'information rempli" />}
              </span>
              <span className="mt-1.5 block truncate text-[12px] leading-tight">{n.name}</span>
            </button>
          ))}
        </div>
      )}
      {edit && <NoteEditor note={edit} noDesc={noDesc} onClose={() => setEdit(null)} onSaved={(n) => { setNotes((p) => (p ?? []).map((x) => (x.id === n.id ? n : x))); setEdit(null) }} onDeleted={(id) => { setNotes((p) => (p ?? []).filter((x) => x.id !== id)); setEdit(null) }} />}
    </>
  )
}

function NoteEditor({ note, noDesc, onClose, onSaved, onDeleted }: { note: Note; noDesc: boolean; onClose: () => void; onSaved: (n: Note) => void; onDeleted: (id: string) => void }) {
  const [name, setName] = useState(note.name)
  const [description, setDescription] = useState(note.description ?? "")
  const [image, setImage] = useState(note.image_url)
  const [busy, setBusy] = useState("")
  const file = useRef<HTMLInputElement>(null)

  async function pick(f: File | undefined) {
    if (!f) return
    setBusy("Envoi de l'image…")
    try { setImage(await uploadStoryFile(f, "story-media")) } catch (e) { notify.error(errorMessage(e)) } finally { setBusy(""); if (file.current) file.current.value = "" }
  }
  async function save() {
    if (!name.trim()) return notify.error("Donne un nom à la note")
    setBusy("Enregistrement…")
    try {
      await api.post("/api/admin/notes", { op: "update", id: note.id, name, image_url: image, ...(noDesc ? {} : { description }) })
      notify.success("Note enregistrée")
      onSaved({ ...note, name: name.trim(), image_url: image, description: noDesc ? note.description : description.trim() || null })
    } catch (e) { notify.error(errorMessage(e)) } finally { setBusy("") }
  }
  async function remove() {
    if (!window.confirm(`Supprimer « ${note.name} » de la bibliothèque ?`)) return
    try { await api.post("/api/admin/notes", { op: "delete", id: note.id }); onDeleted(note.id) } catch (e) { notify.error(errorMessage(e)) }
  }

  if (typeof document === "undefined") return null
  return createPortal(
    <div className="fixed left-0 top-0 z-[200] flex w-full flex-col bg-[#faf8f4] text-[#171717]" style={{ height: "100dvh" }}>
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2" style={{ paddingTop: "max(env(safe-area-inset-top), 12px)" }}>
        <button type="button" aria-label="Fermer sans enregistrer" onClick={onClose} className="rounded-full p-2.5 hover:bg-black/5"><X size={20} /></button>
        <span className="flex-1 truncate text-center text-sm font-medium">Note</span>
        <button type="button" onClick={save} disabled={!!busy} className="flex items-center gap-1.5 rounded-full bg-[#171717] px-5 py-2.5 text-sm text-white disabled:opacity-50"><Check size={16} />{busy || "Enregistrer"}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-10">
        <div className="mx-auto max-w-md">
          <div className="flex items-center gap-4 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" className="h-24 w-24 shrink-0 rounded-full bg-white object-cover ring-1 ring-[#e9e5df]" />
            <div>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
              <button type="button" onClick={() => file.current?.click()} disabled={!!busy} className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm ring-1 ring-[#e0dbd3] disabled:opacity-50"><RefreshCw size={15} />Changer l'image</button>
            </div>
          </div>
          <label className="mb-1 block text-xs text-[#7a756d]" htmlFor="note-name">Nom</label>
          <input id="note-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-12 w-full rounded-xl border border-[#e0dbd3] bg-white px-3 text-[16px] outline-none focus:border-[#171717]" />
          <label className="mb-1 mt-5 block text-xs text-[#7a756d]" htmlFor="note-desc">Texte d'information (affiché quand on touche la note sur la fiche du parfum)</label>
          <textarea id="note-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1200} rows={7} disabled={noDesc} placeholder={noDesc ? "Lance d'abord la ligne de SQL affichée sur la page." : "D'où elle vient, ce qu'elle sent, ce qu'elle apporte au parfum…"} className="w-full rounded-xl border border-[#e0dbd3] bg-white p-3 text-[16px] leading-relaxed outline-none focus:border-[#171717] disabled:opacity-50" />
          <p className="mt-1 text-right text-[11px] text-[#9a948a]">{description.length} / 1200</p>
          <button type="button" onClick={remove} className="mt-6 flex items-center gap-2 text-sm text-[#b3261e]"><Trash2 size={15} />Supprimer cette note</button>
        </div>
      </div>
    </div>,
    document.body
  )
}
