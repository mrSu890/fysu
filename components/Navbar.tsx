"use client";

import { sectionTexts } from "@/lib/rayonsCopy";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Search, ShoppingBag, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useBrandPage } from "@/lib/useBrandPage";
import { usePopupClaim } from "@/lib/popups";
import { useCart } from "@/context/CartContext";
import { useMusicCopy } from "@/lib/musicCopy";
import { gamesCopyFor } from "@/lib/games";
import { gateCopy } from "@/lib/boutiqueCopy";
import { boutiqueAhead } from "@/lib/boutiqueAhead";
import { useBackLayer } from "@/lib/nav";
import { useNavAction } from "@/lib/navBar";
import { haptic } from "@/lib/haptics";
import CartDrawer from "./CartDrawer";
import LocaleSwitcher from "./LocaleSwitcher";
import CroppedLogo from "./CroppedLogo";
import SearchOverlay, { searchLabel } from "./SearchOverlay";
import MoodIcon from "./MoodIcon";
import AdaptiveInk from "./AdaptiveInk";
import EdgeBlur from "./EdgeBlur";
import RowMemory from "./RowMemory";

/* ====================================================================
   NAVIGATION « LE FIL »
   - en haut : seulement le logo et l'ambiance, posés sur la page (seulement tout en haut de la page)
   - en bas, sous le pouce : une seule pastille de verre. Elle dit où l'on est (repères data-nav="…"), porte le panier,
     et l'action de la page quand il y en a une (« Précommander » sur une fiche produit, voir lib/navBar.ts)
   - toucher la pastille : elle s'ouvre en plein écran, de grands mots sur l'image de chaque univers
   - RESTER APPUYÉ ET GLISSER : les mots viennent sous le pouce, l'image change à chaque mot, on relâche pour y aller
   Les liens viennent de l'admin (pages, rayons & rubriques, collections).
   Styles : globals.css, « LE FIL ».
   ==================================================================== */

type MenuLink = { label: string; href: string; image?: string | null; info?: string; dur?: boolean; children?: MenuLink[]; rows?: boolean };

// Images de secours (si la page n'a pas de photo dans l'admin)
const SECOURS: Record<string, string> = {
  "/boutique": "/boutique/t/arrivee-m.jpg",
  "/fygrances": "/fygrances-vision/p/saudade-ombelles.jpg",
  "/kiban-collector": "/images/kiban-collector-portrait.jpg",
  "/thewave": "/images/the-wave-hero.jpg",
  "/clothing": "/images/home-feature.jpeg",
  "/collections": "/images/home-feature.jpeg",
  "/music": "/images/oken-06.jpg",
  "/projects": "/images/oken-06.jpg",
};

const logoWhite = "/images/fysu-light.png";

// Logos de la page Kiban Collector (à déposer dans public/images)
const KIBAN_LOGO_LIGHT = "/images/kiban-logo-light"; // logo clair (mode clair)
const KIBAN_LOGO_DARK = "/images/kiban-logo-dark"; // logo foncé (mode sombre)
const KIBAN_LOGO_EXTENSIONS = ["png", "PNG", "jpg", "JPG", "jpeg", "JPEG", "webp", "svg"];

const DOUX = [0.32, 0.72, 0, 1] as const;

const GESTE: Record<string, string> = {
  fr: "Reste appuyé et glisse pour choisir",
  en: "Press, hold and slide to choose",
  nl: "Houd ingedrukt en schuif om te kiezen",
  de: "Gedrückt halten und schieben",
  es: "Mantén pulsado y desliza para elegir",
  it: "Tieni premuto e scorri per scegliere",
  pt: "Mantenha premido e deslize para escolher",
  ja: "長押ししてスライドで選ぶ",
};
const FERMER: Record<string, string> = { fr: "Fermer", en: "Close", nl: "Sluiten", de: "Schließen", es: "Cerrar", it: "Chiudi", pt: "Fechar", ja: "閉じる" };
const RETOUR: Record<string, string> = { fr: "Retour", en: "Back", nl: "Terug", de: "Zurück", es: "Volver", it: "Indietro", pt: "Voltar", ja: "戻る" };
const dire = (l: Record<string, string>, locale: string) => l[locale] ?? l[locale.split("-")[0]] ?? l.en;

function a11yLabel(locale: string) {
  if (locale === "fr") return "Accessibilité";
  if (locale === "nl") return "Toegankelijkheid";
  if (locale === "ja") return "アクセシビリティ";
  return "Accessibility";
}

/* ---------- les liens du menu ---------- */
function useLiens(): MenuLink[] {
  const locale = useLocale();
  const t = useTranslations("Navigation");
  const musicCopy = useMusicCopy();
  const [links, setLinks] = useState<MenuLink[]>([]);
  const [collections, setCollections] = useState<MenuLink[]>([]);

  useEffect(() => {
    let off = false;
    const loadPages = async () => {
      const res = await fetch("/api/pages");
      const data = await res.json();

      // pages masquées dans l'admin : elles ne doivent plus apparaître dans le menu
      let vis: { kibanCollector?: boolean; thewave?: boolean } = {};
      try {
        const v = await fetch("/api/collectionPages?visibility=1", { cache: "no-store" });
        if (v.ok) vis = await v.json();
      } catch {}

      const rawLinks: MenuLink[] = data.map((p: any) => ({ label: p.title, href: `/${p.slug}`, image: p.hero_image ?? null }));

      // FOR HIM / FOR HER sont regroupés sous un seul mot : Clothing
      const isHim = (l: MenuLink) => /for.?him/i.test(l.href + l.label);
      const isHer = (l: MenuLink) => /for.?her/i.test(l.href + l.label);
      const him = rawLinks.find(isHim);
      const her = rawLinks.find(isHer);
      const firstIdx = rawLinks.findIndex((l) => isHim(l) || isHer(l));
      const pageLinks: MenuLink[] = rawLinks.filter((l) => !isHim(l) && !isHer(l) && l.href !== "/kiban-collector" && l.href !== "/thewave");
      const group = [him, her].filter(Boolean) as MenuLink[];
      if (group.length) pageLinks.splice(Math.min(Math.max(firstIdx, 0), pageLinks.length), 0, { label: "Clothing", href: "#clothing", image: him?.image ?? her?.image ?? null });

      // "Kiban Collector" et "TheWave" sont placés juste au-dessus de Fy'grances
      const kibanLink = { label: "Kiban Collector", href: "/kiban-collector" };
      const waveLink = { label: "TheWave", href: "/thewave" };
      const fyIndex = pageLinks.findIndex((l: MenuLink) => /fy.?grances/i.test(l.href + l.label));
      const brandLinks: MenuLink[] = [];
      if (vis.kibanCollector !== false) brandLinks.push(kibanLink);
      if (vis.thewave !== false) brandLinks.push(waveLink);
      if (fyIndex === -1) pageLinks.push(...brandLinks);
      else pageLinks.splice(fyIndex, 0, ...brandLinks);

      // RAYONS : FY'GRANCES, CLOTHING, KIBAN COLLECTOR. Chacun propose ses rubriques (Admin > Rayons & rubriques)
      // puis « Tout voir » ; un rayon avec une seule rubrique mène directement à sa page.
      let menu: Record<string, { id: string; title: string }[]> = {};
      try {
        const r = await fetch("/api/rayons");
        if (r.ok) menu = (await r.json()).menu ?? {};
      } catch {}
      const all = t("viewAll");
      const rayonLink = (base: MenuLink, rayon: string, path: string, href: (id: string) => string): MenuLink => {
        const list = menu[rayon] ?? [];
        if (list.length < 2) return { ...base, href: path };
        return {
          ...base,
          href: `#${rayon}`,
          children: [...list.map((x) => ({ label: sectionTexts(x, locale).title, href: href(x.id) })), { label: all, href: path }],
        };
      };

      const fy = pageLinks.findIndex((l) => /fy.?grances/i.test(l.href + l.label));
      const fyBase: MenuLink = fy >= 0 ? pageLinks[fy] : { label: "FY'grances", href: "/fygrances" };
      if (fy >= 0) pageLinks[fy] = rayonLink(fyBase, "fygrances", "/fygrances", (id) => `/univers/${id}`);
      else if ((menu.fygrances ?? []).length) pageLinks.unshift(rayonLink(fyBase, "fygrances", "/fygrances", (id) => `/univers/${id}`));

      const clothingIdx = pageLinks.findIndex((l) => l.href === "#clothing");
      const clothingBase: MenuLink = { label: "Clothing", href: "/clothing", image: him?.image ?? her?.image ?? null };
      if ((menu.clothing ?? []).length) {
        const link = rayonLink(clothingBase, "clothing", "/clothing", (id) => `/univers/${id}`);
        if (clothingIdx >= 0) pageLinks[clothingIdx] = link;
        else pageLinks.splice(Math.max(fy, 0) + 1, 0, link);
      } else if (clothingIdx >= 0) {
        pageLinks[clothingIdx] = { ...pageLinks[clothingIdx], children: group };
      }

      const kIdx = pageLinks.findIndex((l) => l.href === "/kiban-collector");
      if (kIdx >= 0) pageLinks[kIdx] = rayonLink(pageLinks[kIdx], "kiban", "/kiban-collector", (id) => `/kiban-collector#r-${id}`);

      // ordre voulu : FY'GRANCES en premier, CLOTHING à sa place (on échange les deux)
      const fyAt = pageLinks.findIndex((l) => /fy.?grances/i.test(l.href + l.label));
      const clAt = pageLinks.findIndex((l) =>  l.href === "/clothing" || l.href === "#clothing");
      if (fyAt >= 0 && clAt >= 0 && clAt < fyAt) [pageLinks[fyAt], pageLinks[clAt]] = [pageLinks[clAt], pageLinks[fyAt]];

      if (!off) setLinks(pageLinks);
    };

    const loadCollections = async () => {
      const res = await fetch("/api/collectionPages");
      const data = await res.json();
      if (!off) setCollections(data.map((c: any) => ({ label: c.title, href: `/collections/${c.slug}`, image: c.hero_image ?? null })));
    };

    loadPages().catch(() => {});
    loadCollections().catch(() => {});
    return () => {
      off = true;
    };
  }, [t, locale]);

  // Projets hors catégories de produits (la musique et les jeux)
  const projects: MenuLink[] = [
    { label: musicCopy.musicTitle, href: "/music" },
    { label: gamesCopyFor(locale).title, href: "/games" },
  ];
  return [
    ...links,
    ...(collections.length ? [{ label: t("collections"), href: "#collections", image: collections[0]?.image ?? SECOURS["/collections"], children: collections }] : []),
    { label: musicCopy.projects, href: "#projects", image: SECOURS["/projects"], children: projects },
    // l'autre façon de visiter FYSU : la boutique 3D (page à part, vrai chargement)
    { label: gateCopy(locale).shop, href: "/boutique", info: "3D", dur: true },
  ];
}

const imageDe = (l?: MenuLink | null): string | null => {
  if (!l) return null;
  const all = l.children?.find((c) => !c.href.includes("#") && SECOURS[c.href]);
  return l.image || SECOURS[l.href] || (all && SECOURS[all.href]) || l.children?.find((c) => c.image)?.image || null;
};
// où mène un mot quand on relâche le pouce dessus : sa page, ou sa page « Tout voir »
const pageDe = (l: MenuLink) => (l.children ? l.children[l.children.length - 1].href : l.href);

/* ---------- où est-on ? le nom de la section à l'écran ---------- */
function useIci(liens: MenuLink[], defaut: string) {
  const pathname = usePathname() ?? "/";
  const [ici, setIci] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    const lire = () => {
      raf = 0;
      let nom: string | null = null;
      document.querySelectorAll<HTMLElement>("[data-nav]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.height && r.top < window.innerHeight * 0.55 && r.bottom > window.innerHeight * 0.2) nom = el.dataset.nav || null;
      });
      setIci(nom);
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(lire);
    };
    lire();
    const t = [300, 1200].map((d) => window.setTimeout(lire, d));
    window.addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
    return () => {
      cancelAnimationFrame(raf);
      t.forEach((x) => window.clearTimeout(x));
      window.removeEventListener("scroll", go);
      window.removeEventListener("resize", go);
    };
  }, [pathname]);
  if (ici) return ici;
  if (pathname === "/") return defaut;
  const tous = liens.flatMap((l) => [...(l.children ?? []), l]);
  return tous.find((l) => l.href === pathname && !l.children && !/^(tout voir|view all)$/i.test(l.label))?.label ?? liens.find((l) => l.children && pageDe(l) === pathname)?.label ?? defaut;
}

/** Un mot qui en remplace un autre : l'ancien monte, le nouveau arrive d'en dessous, la largeur suit. */
function MotQuiRoule({ children }: { children: string }) {
  const mesure = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState<number | undefined>(undefined);
  useEffect(() => {
    const lire = () => mesure.current && setW(Math.ceil(mesure.current.getBoundingClientRect().width) + 1);
    lire();
    document.fonts?.ready.then(lire).catch(() => {});
  }, [children]);
  return (
    <span className="fil-mot" style={{ width: w }}>
      <span ref={mesure} className="invisible absolute whitespace-nowrap" aria-hidden="true">
        {children}
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={children}
          className="block truncate whitespace-nowrap"
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          exit={{ y: "-110%" }}
          transition={{ duration: 0.5, ease: DOUX }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Navbar() {
  const locale = useLocale();
  const t = useTranslations("Navigation");
  const router = useRouter();
  const { cart, isCartOpen, setIsCartOpen } = useCart();
  const action = useNavAction();
  const liens = useLiens();
  const ici = useIci(liens, t("menu"));

  const [ouvert, setOuvert] = useState(false);
  const [glisse, setGlisse] = useState(false); // on choisit sans lever le pouce
  const [niveau, setNiveau] = useState<MenuLink | null>(null); // un mot ouvert sur ses rubriques
  const [vise, setVise] = useState(-1); // le mot sous le pouce ou la souris
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [astuce, setAstuce] = useState(false);
  const [comptes, setComptes] = useState<Record<string, number>>({});

  useBackLayer(ouvert && !niveau, () => fermer());
  useBackLayer(ouvert && !!niveau, () => setNiveau(null));
  useBackLayer(isCartOpen, () => setIsCartOpen(false));
  usePopupClaim("search", searchOpen);
  usePopupClaim("cart", isCartOpen);
  usePopupClaim("menu", ouvert);
  useEffect(() => setMounted(true), []);

  const brandPage = useBrandPage();
  const isKiban = brandPage === "kiban";
  const isWave = brandPage === "thewave";
  const isDark = false; // le logo est toujours recolorié selon ce qu'il y a derrière lui
  const [kibanLogoSrc, setKibanLogoSrc] = useState<string | null>(null);

  // Cherche le logo Kiban Collector (peu importe son extension)
  useEffect(() => {
    if (!isKiban) return;

    let cancelled = false;
    const base = isDark ? KIBAN_LOGO_DARK : KIBAN_LOGO_LIGHT;

    const tryNext = (index: number) => {
      if (cancelled) return;
      if (index >= KIBAN_LOGO_EXTENSIONS.length) {
        setKibanLogoSrc(null);
        return;
      }
      const src = `${base}.${KIBAN_LOGO_EXTENSIONS[index]}`;
      const probe = new window.Image();
      probe.onload = () => {
        if (cancelled) return;
        // Recadre automatiquement le logo (retire les marges transparentes)
        try {
          const w = probe.naturalWidth;
          const h = probe.naturalHeight;
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("no ctx");
          ctx.drawImage(probe, 0, 0);
          const data = ctx.getImageData(0, 0, w, h).data;
          let minX = w, minY = h, maxX = -1, maxY = -1;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              if (data[(y * w + x) * 4 + 3] > 8) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX < 0) throw new Error("empty");
          const pad = 2;
          minX = Math.max(0, minX - pad);
          minY = Math.max(0, minY - pad);
          maxX = Math.min(w - 1, maxX + pad);
          maxY = Math.min(h - 1, maxY + pad);
          const cw = maxX - minX + 1;
          const ch = maxY - minY + 1;
          const out = document.createElement("canvas");
          out.width = cw;
          out.height = ch;
          out.getContext("2d")!.drawImage(probe, minX, minY, cw, ch, 0, 0, cw, ch);
          setKibanLogoSrc(out.toDataURL("image/png"));
        } catch {
          setKibanLogoSrc(src);
        }
      };
      probe.onerror = () => tryNext(index + 1);
      probe.src = src;
    };

    tryNext(0);

    return () => {
      cancelled = true;
    };
  }, [isKiban, isDark]);


  const total = cart.reduce((s, i) => s + i.quantity, 0);
  const mots = niveau ? (niveau.children ?? []) : liens;
  const cible = vise >= 0 ? mots[vise] : null;
  const image = imageDe(cible) ?? imageDe(niveau) ?? imageDe(liens[0]);

  /* ---------- ouvrir, fermer, partir ---------- */
  const fil = useRef<HTMLDivElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const [depart, setDepart] = useState("inset(88% 24% 2% 24% round 28px)");
  const ouvrir = (enGlissant = false) => {
    const r = fil.current?.getBoundingClientRect();
    if (r) setDepart(`inset(${r.top}px ${window.innerWidth - r.right}px ${window.innerHeight - r.bottom}px ${r.left}px round ${r.height / 2}px)`);
    setIsCartOpen(false);
    setNiveau(null);
    setVise(-1);
    setGlisse(enGlissant);
    setOuvert(true);
    boutiqueAhead("core");
    try {
      const n = Number(localStorage.getItem("fysu-fil") || 0);
      setAstuce(!enGlissant && n < 3 && window.matchMedia("(pointer: coarse)").matches);
      localStorage.setItem("fysu-fil", String(enGlissant ? 9 : n + 1));
    } catch {}
  };
  const fermer = useCallback(() => {
    setOuvert(false);
    setGlisse(false);
  }, []);
  const partir = (l: MenuLink) => {
    const href = pageDe(l);
    if (l.dur) {
      window.location.href = href;
      return;
    }
    fermer();
    const handled = (window as unknown as { __fysuNavigate?: (p: string) => boolean }).__fysuNavigate?.(href);
    if (!handled) router.push(href);
  };
  const choisir = (l: MenuLink) => {
    if (!l.children) return partir(l);
    setNiveau(l);
    setVise(-1);
    if (l.href === "#clothing" || l.href === "#collections") compter(l.children);
  };
  // nombre de pièces à côté de chaque collection
  const compter = async (l: MenuLink[]) => {
    l.forEach(async (c) => {
      const slug = c.href.replace(/^\//, "").split("?")[0];
      if (comptes[c.href] !== undefined || slug.startsWith("univers")) return;
      try {
        const j = await (await fetch(`/api/pages/${slug}/rows`)).json();
        if (typeof j.total === "number") setComptes((x) => ({ ...x, [c.href]: j.total }));
      } catch {}
    });
  };

  // la page ne défile pas derrière le menu ; Échap le ferme
  useEffect(() => {
    if (!ouvert) return;
    const html = document.documentElement;
    const avant = html.style.overflow;
    html.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", key);
    return () => {
      html.style.overflow = avant;
      window.removeEventListener("keydown", key);
    };
  }, [ouvert, fermer]);

  // les images des univers sont prêtes avant qu'on les survole
  useEffect(() => {
    if (!ouvert) return;
    liens.forEach((l) => {
      const src = imageDe(l);
      if (src) new window.Image().src = src;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);

  /* ---------- le geste : appuyer, glisser, relâcher ---------- */
  const g = useRef<{ x: number; y: number; id: number; timer: number; actif: boolean; k: number } | null>(null);
  const sansClic = useRef(false);
  const sous = (x0: number, y: number) => {
    const li = Array.from(liste.current?.children ?? []) as HTMLElement[];
    if (!li.length) return -1;
    const tous = li.map((e) => e.getBoundingClientRect());
    const haut = Math.min(...tous.map((r) => r.top)) - 24;
    const bas = Math.max(...tous.map((r) => r.bottom)) + 6;
    const colonnes = tous.some((r) => Math.abs(r.left - tous[0].left) > 20); // téléphone couché : deux colonnes
    if (y < haut || y > bas) return -1;
    let k = -1;
    let d = Infinity;
    tous.forEach((r, i) => {
      const x = Math.abs(y - (r.top + r.height / 2)) + (colonnes && (x0 < r.left || x0 > r.right + 40) ? 400 : 0);
      if (x < d) [d, k] = [x, i];
    });
    return k;
  };
  const appui = (e: React.PointerEvent) => {
    sansClic.current = false;
    if (ouvert || e.button) return;
    const id = e.pointerId;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(id);
    } catch {}
    const demarre = () => {
      if (!g.current || g.current.actif) return;
      g.current.actif = true;
      sansClic.current = true;
      haptic(12);
      ouvrir(true);
    };
    g.current = { x: e.clientX, y: e.clientY, id, actif: false, k: -1, timer: window.setTimeout(demarre, 260) };
    (g.current as unknown as { demarre: () => void }).demarre = demarre;
  };
  const bouge = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s) return;
    if (!s.actif && s.y - e.clientY > 14) (s as unknown as { demarre: () => void }).demarre();
    if (!s.actif) return;
    const k = sous(e.clientX, e.clientY);
    if (k !== s.k) {
      s.k = k;
      setVise(k);
      if (k >= 0) haptic(6);
    }
  };
  const relache = () => {
    const s = g.current;
    g.current = null;
    if (!s) return;
    window.clearTimeout(s.timer);
    if (!s.actif) return;
    setGlisse(false);
    if (s.k >= 0 && liens[s.k]) partir(liens[s.k]);
    // relâché ailleurs que sur un mot : le menu reste ouvert, on choisit en touchant
  };

  /* ---------- le haut (logo, ambiance) n'existe qu'en haut de la page : ensuite, rien ne se pose sur le contenu ---------- */
  const [hiddenBar, setHiddenBar] = useState(false);
  useEffect(() => {
    const onScroll = () => setHiddenBar(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // la pastille large (avec l'action) prend toute la largeur du téléphone : l'heure s'efface
  useEffect(() => {
    const html = document.documentElement;
    if (action) html.setAttribute("data-fil-large", "1");
    else html.removeAttribute("data-fil-large");
    return () => html.removeAttribute("data-fil-large");
  }, [action]);

  const petits = "flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white transition active:scale-90";

  return (
    <>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AdaptiveInk />
      <EdgeBlur />
      <RowMemory />

      {/* ================= EN HAUT : le logo, l'ambiance ================= */}
      <header className={`nav-haut${hiddenBar && !ouvert ? " cache" : ""}${ouvert ? " sur-menu" : ""}`} data-ink-root={ouvert ? undefined : ""}>
        <Link href="/" onClick={fermer} aria-label="FYSU" className="flex h-11 items-center">
          {isKiban ? (
            kibanLogoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={kibanLogoSrc} alt="Kiban Collector" className="block h-[26px] w-auto max-w-full sm:h-[30px]" />
            ) : (
              <span className="block whitespace-nowrap text-sm font-medium uppercase tracking-[0.25em] sm:text-lg">Kiban Collector</span>
            )
          ) : isWave ? (
            <CroppedLogo bases={["/images/the-wave-logo"]} alt="TheWave" className="block h-[26px] w-auto max-w-full sm:h-[30px]" />
          ) : (
            <span className="relative block h-[17px] w-[62px] sm:h-[21px] sm:w-[78px]" data-nav-logo="">
              <Image src={logoWhite} alt="FYSU" fill priority sizes="132px" className="object-contain object-left" />
            </span>
          )}
        </Link>
        <span className="relative h-11 w-11">
          <MoodIcon label={locale.startsWith("fr") ? "Ambiance et heure" : "Mood and time"} />
        </span>
      </header>

      {/* ================= LE MENU, plein écran ================= */}
      <AnimatePresence>
        {ouvert && (
          <motion.div
            key="menu"
            role="dialog"
            aria-label={t("menu")}
            data-no-reveal
            className={`menu-plein${glisse ? " glisse" : ""}`}
            initial={{ clipPath: depart }}
            animate={{ clipPath: "inset(0px 0px 0px 0px round 0px)" }}
            exit={{ clipPath: depart, transition: { duration: 0.45, ease: DOUX } }}
            transition={{ duration: glisse ? 0.42 : 0.6, ease: DOUX }}
          >
            {/* l'image de l'univers visé : la nouvelle se découvre par-dessus l'ancienne */}
            <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
              <AnimatePresence initial={false}>
                {image && (
                  <motion.img
                    key={image}
                    src={image}
                    alt=""
                    data-keep-color
                    className="absolute inset-0 h-full w-full object-cover"
                    initial={{ clipPath: "inset(100% 0% 0% 0%)", scale: 1.12 }}
                    animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                    exit={{ opacity: 0.999, transition: { duration: 0.75 } }}
                    transition={{ duration: 0.75, ease: DOUX }}
                  />
                )}
              </AnimatePresence>
              <div className="menu-ombre" />
            </div>

            <div className="relative flex h-full flex-col justify-end px-6 pb-[calc(98px+env(safe-area-inset-bottom))] sm:px-12 lg:px-[6vw]" onClick={(e) => e.target === e.currentTarget && fermer()}>
              <div className="absolute right-3 top-[calc(8px+env(safe-area-inset-top))] flex items-center sm:right-8 sm:top-4">
                <button
                  type="button"
                  className={petits}
                  aria-label={searchLabel(locale)}
                  title={searchLabel(locale)}
                  onClick={() => {
                    fermer();
                    setSearchOpen(true);
                  }}
                >
                  <Search size={21} strokeWidth={1.4} />
                </button>
                <Link href="/profile" className={petits} data-tip="myfysu" aria-label={t("myFysu")} title={t("myFysu")} onClick={fermer}>
                  <UserRound size={21} strokeWidth={1.4} />
                </Link>
              </div>

              {niveau && (
                <button type="button" onClick={() => setNiveau(null)} className="mb-3 flex h-11 w-fit cursor-pointer items-center gap-2 text-[15px] font-medium text-white/85" aria-label={dire(RETOUR, locale)}>
                  <ArrowLeft size={18} strokeWidth={1.6} /> {niveau.label}
                </button>
              )}
              <ul ref={liste} key={niveau?.href ?? "tout"} className={`menu-mots${vise >= 0 ? " vise" : ""}`} onPointerLeave={() => !glisse && setVise(-1)}>
                {mots.map((l, i) => {
                  const dedans = (
                    <span className="mot-ligne" style={{ animationDelay: `${(glisse ? 0.04 : 0.12) + i * 0.035}s` }}>
                      <b>{l.label}</b>
                      {(l.info || comptes[l.href] !== undefined) && <small>{l.info ?? comptes[l.href]}</small>}
                    </span>
                  );
                  const commun = {
                    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setVise(i),
                    onFocus: () => setVise(i),
                    className: i === vise ? "vu" : "",
                  };
                  return (
                    <li key={l.href + l.label}>
                      {l.children ? (
                        <button type="button" onClick={() => choisir(l)} aria-haspopup="true" {...commun}>
                          {dedans}
                        </button>
                      ) : l.dur ? (
                        <a href={l.href} {...commun}>
                          {dedans}
                        </a>
                      ) : (
                        <Link href={l.href} onClick={fermer} {...commun}>
                          {dedans}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="menu-petits">
                <Link href="/about" onClick={fermer}>
                  {t("about")}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    fermer();
                    window.setTimeout(() => window.dispatchEvent(new Event("open-accessibility")), 250);
                  }}
                >
                  {a11yLabel(locale)}
                </button>
                <LocaleSwitcher />
              </div>
              {astuce && <p className="menu-astuce">{dire(GESTE, locale)}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= LE PANIER, au-dessus de la pastille ================= */}
      <AnimatePresence>
        {isCartOpen && mounted && (
          <>
            <motion.button
              key="fond"
              type="button"
              aria-label={dire(FERMER, locale)}
              tabIndex={-1}
              className="fixed inset-0 z-[49] cursor-default bg-black/25"
              onClick={() => setIsCartOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            />
            <div className="navbar-root pointer-events-none fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-50 flex justify-center px-3">
              <motion.div
                key="panier"
                role="dialog"
                aria-label="Cart"
                className="fil-verre liquid-glass pointer-events-auto relative w-full max-w-[460px] overflow-hidden rounded-[30px] text-[var(--menu)]"
                style={{ transformOrigin: "50% 100%" }}
                initial={{ opacity: 0, y: 40, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.95, transition: { duration: 0.2 } }}
                transition={{ type: "spring", bounce: 0, duration: 0.5 }}
              >
                <div data-nav-cart className="pt-4">
                  <CartDrawer />
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* ================= EN BAS : la pastille ================= */}
      <div className="navbar-root nav-bas">
        <div ref={fil} className="fil-verre liquid-glass fil">
          <button
            type="button"
            aria-label={ouvert ? dire(FERMER, locale) : `${t("menu")}${ici !== t("menu") ? ` · ${ici}` : ""}`}
            aria-expanded={ouvert}
            className="fil-menu"
            onPointerDown={appui}
            onPointerMove={bouge}
            onPointerUp={relache}
            onPointerCancel={relache}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              if (sansClic.current) {
                sansClic.current = false;
                return;
              }
              if (ouvert) fermer();
              else ouvrir();
            }}
          >
            <span className={`fil-traits${ouvert ? " croix" : ""}`} aria-hidden="true">
              <i />
              <i />
            </span>
            <MotQuiRoule>{ouvert ? dire(FERMER, locale) : ici}</MotQuiRoule>
          </button>

          <AnimatePresence initial={false}>
            {action && !ouvert && (
              <motion.div
                key="action"
                className="shrink-0 overflow-hidden rounded-full"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", bounce: 0, duration: 0.55 }}
              >
                <button type="button" data-no-green data-keep-color onClick={action.onClick} className="fil-action">
                  <span data-keep-color>{action.label}</span>
                  {action.sub && <small data-keep-color>{action.sub}</small>}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            aria-label={total ? `Cart (${total})` : "Cart"}
            aria-expanded={isCartOpen}
            className="fil-sac"
            onClick={() => {
              if (ouvert) fermer();
              setIsCartOpen(!isCartOpen);
            }}
          >
            <ShoppingBag size={19} strokeWidth={1.4} />
            {total > 0 && (
              <motion.span key={total} data-keep-color initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 16 }} className="fil-compte">
                {total}
              </motion.span>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
