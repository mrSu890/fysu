/* ====================================================================
   OBJETS QUI SE CONSTRUISENT (public/objets/objets.js) : quel objet pour quel produit, et leurs textes.
   Aucune cote n'est affichée.
   ==================================================================== */

export type Objet = { objet: "parfum" | "gel" | "lait" | "the"; nom: "sukha" | "saudade" | "limerence" }

/** L'objet qui correspond à une fiche produit ; null si rien ne correspond (le nom gravé doit être le bon). */
export function objetDe(p: { product_type?: string | null; name?: string | null; slug?: string | null }, boutiqueKey?: string | null): Objet | null {
  const k = boutiqueKey?.match(/^(parfum|the)-(sukha|saudade|limerence)$/)
  if (k) return { objet: k[1] as Objet["objet"], nom: k[2] as Objet["nom"] }
  if (boutiqueKey === "soin-gel") return { objet: "gel", nom: "sukha" }
  if (boutiqueKey === "soin-lait") return { objet: "lait", nom: "sukha" }
  const t = `${p.name ?? ""} ${p.slug ?? ""}`.toLowerCase()
  const nom = t.match(/sukha|saudade|limerence/)?.[0] as Objet["nom"] | undefined
  if (!nom) return null
  if (p.product_type === "fragrance") return { objet: "parfum", nom }
  if (p.product_type === "tea") return { objet: "the", nom }
  if (p.product_type === "skincare" && nom === "sukha") {
    if (/lait|milk|lotion|cr[eè]me|cream|hydrat/.test(t)) return { objet: "lait", nom }
    if (/gel|wash|savon|soap|lavant/.test(t)) return { objet: "gel", nom }
  }
  return null
}

/** L'objet montré dans une rubrique de la page FY'grances. */
export const OBJET_RUBRIQUE: Record<string, Objet> = {
  parfums: { objet: "parfum", nom: "saudade" },
  thes: { objet: "the", nom: "limerence" },
  soins: { objet: "gel", nom: "sukha" },
}

// a → b : moment où le texte est à l'écran (0 = début du défilement, 1 = fin)
export type Temps = { a: number; b: number; gros?: string; titre?: string; texte?: string }
type T3 = [string, string][] // [titre, texte] pour les trois temps
type Copie = { flacon: string; parfum: T3; soin: T3; the: T3; voir: string }

const COPIE: Record<string, Copie> = {
  fr: {
    flacon: "Le flacon",
    voir: "Découvrir",
    parfum: [["Un bloc de verre", "Teinté, entre la laque et le verre fumé, posé sur un pied creusé."], ["Un kiban pour bouchon", "Vingt-quatre nervures, qui s’ouvrent comme une ombrelle."], ["Eau de parfum", "100 ml"]],
    soin: [["La même forme", "Celle du flacon de parfum, en plus grand et en verre clair."], ["Une pompe", "Pour l’ouvrir d’une seule main, sous l’eau."], ["Pour le corps", "500 ml"]],
    the: [["Un tube de papier", "Une feuille texturée, enroulée sur elle-même."], ["Le motif du parfum", "La même aquarelle que sur sa boîte."], ["Thé", "En feuilles"]],
  },
  en: {
    flacon: "The bottle",
    voir: "Discover",
    parfum: [["A block of glass", "Tinted, between lacquer and smoked glass, on a carved foot."], ["A kiban for a cap", "Twenty-four ribs that open like a parasol."], ["Eau de parfum", "100 ml"]],
    soin: [["The same shape", "That of the fragrance bottle, larger and in clear glass."], ["A pump", "To use with one hand, under water."], ["For the body", "500 ml"]],
    the: [["A paper tube", "One textured sheet, rolled onto itself."], ["The fragrance’s pattern", "The same watercolour as on its box."], ["Tea", "Loose leaf"]],
  },
  nl: {
    flacon: "De flacon",
    voir: "Ontdekken",
    parfum: [["Een blok glas", "Getint, tussen lak en rookglas, op een uitgeholde voet."], ["Een kiban als dop", "Vierentwintig ribben die opengaan als een parasol."], ["Eau de parfum", "100 ml"]],
    soin: [["Dezelfde vorm", "Die van de parfumflacon, groter en in helder glas."], ["Een pomp", "Met één hand te bedienen, onder water."], ["Voor het lichaam", "500 ml"]],
    the: [["Een papieren koker", "Eén vel met structuur, opgerold."], ["Het motief van het parfum", "Dezelfde aquarel als op de doos."], ["Thee", "Losse blaadjes"]],
  },
  de: {
    flacon: "Der Flakon",
    voir: "Entdecken",
    parfum: [["Ein Block aus Glas", "Getönt, zwischen Lack und Rauchglas, auf einem gekehlten Fuß."], ["Ein Kiban als Verschluss", "Vierundzwanzig Rippen, die sich wie ein Schirm öffnen."], ["Eau de Parfum", "100 ml"]],
    soin: [["Dieselbe Form", "Die des Parfumflakons, größer und aus klarem Glas."], ["Eine Pumpe", "Mit einer Hand zu bedienen, unter Wasser."], ["Für den Körper", "500 ml"]],
    the: [["Eine Papierhülse", "Ein strukturierter Bogen, um sich selbst gerollt."], ["Das Motiv des Dufts", "Dasselbe Aquarell wie auf seiner Schachtel."], ["Tee", "Lose Blätter"]],
  },
  es: {
    flacon: "El frasco",
    voir: "Descubrir",
    parfum: [["Un bloque de vidrio", "Teñido, entre la laca y el vidrio ahumado, sobre un pie tallado."], ["Un kiban como tapón", "Veinticuatro varillas que se abren como una sombrilla."], ["Eau de parfum", "100 ml"]],
    soin: [["La misma forma", "La del frasco de perfume, más grande y en vidrio claro."], ["Una bomba", "Para usarla con una sola mano, bajo el agua."], ["Para el cuerpo", "500 ml"]],
    the: [["Un tubo de papel", "Una hoja con textura, enrollada sobre sí misma."], ["El motivo del perfume", "La misma acuarela que en su caja."], ["Té", "En hojas"]],
  },
  it: {
    flacon: "Il flacone",
    voir: "Scopri",
    parfum: [["Un blocco di vetro", "Colorato, tra la lacca e il vetro fumé, su un piede scavato."], ["Un kiban come tappo", "Ventiquattro stecche che si aprono come un ombrello."], ["Eau de parfum", "100 ml"]],
    soin: [["La stessa forma", "Quella del flacone di profumo, più grande e in vetro chiaro."], ["Una pompa", "Da usare con una mano sola, sotto l’acqua."], ["Per il corpo", "500 ml"]],
    the: [["Un tubo di carta", "Un foglio ruvido, arrotolato su sé stesso."], ["Il motivo del profumo", "Lo stesso acquerello della sua scatola."], ["Tè", "In foglie"]],
  },
  pt: {
    flacon: "O frasco",
    voir: "Descobrir",
    parfum: [["Um bloco de vidro", "Colorido, entre a laca e o vidro fumado, sobre um pé escavado."], ["Um kiban como tampa", "Vinte e quatro varetas que se abrem como uma sombrinha."], ["Eau de parfum", "100 ml"]],
    soin: [["A mesma forma", "A do frasco de perfume, maior e em vidro claro."], ["Uma bomba", "Para usar com uma só mão, debaixo de água."], ["Para o corpo", "500 ml"]],
    the: [["Um tubo de papel", "Uma folha texturada, enrolada sobre si mesma."], ["O motivo do perfume", "A mesma aguarela da sua caixa."], ["Chá", "Em folhas"]],
  },
  ja: {
    flacon: "ボトル",
    voir: "見る",
    parfum: [["ガラスの塊", "漆とスモークガラスのあいだの色。くびれた台座の上に。"], ["キャップは Kiban", "二十四本の骨が、傘のように開きます。"], ["オードパルファム", "100 ml"]],
    soin: [["同じかたち", "香水のボトルを大きく、透明なガラスで。"], ["ポンプ", "水の中でも片手で。"], ["ボディのために", "500 ml"]],
    the: [["紙の筒", "質感のある一枚の紙を巻いたもの。"], ["香りと同じ柄", "箱と同じ水彩です。"], ["お茶", "茶葉"]],
  },
}

export function copieObjet(o: Objet, locale: string, gros?: string): { temps: Temps[]; voir: string } {
  const c = COPIE[locale] ?? COPIE[locale.split("-")[0]] ?? COPIE.en
  const l = o.objet === "parfum" ? c.parfum : o.objet === "the" ? c.the : c.soin
  const nom = o.nom[0].toUpperCase() + o.nom.slice(1)
  return {
    voir: c.voir,
    temps: [
      { a: -1, b: 0.2, gros: gros ?? (o.objet === "the" ? undefined : c.flacon), ...(gros || o.objet !== "the" ? {} : { gros: l[0][0] }) },
      { a: 0.26, b: 0.56, titre: l[0][0], texte: l[0][1] },
      { a: 0.62, b: 0.84, titre: l[1][0], texte: l[1][1] },
      { a: 0.88, b: 2, gros: nom, titre: l[2][0], texte: l[2][1] },
    ],
  }
}
