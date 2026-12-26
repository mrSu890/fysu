"use client";

import React from 'react';
import Image from "next/image";
import Link from "next/link"
import HelpLink from "@/components/HelpLink";
import { usePathname } from "next/navigation";
import { useBrandPage } from "@/lib/useBrandPage";
import { useTranslations } from "next-intl";
import CroppedLogo from "./CroppedLogo";
import FygrancesIntro from "./FygrancesIntro";
import HomeTiles from "./HomeTiles";
import NewsletterSignup from "./Newsletter/NewsletterSignup";

const logo = "/images/footer_logo.png"

// Version TheWave du pied de page : rose pâle pastel en Liquid Glass
const WAVE_INK = "#3b1a1d"
const WAVE_GLASS = {
  "--glass-color": "#f9d3d5",
  "--navbar-bg": "#f9d3d5",
  "--glass-tint": "72%",
  color: WAVE_INK,
} as React.CSSProperties

// Fondu sur les bords pour que l'image se fonde dans le fond de la page
const softEdges: React.CSSProperties = {
  WebkitMaskImage:
    "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%), linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
  WebkitMaskComposite: "source-in",
  maskImage:
    "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%), linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
  maskComposite: "intersect",
};

const Footer: React.FC = () => {
  const t = useTranslations("Footer");
  const isWave = useBrandPage() === "thewave";
  const pathname = usePathname();
  const ink = isWave ? { color: WAVE_INK } : undefined;

  return (
    <>
      {/* Présentation des FY'grances (image + texte + bouton) */}
      <FygrancesIntro />

      {/* « Explore The Universe » : sur les pages For him, For her, collections et FY'grances (plus sur l'accueil, où le pied de page est le dernier chapitre) */}
      {["/for-him", "/for-her", "/fygrances"].some((p) => pathname === p || pathname?.startsWith(p + "/")) || pathname?.startsWith("/collections/") ? <HomeTiles /> : null}

      {/* L'anthurium est retiré (en attendant une nouvelle photo). Ancienne image : /images/anthurium-v3.png */}

      <footer
        className={
          isWave
            ? "relative liquid-glass px-6 pb-[calc(110px+env(safe-area-inset-bottom))] pt-10 text-sm md:text-base font-dior"
            : "relative bg-[#154733] text-white px-6 pb-[calc(110px+env(safe-area-inset-bottom))] pt-10 text-sm md:text-base font-dior"
        }
        style={isWave ? WAVE_GLASS : undefined}
      >
        {/* Email Signup */}
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <h2 className="font-info mb-4 text-[11px] font-light uppercase tracking-[0.06em]">{t("signInNow")}</h2>
            <input
              type="email"
              placeholder={t("emailPlaceholder")}
              className={
                isWave
                  ? "w-full px-4 py-2 bg-transparent border border-current placeholder:text-[#3b1a1d]/60"
                  : "w-full px-4 py-2 bg-transparent border border-white placeholder-white text-white"
              }
              style={ink}
            />
          </div>

          {/* Client Services */}
          <div>
            <h2 className="font-info mb-4 text-[11px] font-light uppercase tracking-[0.06em]">{t("clientServices")}</h2>
            <ul className="space-y-3 text-sm font-light">
              <li><Link href="/legal/shipping" className="hover:underline" style={ink}>{t("shipping")}</Link></li>
              <li><Link href="/legal/payment" className="hover:underline" style={ink}>{t("payment")}</Link></li>
              <li><Link href="/legal/returns" className="hover:underline" style={ink}>{t("returns")}</Link></li>
              <li><Link href="/legal/faq" className="hover:underline" style={ink}>{t("faq")}</Link></li>
              <li><HelpLink className="cursor-pointer text-left hover:underline" style={ink} /></li>
            </ul>
          </div>

          {/* Logo */}
          <div className="flex justify-start md:justify-center items-center md:items-start">
            {isWave ? (
              <CroppedLogo
                bases={["/images/the-wave-logo"]}
                alt="TheWave"
                className="h-12 w-auto"
                style={{ filter: "brightness(0)", opacity: 0.85 }}
              />
            ) : (
              <Image
                src={logo}
                width={150}
                height={150}
                alt="logo"
                className="object-contain"
                priority
              />
            )}
          </div>
        </div>

        <div className="mt-14"><NewsletterSignup style={ink} /></div>

        {/* Bottom links */}
        <div className={isWave ? "border-t border-current mt-16 pt-6" : "border-t border-white mt-16 pt-6"}>
          <div className="max-w-6xl mx-auto flex flex-wrap justify-center md:justify-between font-info text-[11px] font-light uppercase tracking-[0.06em] gap-4 md:gap-8 text-center">
            <Link href="/legal/terms" className="hover:underline" style={ink}>{t("legalTerms").toUpperCase()}</Link>
            <Link href="/legal/contact" className="hover:underline" style={ink}>{t("contact").toUpperCase()}</Link>
            <Link href="/privacy" className="hover:underline" style={ink}>{t("privacyPolicy").toUpperCase()}</Link>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
