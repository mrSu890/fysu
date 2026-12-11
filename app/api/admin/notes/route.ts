import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Bibliothèque de notes olfactives (admin) : une image + un nom.
   GET -> la liste ; POST { op: "create" | "update" | "delete" } */

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status })
const MISSING = "La bibliothèque de notes n'existe pas encore : colle le SQL du profil olfactif dans Supabase (je te l'ai donné dans la conversation)."

export async function GET() {
  let res: { data: any[] | null; error: any } = await supabaseAdmin.from("scent_notes").select("id, name, image_url, description").order("name", { ascending: true })
  // colonne « description » pas encore créée : on affiche quand même la bibliothèque
  const noDesc = !!res.error && /description/.test(res.error.message)
  if (noDesc) res = await supabaseAdmin.from("scent_notes").select("id, name, image_url").order("name", { ascending: true })
  if (res.error) return NextResponse.json({ notes: [], missing: /scent_notes/.test(res.error.message), noDesc: false, error: res.error.message })
  return NextResponse.json({ notes: res.data ?? [], missing: false, noDesc })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  if (body.op === "create") {
    const rows = (Array.isArray(body.notes) ? body.notes : [])
      .map((n: any) => ({ name: String(n?.name ?? "").trim().slice(0, 60), image_url: String(n?.image_url ?? "") }))
      .filter((n: any) => n.name && /^https?:\/\//.test(n.image_url))
      .slice(0, 100)
    if (!rows.length) return fail("Aucune note à ajouter")
    const { data, error } = await supabaseAdmin.from("scent_notes").insert(rows).select("id, name, image_url")
    if (error) return fail(/scent_notes/.test(error.message) ? MISSING : error.message, 500)
    return NextResponse.json({ notes: data })
  }
  if (body.op === "update") {
    if (!body.id) return fail("Note inconnue")
    const patch: Record<string, unknown> = {}
    if (body.name !== undefined) {
      const name = String(body.name ?? "").trim().slice(0, 60)
      if (!name) return fail("Nom obligatoire")
      patch.name = name
    }
    if (body.description !== undefined) patch.description = String(body.description ?? "").trim().slice(0, 1200) || null
    if (body.image_url !== undefined) {
      if (!/^https?:\/\//.test(String(body.image_url))) return fail("Image invalide")
      patch.image_url = String(body.image_url)
    }
    if (!Object.keys(patch).length) return NextResponse.json({ ok: true })
    const { error } = await supabaseAdmin.from("scent_notes").update(patch).eq("id", body.id)
    if (error) return fail(/description/.test(error.message) ? "Pour écrire un texte sur une note, lance d'abord la ligne de SQL affichée en haut de la page Notes olfactives." : error.message, 500)
    return NextResponse.json({ ok: true })
  }
  if (body.op === "delete") {
    if (!body.id) return fail("Note inconnue")
    const { error } = await supabaseAdmin.from("scent_notes").delete().eq("id", body.id)
    if (error) return fail(error.message, 500)
    return NextResponse.json({ ok: true })
  }
  return fail("Action inconnue")
}
