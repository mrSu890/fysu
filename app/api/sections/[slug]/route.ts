import { localize } from "@/lib/translate"
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { RAYONS } from "@/lib/rayons";
import { loadRayons, placeProducts } from "@/lib/rayonsServer";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
    const { slug } = await context.params;

  // 1️⃣ Récupérer section
  const { data: section, error: sectionError } = await supabaseAdmin
    .from("sections")
    .select("id, title")
    .eq("slug", slug)
    .single();

  if (sectionError || !section) {
    return NextResponse.json({ error: "Section not found" }, { status: 404 });
  }

  // 2️⃣ Récupérer les product_ids
  const { data: links, error: linksError } = await supabaseAdmin
    .from("section_products")
    .select("product_id")
    .eq("section_id", section.id)
    .order("display_order", { ascending: true });

  if (linksError) {
    return NextResponse.json({ error: linksError.message }, { status: 500 });
  }

  const productIds = links?.map((l) => l.product_id) ?? [];

  if (productIds.length === 0) {
    return NextResponse.json({
      title: section.title,
      products: [],
    });
  }

  // Récupérer produits
  const { data: products, error: productsError } = await supabaseAdmin
    .from("products")
    .select(`
      id,
      name,
      slug,
      price,
      product_type,
      specs,
      availability,
      release_date,
      product_sizes (
        stock,
        is_active
      ),
      categories (
        name
      ),
      product_images (*),
      product_colors!product_colors_product_id_fkey (*)
    `)
    .in("id", productIds)
    .eq("is_hidden", false);

  if (productsError) {
    return NextResponse.json({ error: productsError.message }, { status: 500 });
  }

  // ordre choisi dans l'admin, puis les rayons du nouveau FYSU : FY'grances, Kiban, Clothing
  const order = new Map(productIds.map((id, i) => [Number(id), i]));
  const settings = await loadRayons();
  const placed = await placeProducts((products ?? []) as any[], settings).catch(() => new Map<number, string[]>());
  const rayonRank = (p: any) => {
    const first = placed.get(Number(p.id))?.[0];
    const rayon = settings.sections.find((s) => s.id === first)?.rayon;
    const i = RAYONS.findIndex((r) => r.id === rayon);
    return i < 0 ? RAYONS.length : i;
  };
  const sorted = [...(products ?? [])].sort(
    (a: any, b: any) => rayonRank(a) - rayonRank(b) || (order.get(Number(a.id)) ?? 0) - (order.get(Number(b.id)) ?? 0)
  );

  const formattedProducts = sorted.map(({ specs, ...product }: any) => ({
    ...product,
    category: product?.categories?.name ?? null,
    main_image: product?.product_images?.[0]?.url ?? null,
  }));

  return NextResponse.json(
    await localize({
      title: section.title,
      products: formattedProducts,
    })
  );
}
