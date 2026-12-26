"use client"

import { useEffect, useRef } from "react"

/* ====================================================================
   GRANDE PHRASE QUI S'ALLUME MOT APRÈS MOT pendant qu'on défile (comme dans les présentations).
   ==================================================================== */
export default function PhraseLumiere({ children, className = "" }: { children: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const mots = Array.from(el.querySelectorAll<HTMLElement>("span"))
    let raf = 0
    const pose = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const h = window.innerHeight
      if (r.bottom < -80 || r.top > h + 80) return
      // tout est allumé quand le bas de la phrase arrive aux deux tiers de l'écran
      const x = Math.max(0, Math.min(1, (h * 0.92 - r.top) / (r.height + h * 0.2))) * (mots.length + 5)
      mots.forEach((m, i) => (m.style.opacity = String(0.16 + 0.84 * Math.max(0, Math.min(1, (x - i) / 5)))))
    }
    const go = () => {
      if (!raf) raf = requestAnimationFrame(pose)
    }
    pose()
    window.addEventListener("scroll", go, { passive: true })
    window.addEventListener("resize", go)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", go)
      window.removeEventListener("resize", go)
    }
  }, [children])
  return (
    <p ref={ref} data-no-reveal className={className}>
      {children.split(" ").map((m, i) => (
        <span key={i}>{m} </span>
      ))}
    </p>
  )
}
