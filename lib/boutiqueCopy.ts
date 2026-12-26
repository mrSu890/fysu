/* ====================================================================
   TEXTES DE LA BOUTIQUE 3D (/boutique) ET DU CHOIX À L'ENTRÉE DU SITE
   - GATE : l'écran d'arrivée et les liens « La boutique » du site (les 23 langues)
   - SHOP : l'intérieur de la boutique (fr, en, nl, ja ; les autres langues passent par la traduction automatique du site)
   ==================================================================== */

export type GateCopy = { ask: string; site: string; siteSub: string; shop: string; shopSub: string; visit: string; back: string }

const GATE: Record<string, GateCopy> = {
  en: { ask: "Choose your visit", site: "The site", siteSub: "Every page, every piece", shop: "The boutique", shopSub: "A walk inside, in 3D", visit: "See it in the boutique", back: "Back to the boutique" },
  fr: { ask: "Choisissez votre visite", site: "Le site", siteSub: "Toutes les pages, toutes les pièces", shop: "La boutique", shopSub: "Une visite à l'intérieur, en 3D", visit: "Voir dans la boutique", back: "Retour à la boutique" },
  nl: { ask: "Kies je bezoek", site: "De site", siteSub: "Alle pagina's, alle stukken", shop: "De boetiek", shopSub: "Een bezoek binnen, in 3D", visit: "Bekijk in de boetiek", back: "Terug naar de boetiek" },
  ja: { ask: "ご覧になる方法をお選びください", site: "サイト", siteSub: "すべてのページと商品", shop: "ブティック", shopSub: "3Dで店内を歩く", visit: "ブティックで見る", back: "ブティックへ戻る" },
  de: { ask: "Wähle deinen Besuch", site: "Die Website", siteSub: "Alle Seiten, alle Stücke", shop: "Die Boutique", shopSub: "Ein Rundgang in 3D", visit: "In der Boutique ansehen", back: "Zurück zur Boutique" },
  es: { ask: "Elige tu visita", site: "El sitio", siteSub: "Todas las páginas, todas las piezas", shop: "La boutique", shopSub: "Una visita al interior, en 3D", visit: "Ver en la boutique", back: "Volver a la boutique" },
  it: { ask: "Scegli la tua visita", site: "Il sito", siteSub: "Tutte le pagine, tutti i pezzi", shop: "La boutique", shopSub: "Una visita all'interno, in 3D", visit: "Vedi in boutique", back: "Torna alla boutique" },
  pt: { ask: "Escolha a sua visita", site: "O site", siteSub: "Todas as páginas, todas as peças", shop: "A boutique", shopSub: "Uma visita ao interior, em 3D", visit: "Ver na boutique", back: "Voltar à boutique" },
  sv: { ask: "Välj ditt besök", site: "Sajten", siteSub: "Alla sidor, alla föremål", shop: "Butiken", shopSub: "Ett besök inne, i 3D", visit: "Se i butiken", back: "Tillbaka till butiken" },
  da: { ask: "Vælg dit besøg", site: "Sitet", siteSub: "Alle sider, alle ting", shop: "Butikken", shopSub: "Et besøg indenfor, i 3D", visit: "Se i butikken", back: "Tilbage til butikken" },
  no: { ask: "Velg ditt besøk", site: "Nettstedet", siteSub: "Alle sider, alle ting", shop: "Butikken", shopSub: "Et besøk inne, i 3D", visit: "Se i butikken", back: "Tilbake til butikken" },
  pl: { ask: "Wybierz swoją wizytę", site: "Strona", siteSub: "Wszystkie strony i przedmioty", shop: "Butik", shopSub: "Wizyta w środku, w 3D", visit: "Zobacz w butiku", back: "Wróć do butiku" },
  id: { ask: "Pilih cara berkunjung", site: "Situs", siteSub: "Semua halaman, semua produk", shop: "Butik", shopSub: "Masuk ke dalam, dalam 3D", visit: "Lihat di butik", back: "Kembali ke butik" },
  ms: { ask: "Pilih cara lawatan", site: "Laman", siteSub: "Semua halaman, semua produk", shop: "Butik", shopSub: "Lawatan ke dalam, dalam 3D", visit: "Lihat di butik", back: "Kembali ke butik" },
  sw: { ask: "Chagua ziara yako", site: "Tovuti", siteSub: "Kurasa zote, bidhaa zote", shop: "Duka", shopSub: "Tembea ndani, kwa 3D", visit: "Tazama dukani", back: "Rudi dukani" },
  lb: { ask: "Wielt Är Visite", site: "De Site", siteSub: "All Säiten, all Stécker", shop: "D'Boutique", shopSub: "Eng Visite dobannen, an 3D", visit: "An der Boutique kucken", back: "Zréck an d'Boutique" },
  zh: { ask: "选择您的浏览方式", site: "网站", siteSub: "所有页面与单品", shop: "精品店", shopSub: "以 3D 走进店内", visit: "在店内查看", back: "返回店内" },
  ko: { ask: "방문 방식을 선택하세요", site: "사이트", siteSub: "모든 페이지, 모든 제품", shop: "부티크", shopSub: "3D로 매장 안을 둘러보기", visit: "부티크에서 보기", back: "부티크로 돌아가기" },
  th: { ask: "เลือกวิธีเยี่ยมชม", site: "เว็บไซต์", siteSub: "ทุกหน้า ทุกชิ้น", shop: "บูติก", shopSub: "เดินชมภายในแบบ 3D", visit: "ดูในบูติก", back: "กลับไปที่บูติก" },
  he: { ask: "בחרו את הביקור שלכם", site: "האתר", siteSub: "כל העמודים, כל הפריטים", shop: "הבוטיק", shopSub: "ביקור בפנים, בתלת ממד", visit: "לצפייה בבוטיק", back: "חזרה לבוטיק" },
  ar: { ask: "اختر طريقة زيارتك", site: "الموقع", siteSub: "كل الصفحات وكل القطع", shop: "البوتيك", shopSub: "جولة في الداخل بتقنية ثلاثية الأبعاد", visit: "شاهده في البوتيك", back: "العودة إلى البوتيك" },
  hi: { ask: "अपनी विज़िट चुनें", site: "साइट", siteSub: "सभी पेज, सभी चीज़ें", shop: "बुटीक", shopSub: "3D में भीतर की सैर", visit: "बुटीक में देखें", back: "बुटीक पर वापस" },
  ta: { ask: "உங்கள் வருகையைத் தேர்ந்தெடுக்கவும்", site: "தளம்", siteSub: "எல்லா பக்கங்களும் பொருட்களும்", shop: "பூட்டிக்", shopSub: "3D இல் உள்ளே ஒரு நடை", visit: "பூட்டிக்கில் பார்க்க", back: "பூட்டிக்கிற்குத் திரும்பு" },
}
export const gateCopy = (locale: string): GateCopy => GATE[locale] ?? GATE.en

type L4 = [fr: string, en: string, nl: string, ja: string]
const SHOP = {
  A: ["Entrée", "Entrance", "Ingang", "入口"],
  C: ["Comptoir", "Counter", "Toonbank", "カウンター"],
  S: ["Soins", "Care", "Verzorging", "スキンケア"],
  T: ["Salon de thé", "Tea room", "Theesalon", "ティーサロン"],
  site: ["Site", "Site", "Site", "サイト"],
  boutique: ["Boutique", "Boutique", "Boetiek", "ブティック"],
  music: ["Musique", "Music", "Muziek", "音楽"],
  pick: ["Choisissez un album. Il joue pendant toute la visite.", "Pick an album. It plays for the whole visit.", "Kies een album. Het speelt tijdens het hele bezoek.", "アルバムを選ぶと、店内で流れ続けます。"],
  noMusic: ["Aucun album pour l'instant.", "No album yet.", "Nog geen album.", "アルバムはまだありません。"],
  play: ["Lecture", "Play", "Afspelen", "再生"],
  pause: ["Pause", "Pause", "Pauze", "一時停止"],
  trackNext: ["Titre suivant", "Next track", "Volgend nummer", "次の曲"],
  trackPrev: ["Titre précédent", "Previous track", "Vorig nummer", "前の曲"],
  bag: ["Sac", "Bag", "Tas", "バッグ"],
  prev: ["Produit précédent", "Previous product", "Vorig product", "前の商品"],
  next: ["Produit suivant", "Next product", "Volgend product", "次の商品"],
  details: ["Détails", "Details", "Details", "詳細"],
  close: ["Fermer", "Close", "Sluiten", "閉じる"],
  format: ["Format", "Size", "Formaat", "サイズ"],
  add: ["Ajouter au sac", "Add to bag", "In de tas", "バッグに入れる"],
  preorder: ["Précommander", "Pre-order", "Vooruitbestellen", "予約する"],
  notify: ["Me prévenir", "Notify me", "Houd me op de hoogte", "入荷を知らせる"],
  request: ["Sur demande", "On request", "Op aanvraag", "お問い合わせ"],
  compose: ["Composer le coffret", "Build the set", "Stel de set samen", "セットを組む"],
  full: ["Voir la fiche complète", "See the full page", "Bekijk de volledige pagina", "商品ページを見る"],
  spray: ["Vaporiser", "Spray", "Verstuiven", "スプレーする"],
  open: ["Ouvrir", "Open", "Openen", "開ける"],
  shut: ["Refermer", "Close the lid", "Sluiten", "閉める"],
  pump: ["Pomper", "Press the pump", "Pompen", "ポンプを押す"],
  under: ["Voir dessous", "See underneath", "Onderkant zien", "裏側を見る"],
  over: ["Voir dessus", "See the top", "Bovenkant zien", "表側を見る"],
  off: ["Éteindre", "Switch off", "Uitdoen", "消す"],
  on: ["Allumer", "Switch on", "Aandoen", "つける"],
  light: ["Allumer l'encens", "Light the incense", "Wierook aansteken", "お香を焚く"],
  extinguish: ["Éteindre l'encens", "Put out the incense", "Wierook doven", "お香を消す"],
  empty: ["Le sac est vide.", "Your bag is empty.", "Je tas is leeg.", "バッグは空です。"],
  added: ["C'est dans le sac.", "It's in your bag.", "Het zit in je tas.", "バッグに入りました。"],
  total: ["Total", "Total", "Totaal", "合計"],
  pay: ["Passer au paiement", "Go to checkout", "Naar de kassa", "お支払いへ"],
  keep: ["Continuer la visite", "Continue the visit", "Verder kijken", "見学を続ける"],
  less: ["Retirer un", "Remove one", "Eén minder", "1つ減らす"],
  more: ["Ajouter un", "Add one", "Eén meer", "1つ増やす"],
  thanks: ["Merci. Votre sac vous attend au comptoir.", "Thank you. Your bag is waiting at the counter.", "Bedankt. Je tas staat klaar op de toonbank.", "ありがとうございます。バッグはカウンターにございます。"],
  look: ["Glissez pour regarder autour, touchez un lieu.", "Drag to look around, tap a place.", "Sleep om rond te kijken, tik op een plek.", "ドラッグで見回し、場所をタップ。"],
  turn: ["Glissez dans tous les sens pour tourner l'objet.", "Drag in any direction to turn the piece.", "Sleep in elke richting om het object te draaien.", "上下左右にドラッグして回せます。"],
  no3d: ["Cet appareil ne peut pas afficher la boutique en 3D.", "This device can't display the 3D boutique.", "Dit toestel kan de 3D-boetiek niet tonen.", "この端末では3Dブティックを表示できません。"],
  goSite: ["Aller sur le site", "Go to the site", "Naar de site", "サイトへ"],
  tParfum: ["Eau de parfum", "Eau de parfum", "Eau de parfum", "オードパルファム"],
  tThe: ["Thé", "Tea", "Thee", "お茶"],
  tCoffret: ["Trois flacons de 7,5 ml", "Three 7.5 ml bottles", "Drie flacons van 7,5 ml", "7.5mlボトル3本"],
  tCorps: ["Pour le corps", "For the body", "Voor het lichaam", "ボディ用"],
  tNoir: ["Washi et bambou, structure imprimée en 3D", "Washi and bamboo, 3D-printed structure", "Washi en bamboe, 3D-geprinte structuur", "和紙と竹、3Dプリントの骨組み"],
  tUp: ["Pièce upcyclée", "Upcycled piece", "Geüpcycled stuk", "アップサイクル品"],
  tLampe: ["Papier et bois brûlé", "Paper and charred wood", "Papier en verkoold hout", "紙と焼杉"],
  tInox: ["Inox", "Stainless steel", "Roestvrij staal", "ステンレス"],
  tBronze: ["Bronze", "Bronze", "Brons", "ブロンズ"],
  cInox: ["Encens inox", "Steel incense", "Wierook inox", "香立て 銀"],
  cBronze: ["Encens bronze", "Bronze incense", "Wierook brons", "香立て 銅"],
  nCoffret: ["Coffret découverte", "Discovery set", "Ontdekkingsset", "ディスカバリーセット"],
  nGel: ["Gel lavant", "Body wash", "Douchegel", "ボディウォッシュ"],
  nLait: ["Lait hydratant", "Body lotion", "Bodylotion", "ボディミルク"],
  nLampe: ["Lampe", "Lamp", "Lamp", "ランプ"],
  nEncens: ["Porte-encens", "Incense holder", "Wierookhouder", "香立て"],
  noir: ["Noir", "Black", "Zwart", "黒"],
  blanc: ["Blanc", "White", "Wit", "白"],
  jaune: ["Jaune", "Yellow", "Geel", "黄"],
  bleu: ["Bleu", "Blue", "Blauw", "青"],
} satisfies Record<string, L4>

export type ShopCopy = Record<keyof typeof SHOP, string>
const ORDER = ["fr", "en", "nl", "ja"]
export const hasShopCopy = (locale: string) => ORDER.includes(locale)
export function shopCopy(locale: string): ShopCopy {
  const i = Math.max(0, ORDER.indexOf(hasShopCopy(locale) ? locale : "en"))
  return Object.fromEntries(Object.entries(SHOP).map(([k, v]) => [k, v[i]])) as ShopCopy
}
