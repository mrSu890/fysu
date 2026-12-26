import React from "react"

/* ====================================================================
   TITRE QUI MONTE LETTRE APRÈS LETTRE (comme dans les présentations FYSU)
   Le texte reste lisible par Google et par les lecteurs d'écran (texte complet, lettres masquées pour eux).
   vu = false : les lettres sont rangées sous la ligne ; vu = true : elles montent, l'une après l'autre.
   Les écritures liées (arabe, hébreu, hindi, tamoul, thaï) montent mot par mot : leurs lettres ne se séparent pas.
   Styles : globals.css, « LETTRES ».
   ==================================================================== */

const LIEES = /[\u0590-\u08FF\u0900-\u0DFF\u0E00-\u0E7F\uFB1D-\uFDFF\uFE70-\uFEFF]/

export default function Lettres({ children, vu, delay = 0 }: { children: string; vu: boolean; delay?: number }) {
  let k = 0
  const pas = children.length > 24 ? 16 : 30 // un titre long ne prend pas plus de temps
  return (
    <span className={`lettres${vu ? " vu" : ""}`}>
      <span className="sr-only">{children}</span>
      {children.split(" ").map((mot, m) => (
        <React.Fragment key={m}>
          {m > 0 && " "}
          <span className="lettres-mot" aria-hidden="true">
            {(LIEES.test(mot) ? [mot] : Array.from(mot)).map((c, i) => (
              <i key={i} style={{ transitionDelay: vu ? `${delay * 1000 + k++ * pas}ms` : "0ms" }}>
                {c}
              </i>
            ))}
          </span>
        </React.Fragment>
      ))}
    </span>
  )
}
