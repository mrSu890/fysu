/* Le panier voyage dans les « metadata » de Stripe, où chaque valeur est limitée à 500 caractères.
   Un panier long (ou un set avec ses produits choisis) est donc découpé en plusieurs morceaux :
   cart, cart_1, cart_2… et recollé à l'arrivée (webhook). */

const CHUNK = 480

export function packCart(cart: unknown): Record<string, string> {
  const json = JSON.stringify(cart)
  const out: Record<string, string> = { cart: json.slice(0, CHUNK) }
  for (let i = 1; i * CHUNK < json.length && i < 20; i++) out[`cart_${i}`] = json.slice(i * CHUNK, (i + 1) * CHUNK)
  return out
}

export function unpackCart(metadata: Record<string, string | null | undefined> | null | undefined): string {
  if (!metadata?.cart) return ""
  let json = metadata.cart
  for (let i = 1; metadata[`cart_${i}`]; i++) json += metadata[`cart_${i}`]
  return json
}
