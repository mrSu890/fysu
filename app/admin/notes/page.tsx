"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ImagePlus, Search, Trash2 } from "lucide-react"
import { AdminButton, EmptyState, PageHeader, Skeleton } from "@/components/Admin/ui/kit"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { uploadStoryFile } from "@/lib/storyUpload"
import { noteNameFromFile, SCENT_SQL } from "@/lib/scent"

type Note = { id: string; name: string; image_url: string }

/* Bibliothèque de notes : on envoie les images d'un coup (le nom vient du nom du fichier), puis on les choisit
   par image sur la fiche de chaque parfum. */
export default function NotesPage() {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [missing, setMissing] = useState(false)
  const [q, setQ] = useState("")
  const [busy, setBusy] = useState("")
  const input = useRef<HTMLInputElement>(null)

  const load = useCallback(() => {
    api.get<{ notes: Note[]; missing: boolean }>("/api/admin/notes").then((r) => { setNotes(r.notes); setMissing(r.missing) }).catch((e) => notify.error(errorMessage(e)))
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

  async function rename(n: Note, name: string) {
    const v = name.trim()
    if (!v || v === n.name) return
    try { await api.post("/api/admin/notes", { op: "rename", id: n.id, name: v }); setNotes((p) => (p ?? []).map((x) => (x.id === n.id ? { ...x, name: v } : x))) } catch (e) { notify.error(errorMessage(e)) }
  }
  async function remove(n: Note) {
    if (!window.confirm(`Supprimer « ${n.name} » de la bibliothèque ? Elle restera affichée sur les fiches où elle est déjà choisie.`)) return
    try { await api.post("/api/admin/notes", { op: "delete", id: n.id }); setNotes((p) => (p ?? []).filter((x) => x.id !== n.id)) } catch (e) { notify.error(errorMessage(e)) }
  }

  const shown = useMemo(() => (notes ?? []).filter((n) => n.name.toLowerCase().includes(q.trim().toLowerCase())), [notes, q])

  return (
    <>
      <PageHeader title="Notes olfactives" description="Ta bibliothèque d'images de notes (bergamote, vanille, oud…). Ensuite, sur la fiche d'un parfum, tu touches les images pour les choisir." />
      {missing && (
        <div className="mb-4 rounded-xl bg-[#fff6e5] p-3 text-sm text-[#7a5200]">
          <p>La bibliothèque n'est pas encore activée : lance ce SQL dans Supabase (SQL Editor), puis recharge cette page.</p>
          <pre className="mt-2 select-all overflow-x-auto whitespace-pre-wrap rounded-lg bg-white p-2 text-xs text-[#171717]">{SCENT_SQL}</pre>
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
        <AdminButton variant="primary" icon={ImagePlus} onClick={() => input.current?.click()} disabled={!!busy || missing}>{busy || "Ajouter des images"}</AdminButton>
        <label className="flex h-11 flex-1 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-[#e0dbd3] sm:max-w-xs">
          <Search size={16} className="text-[#9a948a]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une note" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
        </label>
      </div>
      {!notes ? <Skeleton className="h-40 w-full" /> : notes.length === 0 ? (
        <EmptyState title="Aucune note" description="Envoie plusieurs images d'un coup : le nom de chaque fichier devient le nom de la note, tu pourras le corriger ici." />
      ) : (
        <div className="grid grid-cols-2 gap-3 pb-24 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((n) => (
            <div key={n.id} className="overflow-hidden rounded-3xl border border-[#e9e5df] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={n.image_url} alt={n.name} className="aspect-square w-full object-cover" />
              <div className="flex items-center gap-1 p-2">
                <input defaultValue={n.name} onBlur={(e) => rename(n, e.target.value)} aria-label="Nom de la note" className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-[16px] outline-none focus:bg-[#f5f2ec]" />
                <button type="button" aria-label="Supprimer" onClick={() => remove(n)} className="rounded-full p-2 text-[#9a948a] hover:bg-[#f5f2ec]"><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
