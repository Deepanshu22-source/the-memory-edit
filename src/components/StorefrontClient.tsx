"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
  Tag,
  Wand2,
} from "lucide-react";
import {
  BrandSettings,
  DiscountCoupon,
  MagazineDesign,
  PromoBanner,
  ServiceAddon,
  ServicePackage,
} from "@/types/store";
import ThreeStudioBackdrop from "./ThreeStudioBackdrop";
import TmeSeal from "./TmeSeal";
import Magazine3DFlipbook from "./Magazine3DFlipbook";
import Designs3DGallery from "./Designs3DGallery";
import RealInstagramShowcase from "./RealInstagramShowcase";
import KraftEnvelope3D from "./KraftEnvelope3D";
import Configurator3D from "./Configurator3D";

interface StorefrontClientProps {
  settings: BrandSettings;
  promoBanner: PromoBanner;
  designs: MagazineDesign[];
  packages: ServicePackage[];
  addons: ServiceAddon[];
  coupons: DiscountCoupon[];
}

export default function StorefrontClient({
  settings: initialSettings,
  promoBanner: initialPromoBanner,
  designs: initialDesigns,
  packages: initialPackages,
  addons: initialAddons,
  coupons: initialCoupons,
}: StorefrontClientProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [promoBanner, setPromoBanner] = useState(initialPromoBanner);
  const [designs, setDesigns] = useState(initialDesigns);
  const [packages, setPackages] = useState(initialPackages);
  const [addons, setAddons] = useState(initialAddons);
  const [coupons, setCoupons] = useState(initialCoupons);

  const syncLiveStore = useCallback(async () => {
    try {
      const res = await fetch(`/api/store?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const fresh = await res.json();
      if (fresh.settings) setSettings(fresh.settings);
      if (fresh.promoBanner) setPromoBanner(fresh.promoBanner);
      if (Array.isArray(fresh.designs)) setDesigns(fresh.designs);
      if (Array.isArray(fresh.packages)) setPackages(fresh.packages);
      if (Array.isArray(fresh.addons)) setAddons(fresh.addons);
      if (Array.isArray(fresh.coupons)) setCoupons(fresh.coupons);
    } catch {
      // Ignore transient offline errors
    }
  }, []);

  useEffect(() => {
    const onFocus = () => syncLiveStore();
    const onVisibility = () => {
      if (document.visibilityState === "visible") syncLiveStore();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("tme_store_sync");
      bc.onmessage = () => syncLiveStore();
    } catch {
      // BroadcastChannel unsupported
    }

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      bc?.close();
    };
  }, [syncLiveStore]);
  const [selectedDesignId, setSelectedDesignId] = useState<string | undefined>(
    designs[0]?.id
  );
  const [selectedPackageId, setSelectedPackageId] = useState<
    string | undefined
  >(packages.find((p) => p.popular)?.id || packages[0]?.id);
  const [bannerCoupon, setBannerCoupon] = useState<string | undefined>(
    undefined
  );

  const heroDesign = designs.find((d) => d.featured) || designs[0];

  const scrollToStudio = () => {
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="relative min-h-screen overflow-x-clip paper-grain">
      {/* Real WebGL Three.js 3D Floating Paper Petals & Depth Studio Canvas */}
      <ThreeStudioBackdrop />

      {/* Dynamic Admin-Managed Promo / Discount Banner (Mobile compact!) */}
      {promoBanner.enabled && (
        <div className="relative z-30 bg-[#5B1924] text-[#FAF3EC] px-3 sm:px-4 py-2 text-center text-[11px] sm:text-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="rounded-full bg-[#F4D6DA] text-[#5B1924] px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shrink-0">
              {promoBanner.badge}
            </span>
            <span className="font-medium leading-snug">
              {promoBanner.message}
            </span>
            {promoBanner.couponCode && (
              <button
                type="button"
                onClick={() => {
                  setBannerCoupon(promoBanner.couponCode);
                  scrollToStudio();
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase transition shrink-0"
              >
                <Tag className="w-3 h-3" /> Apply {promoBanner.couponCode}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Glassmorphic Studio Navbar + Mobile Quick-Jump Strip */}
      <header className="sticky top-0 z-40 px-3 sm:px-8 pt-2.5 sm:pt-3">
        <nav className="max-w-7xl mx-auto rounded-2xl sm:rounded-full bg-white/88 border border-[#E8D8CA] px-3 sm:px-6 py-2 sm:py-2.5 shadow-[0_12px_36px_rgba(31,25,27,0.06)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <a href="#" className="flex items-center gap-2.5 min-w-0">
              <div className="shrink-0">
                <TmeSeal size={36} variant="blush" />
              </div>
              <div className="min-w-0">
                <p className="font-serif-editorial text-xl sm:text-2xl font-semibold leading-none tracking-tight text-[#1F191B] whitespace-nowrap">
                  {settings.brandName}
                </p>
                <p className="hidden sm:block text-[9px] uppercase tracking-[0.18em] text-[#7D2938] truncate mt-0.5">
                  {settings.tagline}
                </p>
              </div>
            </a>

            <div className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-[0.15em] text-[#4E3E42]">
              <a href="#editions" className="hover:text-[#5B1924] transition">
                3D Editions
              </a>
              <a href="#real-pages" className="hover:text-[#5B1924] transition">
                Real Pages
              </a>
              <a href="#pricing" className="hover:text-[#5B1924] transition">
                Pricing
              </a>
              <a
                href="#how-it-works"
                className="hover:text-[#5B1924] transition"
              >
                3D Unboxing
              </a>
              <a href="#studio" className="hover:text-[#5B1924] transition">
                3D Customizer
              </a>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <Link
                href="/admin"
                className="hidden sm:inline-flex rounded-full border border-[#E2D1C3] bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold text-[#5E4C50] hover:border-[#5B1924] hover:text-[#5B1924] transition"
              >
                Admin
              </Link>
              <button
                type="button"
                onClick={scrollToStudio}
                className="rounded-full bg-[#1F191B] text-[#FAF5EF] px-4 sm:px-5 py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924] transition shadow-sm whitespace-nowrap"
              >
                Create Yours
              </button>
            </div>
          </div>

          {/* Mobile Thumb-Friendly Quick-Nav Strip */}
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 mt-2 border-t border-[#EFE3D7]">
            {[
              { href: "#editions", label: "3D Editions" },
              { href: "#real-pages", label: "Real Pages" },
              { href: "#pricing", label: "Pricing" },
              { href: "#how-it-works", label: "3D Unboxing" },
              { href: "#studio", label: "3D Studio" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-full bg-[#FAF3EB] border border-[#EAD9CA] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#4E3E42] active:bg-[#5B1924] active:text-white"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/admin"
              className="shrink-0 rounded-full bg-white border border-[#E2D1C3] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#7D2938]"
            >
              Admin
            </Link>
          </div>
        </nav>
      </header>

      {/* IMMERSIVE 3D HERO STAGE */}
      <section className="relative z-10 pt-6 pb-14 sm:pt-16 sm:pb-24 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Editorial Pitch */}
          <motion.div
            initial={{ opacity: 0.95, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-4 sm:space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#F4D6DA]/70 border border-[#E4B8C0] px-3.5 py-1 sm:px-4 sm:py-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#5B1924] shrink-0" />
              <span className="font-handwritten text-base sm:text-lg leading-none text-[#5B1924]">
                A little magazine, a lifetime of memories 🩷
              </span>
            </div>

            <h1 className="font-serif-editorial text-[36px] sm:text-6xl lg:text-[68px] font-semibold leading-[1.03] sm:leading-[0.98] tracking-tight text-[#1F191B]">
              Every Memory Deserves a{" "}
              <span className="italic text-[#7D2938]">Printed Page.</span>
            </h1>

            <p className="text-sm sm:text-lg text-[#56464A] leading-relaxed max-w-xl mx-auto lg:mx-0">
              {settings.subTagline}
            </p>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3.5 pt-1">
              <button
                type="button"
                onClick={scrollToStudio}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 sm:px-7 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] hover:bg-[#441019] transition shadow-[0_14px_32px_rgba(91,25,36,0.26)]"
              >
                <Wand2 className="w-4 h-4" /> Build in 3D Studio
              </button>
              <a
                href="#editions"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-white/90 border border-[#DECBC0] text-[#1F191B] px-6 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.15em] hover:border-[#5B1924] transition"
              >
                Explore 3D Archive <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* Tactile Craftsmanship & Privacy Highlights */}
            <div className="pt-4 grid grid-cols-3 gap-2 sm:gap-4 border-t border-[#E6D7C9] max-w-lg mx-auto lg:mx-0 text-center lg:text-left">
              <div className="rounded-xl bg-white/55 lg:bg-transparent p-2 lg:p-0">
                <p className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#5B1924]">
                  100%
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#665559] leading-tight mt-0.5">
                  Bespoke custom layouts
                </p>
              </div>
              <div className="rounded-xl bg-white/55 lg:bg-transparent p-2 lg:p-0">
                <p className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#5B1924]">
                  Private
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#665559] leading-tight mt-0.5">
                  Zero social posts option
                </p>
              </div>
              <div className="rounded-xl bg-white/55 lg:bg-transparent p-2 lg:p-0">
                <p className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#5B1924]">
                  Pan-India
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#665559] leading-tight mt-0.5">
                  Kraft-sealed delivery
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right: Interactive 3D Physical Magazine Hero */}
          <motion.div
            initial={{ opacity: 0.95, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 flex flex-col items-center"
          >
            {heroDesign && (
              <Magazine3DFlipbook design={heroDesign} showOrbitBadges />
            )}
          </motion.div>
        </div>
      </section>

      {/* CURATED 3D COVERFLOW & SHELF EDITIONS */}
      <Designs3DGallery
        designs={designs}
        onSelectForCustomize={(design) => {
          setSelectedDesignId(design.id);
          scrollToStudio();
        }}
      />

      {/* REAL PRINTED PAGES SHOWCASE FROM @the.memoryedit.in */}
      <RealInstagramShowcase />

      {/* 3D SERVICE PACKAGES & TRANSPARENT PRICING */}
      <section
        id="pricing"
        className="scroll-mt-28 relative z-10 py-14 sm:py-24 px-4 sm:px-8 max-w-7xl mx-auto"
      >
        <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
            <HeartHandshake className="w-3.5 h-3.5" /> Services &amp; Keepsake
            Tiers
          </span>
          <h2 className="font-serif-editorial mt-2.5 text-3xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
            Crafted Around Your{" "}
            <span className="italic text-[#7D2938]">Story &amp; Chapters</span>
          </h2>
          <p className="mt-2 text-xs sm:text-base text-[#5C4C50]">
            Every package includes custom storytelling design, digital proof
            review before printing, and our signature TME kraft-sealed gift
            packaging.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
          {packages.map((pkg) => {
            const savings =
              pkg.originalPrice && pkg.originalPrice > pkg.price
                ? pkg.originalPrice - pkg.price
                : 0;

            return (
              <motion.div
                key={pkg.id}
                whileHover={{ y: -8 }}
                transition={{ type: "spring", stiffness: 180, damping: 18 }}
                className={`perspective-card rounded-3xl p-5 sm:p-8 flex flex-col justify-between border transition-shadow ${
                  pkg.popular
                    ? "bg-[#22191C] text-[#FAF3EC] border-[#5B1924] shadow-[0_22px_55px_rgba(34,25,28,0.26)]"
                    : "bg-white/92 text-[#1F191B] border-[#E7D7C9] shadow-[0_14px_38px_rgba(31,25,27,0.06)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                        pkg.popular
                          ? "bg-[#F4D6DA] text-[#5B1924]"
                          : "bg-[#FAF1F2] text-[#7D2938]"
                      }`}
                    >
                      {pkg.popular ? "Most Loved Tier" : `${pkg.pages} Pages`}
                    </span>
                    {savings > 0 && (
                      <span className="rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold">
                        Save ₹{savings.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif-editorial text-2xl sm:text-3xl font-semibold">
                    {pkg.name}
                  </h3>
                  <p
                    className={`text-xs mt-1 ${
                      pkg.popular ? "text-[#DEC9CE]" : "text-[#68575B]"
                    }`}
                  >
                    {pkg.tagline}
                  </p>

                  <div className="mt-4 sm:mt-5 pb-4 sm:pb-5 border-b border-current/15 flex items-baseline gap-2.5">
                    <span className="font-serif-editorial text-4xl sm:text-5xl font-bold">
                      ₹{pkg.price.toLocaleString("en-IN")}
                    </span>
                    {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                      <span className="text-sm line-through opacity-55">
                        ₹{pkg.originalPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>

                  <p
                    className={`mt-3 text-[11px] uppercase tracking-wider font-semibold ${
                      pkg.popular ? "text-[#F4D6DA]" : "text-[#7D2938]"
                    }`}
                  >
                    {pkg.pages} Custom Pages • {pkg.deliveryDays}
                  </p>

                  <ul className="mt-4 sm:mt-5 space-y-2.5 text-xs sm:text-sm">
                    {pkg.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            pkg.popular ? "text-[#F4D6DA]" : "text-[#7D2938]"
                          }`}
                        />
                        <span className="opacity-90 leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPackageId(pkg.id);
                    scrollToStudio();
                  }}
                  className={`mt-6 sm:mt-8 w-full rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition ${
                    pkg.popular
                      ? "bg-[#F4D6DA] text-[#1F191B] hover:bg-white"
                      : "bg-[#5B1924] text-[#FAF3EC] hover:bg-[#420F18]"
                  }`}
                >
                  Select {pkg.name}
                </button>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE 3D KRAFT ENVELOPE UNBOXING & 5-STEP PROCESS */}
      <KraftEnvelope3D coverImage={heroDesign?.coverImage} />

      {/* LIVE 3D CUSTOM MAGAZINE BUILDER & PRICE/DISCOUNT CALCULATOR */}
      <Configurator3D
        designs={designs}
        packages={packages}
        addons={addons}
        coupons={coupons}
        settings={settings}
        selectedDesignId={selectedDesignId}
        selectedPackageId={selectedPackageId}
        externalCoupon={bannerCoupon}
      />

      {/* PRIVACY PROMISE CALLOUT */}
      <section className="relative z-10 px-4 sm:px-8 pb-14 sm:pb-20 max-w-5xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-r from-[#5B1924] via-[#47131C] to-[#2B1217] text-[#FAF3EC] p-6 sm:p-12 shadow-2xl flex flex-col md:flex-row items-center text-center md:text-left justify-between gap-6 sm:gap-8">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-[#F4D6DA]">
              <ShieldCheck className="w-4 h-4" /> Your Privacy, Our Priority
            </div>
            <h3 className="font-serif-editorial text-2xl sm:text-4xl font-semibold leading-snug">
              “Your memories are yours to share, not ours.”
            </h3>
            <p className="text-xs sm:text-sm text-[#E9D6DA] leading-relaxed">
              {settings.privacyPromise}
            </p>
          </div>
          <div className="shrink-0 flex flex-col items-center gap-2">
            <TmeSeal size={78} variant="blush" />
            <span className="font-handwritten text-lg text-[#F4D6DA]">
              Confidential Keepsake Pledge 🤍
            </span>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-[#E6D7C9] bg-white/80 backdrop-blur-md px-4 sm:px-8 py-9 sm:py-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center text-center sm:text-left justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <TmeSeal size={46} variant="blush" />
            <div>
              <p className="font-serif-editorial text-2xl font-semibold text-[#1F191B]">
                {settings.brandName}
              </p>
              <p className="text-xs text-[#6D5B5F] max-w-md">
                {settings.shippingNote}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-[#4B3B3E]">
            <a
              href={`https://www.instagram.com/${settings.instagramHandle}/`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-4 py-2 text-[#5B1924] hover:bg-[#F4D6DA] transition"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>{" "}
              @{settings.instagramHandle}
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2D2C5] px-4 py-2 text-[#5D4C50] hover:border-[#5B1924] transition"
            >
              <Lock className="w-3.5 h-3.5" /> Studio Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
