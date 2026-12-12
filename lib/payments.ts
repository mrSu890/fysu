import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAvailabilityId, isBuyable } from "@/lib/availability";
import { cleanSpecs, priceFor, unpackChoice } from "@/lib/specs";

type RawCartItem = {
  id?: number;
  quantity?: number;
  selectedSizeId?: string;
};

type CheckoutProductRow = {
  id: number;
  name: string;
  price: number;
  // fiche technique : contient les prix par format (specs.prices)
  specs?: unknown;
  availability: string | null;
  product_sizes: {
    id: string;
    size: string;
    stock: number;
    is_active: boolean;
    color_id: string | null;
  }[];
};

export type ValidatedCheckoutItem = {
  productId: number;
  productName: string;
  unitAmount: number;
  quantity: number;
  sizeId: string;
  sizeLabel: string;
};

export async function validateCheckoutCart(cart: unknown): Promise<{
  ok: true;
  items: ValidatedCheckoutItem[];
} | {
  ok: false;
  status: number;
  error: string;
}> {
  if (!Array.isArray(cart) || cart.length === 0) {
    return { ok: false, status: 400, error: "Cart is empty" };
  }

  const rawItems = cart as RawCartItem[];

  const normalized = rawItems.map((item) => {
    // un set composé porte ses choix dans l'identifiant du format : « <format>|12-45-78 »
    const { sizeId, ids } = unpackChoice(typeof item?.selectedSizeId === "string" ? item.selectedSizeId : "");
    return { productId: Number(item?.id), quantity: Number(item?.quantity), sizeId, choices: ids };
  });

  const hasInvalidInput = normalized.some(
    (item) =>
      !Number.isInteger(item.productId) ||
      item.productId <= 0 ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 20 ||
      !item.sizeId
  );

  if (hasInvalidInput) {
    return { ok: false, status: 400, error: "Invalid cart payload" };
  }

  const productIds = Array.from(new Set(normalized.map((item) => item.productId)));

  const fields = (withSpecs: boolean) => `
      id,
      name,
      price,${withSpecs ? "\n      specs," : ""}
      availability,
      product_sizes (
        id,
        size,
        stock,
        is_active,
        color_id
      )
    `;
  let { data, error }: { data: unknown[] | null; error: { message: string } | null } = await supabaseAdmin
    .from("products")
    .select(fields(true))
    .in("id", productIds);
  // colonne « specs » absente (SQL pas encore lancé) : le paiement continue avec le prix du produit
  if (error && /specs/.test(error.message)) {
    ({ data, error } = await supabaseAdmin.from("products").select(fields(false)).in("id", productIds));
  }

  if (error) {
    console.error("Checkout product validation error:", error);
    return { ok: false, status: 500, error: "Unable to validate cart" };
  }

  // Couleurs des produits du panier (pour afficher "Produit – Couleur" sur la page de paiement)
  const { data: colorRows } = await supabaseAdmin
    .from("product_colors")
    .select("id, product_id, name")
    .in("product_id", productIds);

  const colorNames = new Map<string, string>();
  const colorCount = new Map<number, number>();
  for (const c of (colorRows ?? []) as { id: string; product_id: number; name: string }[]) {
    colorNames.set(c.id, c.name);
    colorCount.set(c.product_id, (colorCount.get(c.product_id) ?? 0) + 1);
  }

  const products = new Map<number, CheckoutProductRow>(
    ((data ?? []) as CheckoutProductRow[]).map((product) => [product.id, product])
  );

  const validatedItems: ValidatedCheckoutItem[] = [];

  for (const item of normalized) {
    const product = products.get(item.productId);

    if (!product) {
      return { ok: false, status: 400, error: "A product in your cart no longer exists" };
    }

    // Produit "me prévenir", "devis", "à venir" ou "épuisé" : pas d'achat possible
    const mode = isAvailabilityId(product.availability) ? product.availability : "available";
    if (!isBuyable(mode)) {
      return { ok: false, status: 400, error: `${product.name} is not available for purchase` };
    }

    const size = product.product_sizes?.find((entry) => entry.id === item.sizeId);

    if (!size) {
      return { ok: false, status: 400, error: `Size unavailable for ${product.name}` };
    }

    if (!size.is_active) {
      return { ok: false, status: 400, error: `Size ${size.size} is no longer available for ${product.name}` };
    }

    if (size.stock < item.quantity) {
      return { ok: false, status: 400, error: `Only ${size.stock} left for ${product.name} (${size.size})` };
    }

    // Set « N au choix » : les produits choisis sont revérifiés ici (bonne quantité, tous dans la liste du set, tous en vente)
    let choiceLabel = "";
    const set = cleanSpecs(product.specs).set;
    if (set.mode === "pick" && set.items.length + set.custom.length > 0) {
      // le même élément peut être pris plusieurs fois : on compte les exemplaires
      const unique = Array.from(new Set(item.choices));
      const allowed = new Set<number>([...set.items, ...set.custom.map((c) => c.key)]);
      if (item.choices.length !== set.count || unique.some((id) => !allowed.has(id))) {
        return { ok: false, status: 400, error: `Choose ${set.count} items for ${product.name}` };
      }
      // produits du site : ils doivent toujours exister et être en vente ; éléments hors catalogue : leur nom vient du set
      const productIds = unique.filter((id) => id > 0);
      const names = new Map<number, string>(set.custom.map((c) => [c.key, c.detail ? `${c.name} ${c.detail}` : c.name]));
      if (productIds.length) {
        const { data: chosen } = await supabaseAdmin.from("products").select("id, name, is_hidden").in("id", productIds);
        // le format du produit dans le set (ex. « 10 ml ») suit son nom dans la commande
        for (const c of (chosen ?? []) as { id: number; name: string; is_hidden: boolean | null }[]) {
          const detail = set.details[String(c.id)];
          if (!c.is_hidden) names.set(Number(c.id), detail ? `${c.name} ${detail}` : c.name);
        }
      }
      if (unique.some((id) => !names.has(id))) {
        return { ok: false, status: 400, error: `An item chosen for ${product.name} is no longer available` };
      }
      // le choix suit la commande partout (Stripe, commande, mails) à côté du format
      const times = (id: number) => item.choices.filter((x) => x === id).length;
      choiceLabel = ` · ${unique.map((id) => (times(id) > 1 ? `${names.get(id)} × ${times(id)}` : names.get(id))).join(", ")}`.slice(0, 110);
    }

    // On ajoute la couleur au nom seulement si le produit en a plusieurs
    const colorName = size.color_id ? colorNames.get(size.color_id) : undefined;
    // un format (parfum 10 ml…) porte le même nom que sa ligne de stock : on ne l'écrit pas deux fois
    const showColor = !!colorName && (colorCount.get(product.id) ?? 0) > 1 && colorName.trim().toLowerCase() !== size.size.trim().toLowerCase();

    validatedItems.push({
      productId: product.id,
      productName: showColor ? `${product.name} – ${colorName}` : product.name,
      // prix du format choisi (ou prix du produit) : jamais le prix envoyé par le navigateur
      unitAmount: Math.round(priceFor(product, size.size) * 100),
      quantity: item.quantity,
      sizeId: size.id,
      sizeLabel: `${size.size}${choiceLabel}`,
    });
  }

  return {
    ok: true,
    items: validatedItems,
  };
}
