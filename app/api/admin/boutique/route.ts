import { NextResponse } from "next/server"
import { loadBoutique, loadRequests, moveRequests, saveLinks } from "@/lib/boutique"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Boutique 3D : relier chaque objet à un produit (réservé aux admins par le middleware) */

async function state() {
  const [{ links, auto, items, products }, requests] = await Promise.all([loadBoutique(), loadRequests()])
  return {
    links,
    auto,
    linked: Object.fromEntries(Object.entries(items).map(([k, i]) => [k, { id: i.id, name: i.name, slug: i.slug, price: i.price, mode: i.mode, image: i.image }])),
    products: products.map((p) => ({ id: Number(p.id), name: p.name, type: p.product_type ?? "" })).sort((a, b) => String(a.name).localeCompare(String(b.name), "fr")),
    requests,
  }
}

export async function GET() {
  try {
    return NextResponse.json(await state())
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Lecture impossible" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body.links !== "object") return NextResponse.json({ error: "Requête invalide" }, { status: 400 })
  const { error } = await saveLinks(body.links)
  if (error) return NextResponse.json({ error: "Enregistrement impossible (" + error + ")" }, { status: 500 })
  const moved = await loadBoutique().then((b) => moveRequests(b.items)).catch(() => 0)
  return NextResponse.json({ ...(await state()), moved })
}
