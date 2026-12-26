"use client"

import { usePathname, useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { useLocale } from "next-intl"
import { isHome, smartBack } from "@/lib/nav"

/* ====================================================================
   FLÈCHE « RETOUR »
   Petite pastille en verre sous la barre de navigation, en haut à gauche de la page
   (elle défile avec la page, elle ne gêne donc pas). Absente de la page d'accueil,
   de l'admin et des pages sans navigation.
   Si le visiteur est arrivé directement sur cette page, la flèche le ramène à la page parente (lib/nav.ts).
   Le retour en glissant est dans components/SwipeBack.tsx.
   ==================================================================== */

const LABEL: Record<string, string> = { fr: "Retour", en: "Back" }

// les pages musique et jeux ont déjà leurs propres boutons de retour
const HIDDEN = [/^\/admin/, /^\/password/, /^\/success/, /^\/auth/, /^\/music/, /^\/games/]

export default function BackButton() {
  const pathname = usePathname() ?? "/"
  const router = useRouter()
  const locale = useLocale()

  if (isHome(pathname) || HIDDEN.some((r) => r.test(pathname))) return null

  const label = LABEL[locale] ?? LABEL.en

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-back-button
      data-ink-root
      // même retour que le glissement : l'historique du site s'il existe, sinon la page parente
      onClick={() => smartBack(router, pathname)}
      data-fab
      className="absolute left-4 top-[calc(62px+env(safe-area-inset-top))] z-[35] flex h-8 w-8 cursor-pointer items-center justify-center transition before:absolute before:-inset-1.5 before:content-[''] active:scale-90 sm:left-10"
      style={{ color: "var(--foreground)", opacity: 0.85, filter: "drop-shadow(0 0 2px color-mix(in srgb, var(--background) 70%, transparent))" }}
    >
      <ArrowLeft size={15} strokeWidth={1.4} />
    </button>
  )
}
