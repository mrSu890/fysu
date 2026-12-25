/* ====================================================================
   LA BOUTIQUE 3D SE CHARGE AVANT QU'ON Y ENTRE (voir public/boutique/reserve.js)
   - à l'entrée du site, pendant que la personne choisit : tout
   - si elle choisit le site : seulement l'essentiel (l'entrée, le comptoir, les parfums), le reste s'arrête
   - quand elle ouvre le menu du site : l'essentiel
   Rien n'est chargé d'avance avec l'économie de données ou une connexion très lente.
   ==================================================================== */

type Reserve = { avance: (tout: boolean, o?: { code?: boolean }) => Promise<void>; alleger: () => void }

let mod: Promise<Reserve | null> | null = null
const reserve = () => {
  const url = "/boutique/reserve.js"
  return (mod ??= (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url) as Promise<Reserve>).catch(() => null))
}

let state: "none" | "core" | "all" = "none"

export function boutiqueAhead(what: "all" | "core") {
  if (typeof window === "undefined" || state === "all" || state === what) return
  state = what
  reserve().then((r) => r?.avance(what === "all", { code: true }))
}

export function boutiqueLighten() {
  if (state !== "all") return
  state = "core"
  reserve().then((r) => r?.alleger())
}
