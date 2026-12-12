import { NextResponse } from "next/server"
import { localize } from "@/lib/translate"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { rayonPage } from "@/lib/rayonsServer"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* ====================================================================
   PAGE FY'GRANCES (public) = le rayon FY'grances « Tout voir »
   - la page « fygrances » (image du haut, si aucune image n'est mise dans Rayons & rubriques)
   - ses rubriques (Parfums, Thés, Soins, Maison, Coffrets… réglées dans Admin > Rayons & rubriques) et leurs produits
   ==================================================================== */

export async function GET() {
  const [{ data: page }, rayon] = await Promise.all([
    supabaseAdmin.from("pages").select("*").eq("slug", "fygrances").eq("visible", true).maybeSingle(),
    rayonPage("fygrances"),
  ])
  return NextResponse.json(await localize({ page: page ?? null, ...rayon }))
}
