"use client"

import { gateCopy } from "@/lib/boutiqueCopy"
import { lowStockCount, lowStockText } from "@/lib/lowStock"
import { useParams, notFound, useSearchParams, useRouter } from "next/navigation"
import { useEffect, useLayoutEffect, useState, useMemo, useRef } from "react"
import Link from "next/link"
import type { ProductType, ProductSize, ProductColor } from "@/types/product"
import Product from "@/components/Product"
import WishlistHeart from "@/components/WishlistHeart"
import Image from "next/image"
import LampSwitch from "@/components/LampSwitch"
import { useLamp } from "@/lib/lamp"
import { Collapse } from "antd"
import { useCart } from "@/context/CartContext"
import { setNavAction } from "@/lib/navBar"
import { objetDe } from "@/lib/objets"
import ObjetScene from "@/components/ObjetScene"
import SectionTitle from "@/components/SectionTitle"
import { fetchProductCached } from "@/lib/productCache"
import RecentlyViewed from "@/components/RecentlyViewed"
import ViewToggle from "@/components/ViewToggle"
import HeroPlaceholder from "@/components/Product/HeroPlaceholder"
import { rememberProduct } from "@/lib/recentlyViewed"
import DeliveryNote from "@/components/Product/DeliveryNote"
import "@/lib/useScrollRestore"
import type { CollapseProps } from "antd"
import AddToCartButton from "@/components/ui/AddToCartButton"
import AvailabilityBlock from "@/components/Product/AvailabilityBlock"
import SizeNotify from "@/components/Product/SizeNotify"
import ShareButton from "@/components/Profile/ShareButton"
import CompleteLook from "@/components/Product/CompleteLook"
import ProductInfoBlocks, { isPackagingBlock } from "@/components/Product/ProductInfoBlocks"
import PackagingDrawer, { packagingLabel } from "@/components/Product/PackagingDrawer"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { getTypeCopy } from "@/lib/productTypes"
import { BRANDS, WAVE, getBrandId } from "@/lib/brands"
import { waveColors } from "@/lib/waveColor"
import WaveLoader from "@/components/WaveLoader"
import SizeGuideView from "@/components/SizeGuideView"
import SizeAdvisor, { sizeAdvisorLabel } from "@/components/Product/SizeAdvisor"
import HelpLink from "@/components/HelpLink"
import { cleanSizeGuide } from "@/lib/sizeGuide"
import { kindOf } from "@/lib/sizeAdvisor"
import AutoContrast from "@/components/AutoContrast"
import { getColorCopy } from "@/lib/colorCopy"
import { getFamilyCopy, isFamilyId } from "@/lib/olfactive"
import { isFormatType } from "@/lib/productTypes"
import ProductScent from "@/components/Product/ProductScent"
import ProductSpecs from "@/components/Product/ProductSpecs"
import SetPicker, { SetContents } from "@/components/Product/ProductSet"
import { priceFor, priceSpan, st, unitPrice } from "@/lib/specs"
import { getFygrancesCopy } from "@/lib/fygrancesCopy"
import {
  formatReleaseDate,
  getAvailabilityCopy,
  getEffectiveAvailability,
  isBuyable,
} from "@/lib/availability"

// recadrage des photos : on coupe le haut (le blanc au-dessus de la barre métallique) pour que l'image commence à la barre
// 1,8 % de la hauteur ; augmente le chiffre pour couper plus, diminue-le pour couper moins
const CROP = "1.8%"
const CROP_TOP = { top: `-${CROP}`, height: `calc(100% + ${CROP})`, bottom: "auto" }

export default function ProductClient({ initialProduct = null, boutiqueKey = null }: { initialProduct?: ProductType | null; boutiqueKey?: string | null }) {
  const t = useTranslations("Product")
  const format = useFormatter()
  const locale = useLocale()
  const { slug } = useParams() as { slug: string }
  const searchParams = useSearchParams()
  const router = useRouter()
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const galleryRef = useRef<HTMLDivElement | null>(null)
  const [galleryProgress, setGalleryProgress] = useState(0)
  const [bottomTab, setBottomTab] = useState<"reco" | "recent">("reco")
  const onGalleryScroll = () => {
    const el = galleryRef.current
    if (!el || !el.firstElementChild) return
    const max = el.scrollWidth - el.clientWidth
    setGalleryProgress(max > 0 ? Math.max(0, Math.min(1, el.scrollLeft / max)) : 0)
  }

  // photo touchée sur la carte (si ce n'était pas la première) : elle passe en premier sur la fiche, pour que l'image qui voyage y atterrisse
  const [heroUrl] = useState<string | null>(() => {
    try {
      const src = typeof window !== "undefined" ? (window as unknown as { __fysuHeroSrc?: string }).__fysuHeroSrc : null
      if (!src) return null
      const u = new URL(src, window.location.origin)
      const raw = u.pathname.startsWith("/_next/image") ? u.searchParams.get("url") : src
      return raw ? decodeURIComponent(raw) : null
    } catch {
      return null
    }
  })
  const [product, setProduct] = useState<ProductType | null>(initialProduct)
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null)
  const [selectedSizeLabel, setSelectedSizeLabel] = useState<string | null>(null)
  const [loading, setLoading] = useState(!initialProduct)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [packagingOpen, setPackagingOpen] = useState(false)
  // lampes : allumée ou éteinte
  const [lit] = useLamp()
  const [advisorOpen, setAdvisorOpen] = useState(false)
  // barre d'achat collée en bas (téléphone) quand le vrai bouton n'est plus à l'écran
  const { addToCartWithFeedback, setIsCartOpen } = useCart()
  const buyRef = useRef<HTMLDivElement | null>(null)
  const sizesRef = useRef<HTMLDivElement | null>(null)
  const [buyVisible, setBuyVisible] = useState(true)
  const [barAdded, setBarAdded] = useState(false)
  const packagingBlock = (product?.product_info_blocks ?? []).find(isPackagingBlock) ?? null

  const achat = useRef<() => void>(() => {})

  const colorParam: string | null = searchParams?.get("color") ?? null

  /* ================= FETCH ================= */

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const data: ProductType = await fetchProductCached(slug)
        setProduct(data)
      } catch {
        setProduct(null)
      } finally {
        setLoading(false)
      }
    }

    if (!slug) return
    if (!initialProduct) {
      fetchProduct()
      return
    }
    // le serveur a déjà envoyé le produit (gardé 60 s) : on relit en douce la version à jour (stock, prix)
    fetchProductCached(slug)
      .then((data) => setProduct(data))
      .catch(() => {})
  }, [slug, initialProduct])


  /* ================= MARQUE (style de la fiche) ================= */

  const brandId = getBrandId(product?.brand)
  const wc = waveColors(product?.wave_bg)

  // The Wave et Kiban Collector ont leur propre ambiance (comme leurs pages)
  useLayoutEffect(() => {
    if (brandId === "fysu") return
    const html = document.documentElement
    const extra = brandId === "thewave" ? ["dark", "brand-page", "wave-page"] : ["dark", "brand-page"]
    html.classList.add(...extra)
    // la barre de navigation et le pied de page s'adaptent à la marque
    html.setAttribute("data-brand", brandId)

    return () => {
      html.removeAttribute("data-brand")
      html.classList.remove("brand-page", "wave-page")
      let saved: string | null = null
      try {
        saved = localStorage.getItem("theme")
      } catch {}
      if (saved !== "dark") html.classList.remove("dark")
    }
  }, [brandId])

  /* ================= DERIVED DATA ================= */

  // produit vendu par format (parfum, thé, soin…) : chaque « couleur » est un format avec ses propres photos
  const fmt = isFormatType(product?.product_type)
  const colorList: ProductColor[] = useMemo(() => {
    const all = [...(product?.product_colors ?? [])].sort((a, b) => a.display_order - b.display_order)
    if (!isFormatType(product?.product_type)) return all
    // un format « pas vendu seul » (réservé aux coffrets) n'apparaît pas sur la fiche
    const sellable = all.filter((c) => (product?.product_sizes ?? []).some((s) => s.color_id === c.id && s.is_active))
    return sellable.length ? sellable : all
  }, [product])

  // stock total de chaque couleur (tailles actives)
  const stockByColor = useMemo(() => {
    const map: Record<string, number> = {}
    for (const s of product?.product_sizes ?? []) {
      if (!s.is_active || !s.color_id) continue
      map[s.color_id] = (map[s.color_id] ?? 0) + Math.max(0, s.stock)
    }
    return map
  }, [product])

  // couleur affichée : celle de l'adresse (?color=), sinon la première en stock
  const [pickedColor, setPickedColor] = useState<string | null>(null)
  const selectedColor: ProductColor | null = useMemo(() => {
    if (colorList.length === 0) return null
    const picked = pickedColor ? colorList.find((c) => c.id === pickedColor) : undefined
    if (picked) return picked
    const q = colorParam?.toLowerCase()
    return (
      colorList.find((c) => c.hex.toLowerCase() === q) ??
      colorList.find((c) => (stockByColor[c.id] ?? 0) > 0) ??
      colorList[0]
    )
  }, [colorList, colorParam, stockByColor, pickedColor])

  // d'où vient le visiteur ? (For her → photos de femme seulement ; For him → photos d'homme seulement)
  const [ctxWho, setCtxWho] = useState<string | null>(null)
  useEffect(() => {
    try {
      setCtxWho(sessionStorage.getItem("fysu-who"))
    } catch {}
  }, [])

  const filteredImages = useMemo(() => {
    if (!product) return []
    const who = product.gender === "men" || product.gender === "women" ? product.gender : ctxWho
    // on retire les photos portées de l'autre genre (sauf s'il ne resterait rien)
    const pick = (list: typeof product.product_images) => {
      const ok = list.filter((img) => !img.worn_for || img.worn_for === "any" || !who || img.worn_for === who)
      return ok.length > 0 ? ok : list
    }
    let list: typeof product.product_images
    if (!selectedColor) list = pick(product.product_images)
    else {
      const matching = product.product_images.filter(
        (img) => img.color && img.color.toLowerCase() === selectedColor.hex.toLowerCase()
      )
      list = pick(matching.length > 0 ? matching : product.product_images)
    }
    // la photo touchée sur la carte devient la première
    if (heroUrl) {
      const same = (u: string) => u === heroUrl || heroUrl.endsWith(u) || u.endsWith(heroUrl)
      const i = list.findIndex((img) => same(img.url))
      if (i > 0) list = [list[i], ...list.slice(0, i), ...list.slice(i + 1)]
    }
    return list
  }, [product, selectedColor, ctxWho, heroUrl])

  // tailles de la couleur choisie (une ligne de stock = une couleur + une taille)
  const sizesForColor: ProductSize[] = useMemo(() => {
    if (!product?.product_sizes) return []
    return product.product_sizes.filter(
      (s) => s.is_active && (!selectedColor || !s.color_id || s.color_id === selectedColor.id)
    )
  }, [product, selectedColor])

  const availableSizes: ProductSize[] = useMemo(
    () => sizesForColor.filter((s) => s.stock > 0),
    [sizesForColor]
  )

  // Quand on change de couleur : la taille choisie n'existe peut-être plus.
  // Une seule taille disponible (taille unique, un seul volume…) : on la sélectionne d'office
  useEffect(() => {
    if (selectedSizeId && availableSizes.some((s) => s.id === selectedSizeId)) return

    if (availableSizes.length === 1) {
      setSelectedSizeId(availableSizes[0].id)
      setSelectedSizeLabel(availableSizes[0].size)
    } else if (!selectedSizeId && availableSizes.length > 1) {
      // la taille choisie sur une pièce précédente est présélectionnée si elle existe ici
      let pref: string | null = null
      try {
        pref = localStorage.getItem("fysu-pref-size")
      } catch {}
      const hit = pref ? availableSizes.find((s) => String(s.size).trim().toLowerCase() === pref!.trim().toLowerCase()) : undefined
      if (hit) {
        setSelectedSizeId(hit.id)
        setSelectedSizeLabel(hit.size)
      }
    } else if (selectedSizeId) {
      setSelectedSizeId(null)
      setSelectedSizeLabel(null)
    }
  }, [availableSizes, selectedSizeId])

  // on retient ce produit pour la rangée « Récemment consulté »
  useEffect(() => {
    if (product) rememberProduct(product)
  }, [product])

  useEffect(() => {
    const el = buyRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([entry]) => setBuyVisible(entry.isIntersecting), { threshold: 0, rootMargin: "0px 0px -90px 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [product])

  // ce que dit la barre du bas : précommander, ajouter, choisir la taille…
  const barre = (() => {
    if (!product || buyVisible) return null
    const m = getEffectiveAvailability(product)
    if (!isBuyable(m) || availableSizes.length === 0) return null
    const fr = locale.startsWith("fr")
    const pick = product.product_type === "set" && product.specs?.set?.mode === "pick" && (product.set_items ?? []).length > 0
    const label = barAdded ? (fr ? "Ajouté" : "Added") : pick ? (fr ? "Composer" : "Build") : !selectedSizeId ? (fr ? "Choisir la taille" : "Select size") : m === "available" ? (fr ? "Ajouter" : "Add") : fr ? "Précommander" : "Pre-order"
    const prix = selectedSizeLabel ? priceFor(product, selectedSizeLabel) : priceSpan(product, sizesForColor.map((s) => s.size)).min
    return `${label}|${format.number(prix, { style: "currency", currency: "EUR", maximumFractionDigits: Number.isInteger(Number(prix)) ? 0 : 2 })}`
  })()
  useEffect(() => {
    if (!barre) return setNavAction(null)
    const [label, sub] = barre.split("|")
    setNavAction({ label, sub, onClick: () => achat.current() })
  }, [barre])
  useEffect(() => () => setNavAction(null), [])

  /* ================= HANDLERS ================= */

  // changement de couleur ou de format : l'écran change tout de suite, l'adresse suit en silence
  // (passer par le routeur relançait la page et demandait plusieurs touchers)
  const handleColorClick = (color: ProductColor) => {
    setPickedColor(color.id)
    try {
      const url = new URL(window.location.href)
      url.searchParams.set("color", color.hex)
      window.history.replaceState(window.history.state, "", url.toString())
    } catch {}
  }

  /* ================= STATES ================= */

    if (loading) return <HeroPlaceholder />

  if (!product) return notFound()

  // lampes : chaque image peut avoir sa photo « allumée » ; un seul bouton les fait toutes passer de l'une à l'autre
  // (pas de recadrage : les deux photos gardent le même cadre)
  const hasLit = filteredImages.some((img) => Boolean((img as { lit_url?: string | null }).lit_url))
  const imageCrop = hasLit ? undefined : CROP_TOP

  // une image + (si elle existe) sa version allumée en fondu par-dessus
  const renderPhoto = (img: { url: string; lit_url?: string | null }, extra: { priority?: boolean }) => (
    <>
      {/* le recadrage du haut est porté par l'enveloppe : l'image, elle, remplit toujours son cadre */}
      <span className="absolute inset-0 block" style={imageCrop}>
        <Image
          src={img.url}
          alt={product.name}
          fill
          className={`object-cover object-top ${mode === "coming_soon" ? "blur-[4px]" : ""}`}
          priority={extra.priority}
        />
      </span>
      {img.lit_url && (
        <Image
          src={img.lit_url}
          alt={`${product.name} — ${locale === "fr" ? "allumée" : "on"}`}
          fill
          priority={extra.priority}
          className="object-cover object-top transition-opacity duration-[900ms] ease-in-out"
          style={{ opacity: lit ? 1 : 0 }}
        />
      )}
    </>
  )

  // la barre du bas porte le bouton d'achat quand celui de la fiche n'est plus à l'écran (voir lib/navBar.ts)
  function acheter() {
    if (!product) return
    // set à composer : on ramène au choix des produits (le set ne s'ajoute pas sans son contenu)
    if (product.product_type === "set" && product.specs?.set?.mode === "pick" && (product.set_items ?? []).length > 0) {
      buyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }
    if (!selectedSizeId || !selectedSizeLabel) {
      sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }
    addToCartWithFeedback(
      product,
      selectedSizeId,
      selectedSizeLabel,
      1500,
      colorList.length > 1 && selectedColor
        ? { name: fmt ? "" : selectedColor.name, hex: fmt ? "" : selectedColor.hex, imageUrl: filteredImages[0]?.url ?? null }
        : null
    )
    setBarAdded(true)
    window.setTimeout(() => setBarAdded(false), 1400)
    setIsCartOpen(true)
  }
  achat.current = acheter

  function formatText(text?: string | null) {
    if (!text) return ""
    return text.replace(/\\n/g, "\n")
  }

  const copy = getTypeCopy(product.product_type, locale)
  const objet = brandId === "fysu" ? objetDe(product, boutiqueKey) : null
  // prix par format : le prix suit le format choisi, sur la fiche, dans le panier et au paiement express
  const sizeLabels = (product.product_sizes ?? []).filter((s) => s.is_active !== false).map((s) => s.size)
  const span = priceSpan(product, sizeLabels)
  const priced = { ...product, price: selectedSizeLabel ? priceFor(product, selectedSizeLabel) : span.min }
  // set : contenu fixe (liste) ou « N au choix » (le client compose, avec son propre bouton d'achat)
  const setSpec = product.product_type === "set" ? product.specs?.set : undefined
  const setItems = product.set_items ?? []
  const isPickSet = !!setSpec && setSpec.mode === "pick" && setItems.length > 0
  // conseiller de taille : seulement si le produit a un guide avec des mesures (haut ou bas)
  const advisorGuide = cleanSizeGuide(product.size_guide)
  const canAdvise = !!copy.sizeGuide && kindOf(advisorGuide) !== null

  // Mode de disponibilité réellement appliqué (achat, précommande, me prévenir, devis, à venir, épuisé)
  const mode = getEffectiveAvailability(product)
  const canBuy = isBuyable(mode)

  const colorCopy = getColorCopy(locale)
  const family = isFamilyId(product.olfactive_family) ? getFamilyCopy(product.olfactive_family, locale) : null
  const familyLabel = getFygrancesCopy(locale).familyLabel
  const brand = BRANDS[brandId]
  const hasColors = colorList.length > 1
  // achat possible mais plus rien en stock dans cette couleur
  const colorSoldOut = canBuy && availableSizes.length === 0

  const rawItems: { key: string; label: string; text?: string | null }[] = [
    { key: "1", label: copy.details ?? t("details"), text: product.details },
    ...(copy.sizeFit === false
      ? []
      : [{ key: "2", label: copy.sizeFit ?? t("sizeFit"), text: product.size_fit }]),
    ...(copy.care === false
      ? []
      : [{ key: "3", label: copy.care ?? t("careInstructions"), text: product.care_instructions }]),
    { key: "4", label: t("shipping"), text: product.shipping },
  ]

  // on n'affiche que les rubriques remplies
  const items: CollapseProps["items"] = rawItems
    .filter((item) => formatText(item.text).trim() !== "")
    .map((item) => ({
      key: item.key,
      label: item.label,
      children: <p className="whitespace-pre-line">{formatText(item.text)}</p>,
    }))

  /* ================= RENDER ================= */

  return (
    <>
    {brandId !== "fysu" && (
      <style>{`
        html.brand-page button[aria-pressed] { display: none; }
        ${
          brandId === "thewave"
            ? `
        html.wave-page { background: ${wc.bg}; }
        html.wave-page body { background: transparent !important; color: ${wc.ink}; }
        html.wave-page .bg-background { background-color: transparent !important; }
        html.wave-page .flower-light,
        html.wave-page .flower-dark { display: none !important; }
        html.wave-page .ant-collapse,
        html.wave-page .ant-collapse-header,
        html.wave-page .ant-collapse-header-text,
        html.wave-page .ant-collapse-content,
        html.wave-page .ant-collapse-content-box,
        html.wave-page .ant-collapse-expand-icon { color: ${wc.ink} !important; }
        `
            : ""
        }
      `}</style>
    )}

    {brandId === "thewave" && (
      <div className="fixed inset-0 -z-10" style={{ background: wc.bg }} aria-hidden="true">
        <svg
          className="h-full w-full"
          viewBox="0 0 1821 2576"
          preserveAspectRatio="xMidYMax slice"
        >
          <path d={WAVE.PATH} fill={wc.wave} />
        </svg>
      </div>
    )}

    {brandId === "thewave" && <WaveLoader />}
    {brandId === "thewave" && <AutoContrast bg={wc.bg} />}

    <div data-nav={product.name} className="max-w-6xl mx-auto py-12 relative top-0 sm:mt-24">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-24 items-start">
  
        {/* ================= IMAGES ================= */}
        {/* téléphone : défilement horizontal, la photo suivante dépasse sur le bord ; ordinateur : photos en colonne */}
        <div className="relative">
          <div
            ref={galleryRef}
            onScroll={onGalleryScroll}
            className="no-scrollbar -mx-0 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain sm:snap-none sm:flex-col sm:gap-3 sm:overflow-visible"
          >
            {filteredImages.map((img, i) => (
              <div
                key={img.id}
                data-hero-slide=""
                data-hero-pos="top"
                data-hero-crop={hasLit ? "0" : "1.8"}
                {...(i === 0 ? { "data-hero-target": true } : {})}
                className="relative aspect-[3/4] w-[88%] shrink-0 snap-start overflow-hidden bg-foreground/[0.06] sm:w-full"
              >
                {renderPhoto(img, { priority: i < 2 })}
              </div>
            ))}
          </div>
          {hasLit && (
            <div className="pointer-events-none absolute right-3 top-3 z-10 sm:hidden">
              <div className="pointer-events-auto"><LampSwitch glass /></div>
            </div>
          )}
          {hasLit && (
            <div className="absolute bottom-3 right-3 z-10 hidden sm:block">
              <LampSwitch glass />
            </div>
          )}
          {filteredImages.length > 1 && (
            <div className="mt-4 h-px w-full bg-foreground/15 sm:hidden" aria-hidden="true">
              <div
                className="h-full bg-foreground/70"
                style={{
                  width: `${100 / filteredImages.length}%`,
                  transform: `translateX(${galleryProgress * (filteredImages.length - 1) * 100}%)`,
                }}
              />
            </div>
          )}
        </div>

        {/* ================= INFO ================= */}
        <div className="space-y-12 sticky top-24 lg:top-[14vh] self-start w-11/12 mx-auto lg:pr-8">
  
          {brand.path && (
            <Link
              href={brand.path}
              style={{ color: "inherit" }}
              className="block text-[11px] font-light uppercase tracking-[0.3em] opacity-60 hover:opacity-100 transition"
            >
              ← {colorCopy.backTo} {brand.label}
            </Link>
          )}

          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <SectionTitle as="h1" line={false} className="text-[clamp(44px,11.4vw,58px)] font-semibold leading-[0.95] tracking-[-0.055em] md:text-[clamp(44px,5vw,84px)]">
                {product.name}
              </SectionTitle>
              <WishlistHeart productId={product.id} size={24} className="-mr-1.5 mt-1 shrink-0" />
            </div>

            {product.evocation && (
              <p className="text-[17px] font-medium leading-snug">{product.evocation}</p>
            )}

            <p className="pt-1 text-[17px] font-normal">
              {/* prix du format choisi ; avant le choix, « à partir de » si les formats n'ont pas le même prix */}
              {!selectedSizeLabel && span.varies ? `${st("from", locale)} ` : ""}
              {format.number(selectedSizeLabel ? priced.price : span.min, {
                style: "currency",
                currency: "EUR",
              })}
            </p>
            {/* prix au kilo ou au litre, calculé sur le format choisi (obligatoire pour le thé et les soins) */}
            {(() => {
              if (!["tea", "skincare", "fragrance"].includes(product.product_type ?? "")) return null
              const sizes = product.product_sizes ?? []
              const label = selectedSizeLabel ?? (sizes.length === 1 ? sizes[0].size : null)
              const u = unitPrice(label, priceFor(product, label))
              return u ? (
                <p className="text-[11px] font-light opacity-45">
                  {format.number(u.value, { style: "currency", currency: "EUR", maximumFractionDigits: 0 })} / {u.unit === "kg" ? "kg" : "l"}
                </p>
              ) : null
            })()}
            {/* ce produit est posé dans la boutique 3D */}
            {boutiqueKey && (
              <a href={`/boutique#${boutiqueKey}`} style={{ color: "inherit" }} className="font-info inline-block pt-1 text-xs font-light underline underline-offset-4 opacity-60 transition hover:opacity-100">
                {gateCopy(locale).visit}
              </a>
            )}
            {/* FORMATS (100 ml, 10 ml…) : choisis en premier, juste sous le prix */}
            {fmt && hasColors && (
              <div className="pt-3">
                {/* des noms à toucher (100 ml, 10 ml…) ; les photos et le prix suivent le format choisi */}
                  <div className="flex flex-wrap gap-2">
                    {colorList.map((c) => {
                      const isSelected = selectedColor?.id === c.id
                      const isOut = (stockByColor[c.id] ?? 0) <= 0
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleColorClick(c)}
                          className={`h-10 min-w-[4rem] cursor-pointer border px-4 text-[12px] font-light tracking-[0.04em] transition-colors duration-150 active:scale-[0.97] ${isSelected ? "border-foreground bg-foreground text-background" : "border-foreground/25 hover:border-foreground/60"} ${isOut ? "line-through opacity-50" : ""}`}
                        >
                          {c.name}
                        </button>
                      )
                    })}
                  </div>
              </div>
            )}
            {(() => {
              const n = mode === "available" ? lowStockCount(product) : null
              return n ? (
                <p className="font-info text-[11px] font-light uppercase tracking-[0.12em] opacity-70">{lowStockText(n, locale)}</p>
              ) : null
            })()}
          </div>

          {/* Description : une phrase par ligne, une ligne vide = un temps de pause */}
          {formatText(product.description).trim() !== "" && (
          <div className="max-w-md border-t border-foreground/50 pt-8 text-[16px] font-normal tracking-[-0.005em]">
            {formatText(product.description)
              .split("\n")
              .map((line, i) =>
                line.trim() === "" ? (
                  <div key={i} className="h-6" aria-hidden />
                ) : (
                  <p key={i} className="!font-normal leading-[1.55]">
                    {line}
                  </p>
                )
              )}
          </div>
          )}

          {family && (
            <Link
              href={`/fygrances?family=${family.id}`}
              style={{ color: "inherit", borderTop: "1px solid color-mix(in srgb, currentColor 15%, transparent)" }}
              className="block pt-4 transition hover:opacity-70"
            >
              <span className="block text-[11px] font-light uppercase tracking-[0.3em] opacity-60">{familyLabel}</span>
              <span className="mt-1 block text-lg font-light tracking-tight">{family.name}</span>
              <span className="mt-0.5 block text-xs opacity-70">{family.line}</span>
            </Link>
          )}

          {/* PROFIL OLFACTIF : jauges, notes, album */}
          {product.product_type === "fragrance" && <ProductScent scent={product.scent} />}

          {/* SET À CONTENU FIXE : ce qu'il contient */}
          {setSpec && !isPickSet && <SetContents items={setItems} />}

          {/* THÉ : infusion, rituel, origine, ingrédients, puis profil de dégustation et arômes */}
          {product.product_type === "tea" && <ProductSpecs type="tea" specs={product.specs} />}
          {product.product_type === "tea" && <ProductScent kind="tea" scent={product.scent} />}

          {/* SOIN : pour qui, pour où, pour quand ; puis son parfum */}
          {product.product_type === "skincare" && <ProductSpecs type="skincare" specs={product.specs} />}
          {product.product_type === "skincare" && <ProductScent scent={product.scent} />}

          {/* ENCENS / BOUGIE : combustion, rituel, composition, précautions ; puis ses notes */}
          {product.product_type === "incense" && <ProductSpecs type="incense" specs={product.specs} />}
          {product.product_type === "incense" && <ProductScent kind="simple" scent={product.scent} />}
  
          {/* COLORS (vêtements) ; les formats se choisissent sous le prix */}
          {hasColors && !fmt && (
            <div className="grid grid-cols-[6rem_1fr] items-start gap-x-4 border-t border-foreground/15 py-5 sm:grid-cols-[7rem_1fr]">
              <p className="font-info pt-1 text-[11px] font-light uppercase tracking-[0.12em] text-foreground/55">
                {fmt ? copy.sizeTitle : colorCopy.color}
              </p>

              <div>
                <div className="flex flex-wrap gap-3">
                  {colorList.map((c) => {
                    const isSelected = selectedColor?.id === c.id
                    const isOut = (stockByColor[c.id] ?? 0) <= 0

                    return (
                      <button
                        key={c.id}
                        type="button"
                        title={c.name}
                        aria-label={c.name}
                        onClick={() => handleColorClick(c)}
                        className="flex cursor-pointer flex-col items-center gap-1.5"
                      >
                        <span
                          className="relative block h-7 w-7 overflow-hidden border border-foreground/15"
                          style={
                            c.image_url
                              ? { backgroundColor: c.hex, backgroundImage: `url(${c.image_url})`, backgroundSize: "cover", backgroundPosition: "center" }
                              : { backgroundColor: c.hex }
                          }
                        >
                          {isOut && (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="block h-px w-[150%] rotate-45 bg-foreground/70" />
                            </span>
                          )}
                        </span>
                        <span className={`block h-px w-full transition-colors duration-300 ${isSelected ? "bg-foreground" : "bg-transparent"}`} />
                      </button>
                    )
                  })}
                </div>
                <p className="font-info mt-2 text-xs font-light text-foreground/60">{selectedColor?.name}</p>
              </div>
            </div>
          )}
  
          {/* SIZES */}
          {/* en mode format, le choix se fait au-dessus : la ligne de taille unique serait un doublon */}
          {canBuy && sizesForColor.length > 0 && !(fmt && hasColors && sizesForColor.length === 1) && (
            <div ref={sizesRef} className="grid scroll-mt-28 grid-cols-[6rem_1fr] items-start gap-x-4 border-t border-foreground/15 py-5 sm:grid-cols-[7rem_1fr]">
              <p className="font-info pt-2 text-[11px] font-light uppercase tracking-[0.12em] text-foreground/55">{copy.sizeTitle ?? t("size")}</p>

              <div>
              <div className="flex flex-wrap gap-3">
                {sizesForColor.map((s) => {
                  const isSelected = selectedSizeId === s.id
                  const isOut = s.stock <= 0

                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={isOut}
                      onClick={() => {
                        setSelectedSizeId(s.id)
                        setSelectedSizeLabel(s.size)
                        try {
                          localStorage.setItem("fysu-pref-size", String(s.size))
                        } catch {}
                      }}
                      className={`
                        min-w-[48px]
                        font-info px-4 py-2
                        text-sm
                        border rounded-none active:scale-[0.97]
                        transition-all duration-200
                        ${
                          isOut
                            ? "cursor-not-allowed border-foreground/10 text-foreground/30 line-through"
                            : isSelected
                              ? "border-foreground bg-foreground text-background"
                              : "border-foreground/20 text-foreground hover:border-foreground"
                        }
                      `}
                    >
                      {s.size}
                    </button>
                  )
                })}
              </div>

              {(
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                  {canAdvise && (
                    <button
                      type="button"
                      onClick={() => setAdvisorOpen(true)}
                      className="font-info cursor-pointer text-xs font-light text-foreground underline underline-offset-4"
                    >
                      {sizeAdvisorLabel(locale)}
                    </button>
                  )}
                  {copy.sizeGuide && (
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="font-info cursor-pointer text-xs font-light text-foreground/60 underline underline-offset-4 hover:text-foreground"
                    >
                      {t("sizeGuide")}
                    </button>
                  )}
                  {packagingBlock && (
                    <button
                      type="button"
                      onClick={() => setPackagingOpen(true)}
                      className="font-info cursor-pointer text-xs font-light text-foreground/60 underline underline-offset-4 hover:text-foreground"
                    >
                      {packagingLabel(locale)}
                    </button>
                  )}
                  <HelpLink />
                </div>
              )}

              {canBuy && !colorSoldOut && sizesForColor.some((s) => s.stock <= 0) && (
                <div className="mt-4">
                  <SizeNotify
                    product={product}
                    sizes={sizesForColor.filter((s) => s.stock <= 0).map((s) => s.size)}
                    colorName={hasColors ? selectedColor?.name ?? null : null}
                  />
                </div>
              )}
              </div>
            </div>
          )}
  
                    <div ref={buyRef} data-ink-root className="relative flex flex-col gap-4">
            {canBuy && colorSoldOut ? (
              <div className="w-full space-y-3">
                <div
                  aria-disabled="true"
                  className="w-full cursor-not-allowed border border-neutral-300 py-3 text-center text-sm font-medium tracking-wide text-foreground/50"
                >
                  {colorCopy.colorSoldOut}
                </div>
                <SizeNotify
                  product={product}
                  sizes={sizesForColor.map((s) => s.size)}
                  colorName={hasColors ? selectedColor?.name ?? null : null}
                />
              </div>
            ) : canBuy && isPickSet ? (
              <SetPicker
                product={priced}
                items={setItems}
                set={setSpec!}
                size={(() => { const sz = availableSizes[0]; return sz ? { id: sz.id, label: sz.size } : null })()}
                preorder={mode !== "available"}
              />
            ) : canBuy ? (
              <AddToCartButton
                product={priced}
                selectedSizeId={selectedSizeId}
                selectedSizeLabel={selectedSizeLabel}
                mode={mode === "available" ? "available" : "preorder"}
                color={
                  hasColors && selectedColor
                    ? {
                        name: fmt ? "" : selectedColor.name,
                        hex: fmt ? "" : selectedColor.hex,
                        imageUrl: filteredImages[0]?.url ?? null,
                      }
                    : null
                }
              />
            ) : (
              <AvailabilityBlock product={product} mode={mode} />
            )}

            {canBuy && !colorSoldOut && <DeliveryNote preorder={mode !== "available"} />}

            {mode === "preorder" && product.release_date && (
              <p className="-mt-1 text-center text-xs text-foreground/60">
                {getAvailabilityCopy(locale).expected.replace(
                  "{date}",
                  formatReleaseDate(product.release_date, locale)
                )}
              </p>
            )}
    
            {items.length > 0 && (
              <div className="pdp-collapse border-t border-foreground/15 pt-2">
                <style>{`
                  .pdp-collapse .ant-collapse-item { border-bottom: 1px solid color-mix(in srgb, var(--foreground) 22%, transparent) !important; }
                  .pdp-collapse, .pdp-collapse .ant-collapse, .pdp-collapse .ant-collapse-item, .pdp-collapse .ant-collapse-content, .pdp-collapse .ant-collapse-content-box, .pdp-collapse .ant-collapse-header, .pdp-collapse .ant-collapse-header *, .pdp-collapse .ant-collapse-expand-icon { color: var(--foreground) !important; }
                  .pdp-collapse .ant-collapse-item:last-child { border-bottom: 0 !important; }
                  .pdp-collapse .ant-collapse-header { padding: 14px 0 !important; font-family: var(--font-dm-mono), ui-monospace, Menlo, monospace !important; font-size: 11px !important; font-weight: 300 !important; letter-spacing: 0.12em; text-transform: uppercase; align-items: center !important; }
                  .pdp-collapse .ant-collapse-content-box { padding: 0 0 16px 0 !important; }
                  .pdp-collapse .ant-collapse-content-box, .pdp-collapse .ant-collapse-content-box * { font-family: var(--font-dm-mono), ui-monospace, Menlo, monospace !important; font-size: 12px !important; font-weight: 300 !important; line-height: 1.8 !important; }
                `}</style>
                <Collapse items={items} bordered={false} ghost />
              </div>
            )}
          </div>

          <div className="border-t border-foreground/15 pt-6">
            <ShareButton productId={product.id} slug={slug} />
          </div>
  
        </div>
      </div>

      </div>

      {/* parfum, soin, thé : l'objet se construit pendant qu'on défile, avec son nom gravé */}
      {objet && (
        <div className="mt-24 sm:mt-40">
          <ObjetScene de={objet} repere={product.name} />
        </div>
      )}

      <div className="relative mx-auto max-w-6xl py-12">
      {(product.look_products?.length ?? 0) > 0 ? (
        <CompleteLook products={product.look_products!} />
      ) : (
        product.product_info_blocks?.length > 0 && <ProductInfoBlocks blocks={product.product_info_blocks} />
      )}
  
      {/* ================= EN BAS : recommandations / récemment consultés (au choix) ================= */}
      {(() => {
        const hasSug = product.product_suggestions?.length > 0
        const tab = hasSug ? bottomTab : "recent"
        const tabBtn = (id: "reco" | "recent", label: string) => (
          <button
            key={id}
            type="button"
            onClick={() => setBottomTab(id)}
            aria-pressed={tab === id}
            className={`font-info cursor-pointer py-2 text-[11px] font-light uppercase tracking-[0.12em] transition active:scale-[0.97] ${
              tab === id ? "border-b border-current opacity-100" : "opacity-60"
            }`}
          >
            {label}
          </button>
        )
        return (
          <div className="mt-24 sm:mt-40">
            {hasSug && (
              <div className="mx-auto mb-6 flex w-11/12 gap-8">
                {tabBtn("reco", locale.startsWith("fr") ? "Recommandations" : "Recommended")}
                {tabBtn("recent", locale.startsWith("fr") ? "Récemment consulté" : "Recently viewed")}
              </div>
            )}
            {tab === "reco" ? (
              <section className="relative mx-auto w-11/12">
                <div className="mb-3 flex justify-end">
                  <ViewToggle products={product.product_suggestions} />
                </div>
                <div
                  ref={scrollRef}
                  className="no-scrollbar flex gap-6 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth pb-2"
                >
                  {product.product_suggestions.map((p) => (
                    <div key={p.id} className="w-[220px] flex-shrink-0 snap-start sm:w-[260px] md:w-[300px] lg:w-[320px]">
                      <Product showArrows reveal product={p} scrollRef={scrollRef} />
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <RecentlyViewed bare excludeSlug={product.slug} />
            )}
          </div>
        )
      })()}
    </div>
    <PackagingDrawer open={packagingOpen} onClose={() => setPackagingOpen(false)} block={packagingBlock} />
    <SizeAdvisor
      open={advisorOpen}
      onClose={() => setAdvisorOpen(false)}
      guide={advisorGuide}
      sizes={sizesForColor.map((s) => ({ size: s.size, stock: s.stock }))}
      onPick={(label) => {
        const hit = sizesForColor.find((s) => s.size.trim().toLowerCase() === label.trim().toLowerCase() && s.stock > 0)
        if (hit) {
          setSelectedSizeId(hit.id)
          setSelectedSizeLabel(hit.size)
        }
      }}
    />
    <SizeGuideView
      open={sizeGuideOpen}
      onClose={() => setSizeGuideOpen(false)}
      guide={product.size_guide}
      imageUrl={product.size_guide_image_url}
      lang={locale === "fr" ? "fr" : "en"}
      light={brandId !== "fysu"}
    />
    </>
  )
}
