import type { Metadata } from "next";
import CustomCursor from "@/components/CustomCursor"
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { CartProvider } from "@/context/CartContext";
import { Inter_Tight, DM_Mono } from "next/font/google";
import ClickFeedback from "@/components/ClickFeedback";
import CookieBanner from "@/components/CookieBanner";
import DecorativeDots from "@/components/DecorativeDots";
import ScrollReveal from "@/components/ScrollReveal";
import ClockWeather from "@/components/ClockWeather";
import RainLayer from "@/components/RainLayer";
import FogLayer from "@/components/FogLayer";
import SiteLoader from "@/components/SiteLoader";
import PixelTransition from "@/components/PixelTransition";
import ProductHero from "@/components/ProductHero";
import NotificationToasts from "@/components/NotificationToasts";
import RegionGate from "@/components/RegionGate";
import ExtraCopyBridge from "@/components/ExtraCopyBridge";
import MiniPlayer from "@/components/MusicMiniPlayer";
import MusicPrompt from "@/components/MusicPrompt";
import AccessibilityMenu from "@/components/AccessibilityMenu";
import GamesFab from "@/components/GamesFab";
import BackButton from "@/components/BackButton";
import Tips from "@/components/Tips";
import InstallPrompt from "@/components/InstallPrompt";
import SwipeBack from "@/components/SwipeBack";
import ScrollMemory from "@/components/ScrollMemory";
import { MusicPlayerProvider } from "@/context/MusicPlayerContext";
import { rtlLocales } from "@/i18n/routing";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { homeCopy, SITE, SITE_NAME, organizationJsonLd } from "@/lib/seo";

const inter = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
// Police « fiche technique » pour les textes d'information (tailles, matières, prix…)
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--font-dm-mono",
  display: "swap",
});
//import AuthProvider from "@/components/AuthProvider";

export async function generateMetadata(): Promise<Metadata> {
  const { title: HOME_TITLE, description: HOME_DESCRIPTION } = homeCopy(await getLocale());
  return {
  metadataBase: new URL(SITE),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["FYSU", "fysu", "fysu official site", "fysu clothing", "fysu fragrance", "fysu music"],
  alternates: { canonical: SITE },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  // Codes de vérification des moteurs de recherche (à ajouter dans Vercel, voir les étapes données par Claude)
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || undefined,
    other: {
      ...(process.env.NEXT_PUBLIC_BING_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION } : {}),
      ...(process.env.NEXT_PUBLIC_NAVER_VERIFICATION ? { "naver-site-verification": process.env.NEXT_PUBLIC_NAVER_VERIFICATION } : {}),
    },
  },
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: SITE,
    images: [{ url: "/og-fysu.jpg", width: 1200, height: 630, alt: "FYSU" }],
  },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESCRIPTION, images: ["/og-fysu.jpg"] },
  icons: {
    icon: [{ url: "/api/favicon", type: "image/png" }],
    shortcut: "/api/favicon",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "FYSU", statusBarStyle: "black-translucent" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      dir={rtlLocales.includes(locale) ? "rtl" : "ltr"}
      className={`${inter.variable} ${dmMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                // ambiances : nuit, aube, jour, après-midi (voir lib/mood.ts)
                // Par défaut le site suit l'heure réelle ; le choix fait avec le soleil du cadran (en bas à droite) est gardé.
                var d = new Date();
                var v = d.getHours() * 60 + d.getMinutes();
                var man = localStorage.getItem("fysu-mood-manual");
                if (man) { var sv = parseFloat(localStorage.getItem("fysu-mood-v")); if (!isNaN(sv)) v = sv; }
                var hh = (((v % 1440) + 1440) % 1440) / 60;
                var mood = (hh >= 20 || hh < 5) ? "night" : hh < 8 ? "dawn" : hh < 15 ? "day" : hh < 18 ? "afternoon" : "night";
                if (location.pathname.indexOf("/kiban-collector") === 0) mood = "night";
                var dark = mood === "night" || mood === "sunset";
                localStorage.setItem("theme", dark ? "dark" : "light");
                var root = document.documentElement;
                if (dark) root.classList.add("dark");
                if (location.pathname.indexOf("/admin") !== 0) {
                  if (mood === "dawn") root.classList.add("dawn");
                  if (mood === "afternoon") root.classList.add("afternoon");
                  if (mood === "sunset") root.classList.add("sunset");
                  if (mood === "night") root.classList.add("night");
                }
              } catch (e) {}
              try {
                const a = JSON.parse(localStorage.getItem("fysu-a11y") || "null");
                const h = document.documentElement;
                // points décoratifs : cachés par défaut, visibles seulement si la personne les a activés
                if (!(a && a.dots)) h.classList.add("a11y-nodots");
                if (a) {
                  const sizes = ["", "112.5%", "125%", "140%"];
                  if (a.size) h.style.fontSize = sizes[a.size] || "";
                  if (a.readable) h.classList.add("a11y-readable");
                  if (a.contrast) h.classList.add("a11y-contrast");
                  if (a.calm) h.classList.add("a11y-calm");
                  if (a.focus) h.classList.add("a11y-focus");
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="bg-background text-foreground transition-colors duration-400">
        {/* Données structurées pour Google : qui est FYSU */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd(locale)).replace(/</g, "\\u003c") }}
        />
        {/* Écran de chargement d'arrivée sur le site */}
        <SiteLoader />
        {/* <AuthProvider> */}
          <NextIntlClientProvider messages={messages}>
            <ExtraCopyBridge />
            <CartProvider>
              <MusicPlayerProvider>
                {/* enveloppe sans effet sur la mise en page : repère de la page pour le retour en glissant */}
                <div id="fysu-page" style={{ display: "contents" }}>{children}</div>
                {/* Retour en glissant + position retrouvée au retour (venus de fLow) */}
                <SwipeBack />
                <ScrollMemory />
                {/* Flèche retour (pastille discrète sous la barre de navigation) */}
                <BackButton />
                <CustomCursor />
                {/* Astuces guidées (première fois : musique, vinyle, accessibilité…) */}
                <Tips />
                {/* Choix de la zone : apparaît avant les cookies et les notifications */}
                <RegionGate />
                <CookieBanner />
                <NotificationToasts />
                {/* Musique : pop-up sur les collections + pastille de lecture */}
                <MusicPrompt />
                {/* Invite « ajouter à l'écran d'accueil » : jamais pendant un achat */}
                <InstallPrompt />
                <MiniPlayer />
                {/* Transition en pixels entre les pages */}
                <PixelTransition />
                {/* Image de la carte produit transportée jusqu'à la fiche */}
                <ProductHero />
                {/* Accessibilité : pastille en bas à gauche */}
                <AccessibilityMenu />
                {/* Pastille « jeux » (pages musique) */}
                <GamesFab />
              </MusicPlayerProvider>
            </CartProvider>
          </NextIntlClientProvider>
        {/* </AuthProvider> */}
        <Toaster />
        <DecorativeDots />
        <ScrollReveal />
        {/* Heure + météo, très discrètes, en bas à droite ; gère aussi le mode sombre automatique */}
        <ClockWeather />
        <RainLayer />
        <FogLayer />
        <ClickFeedback />
      </body>
    </html>
  );
}
