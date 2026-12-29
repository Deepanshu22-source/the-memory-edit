"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Tag,
  Wand2,
  X,
} from "lucide-react";
import {
  BrandSettings,
  DiscountCoupon,
  MagazineDesign,
  PromoBanner,
  ServiceAddon,
  ServicePackage,
  Testimonial,
} from "@/types/store";
import ThreeStudioBackdrop from "./ThreeStudioBackdrop";
import TmeSeal from "./TmeSeal";
import Magazine3DFlipbook from "./Magazine3DFlipbook";
import DeliverySlotEstimator from "./DeliverySlotEstimator";
import Designs3DGallery from "./Designs3DGallery";
import RealInstagramShowcase from "./RealInstagramShowcase";
import KraftEnvelope3D from "./KraftEnvelope3D";
import ReviewsSection from "./ReviewsSection";
import Configurator3D from "./Configurator3D";

type MobileTab = "home" | "work" | "pricing" | "studio";

interface StorefrontClientProps {
  settings: BrandSettings;
  promoBanner: PromoBanner;
  designs: MagazineDesign[];
  packages: ServicePackage[];
  addons: ServiceAddon[];
  coupons: DiscountCoupon[];
  testimonials: Testimonial[];
}

export default function StorefrontClient({
  settings: initialSettings,
  promoBanner: initialPromoBanner,
  designs: initialDesigns,
  packages: initialPackages,
  addons: initialAddons,
  coupons: initialCoupons,
  testimonials: initialTestimonials,
}: StorefrontClientProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [promoBanner, setPromoBanner] = useState(initialPromoBanner);
  const [designs, setDesigns] = useState(initialDesigns);
  const [packages, setPackages] = useState(initialPackages);
  const [addons, setAddons] = useState(initialAddons);
  const [coupons, setCoupons] = useState(initialCoupons);
  const [testimonials, setTestimonials] = useState(initialTestimonials);

  const [mobileTab, setMobileTab] = useState<MobileTab>("home");
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [mobilePricingPkgId, setMobilePricingPkgId] = useState<string>(
    initialPackages.find((p) => p.popular)?.id || initialPackages[0]?.id || ""
  );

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
      if (Array.isArray(fresh.testimonials))
        setTestimonials(fresh.testimonials);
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

  // Map anchor hashes (#editions, #pricing, #studio, etc.) to focused mobile tabs
  useEffect(() => {
    const applyHashTab = () => {
      const h = window.location.hash.toLowerCase();
      if (h === "#editions" || h === "#real-pages" || h === "#reviews") {
        setMobileTab("work");
      } else if (h === "#pricing" || h === "#how-it-works") {
        setMobileTab("pricing");
      } else if (h === "#studio") {
        setMobileTab("studio");
      }
    };
    applyHashTab();
    window.addEventListener("hashchange", applyHashTab);
    return () => window.removeEventListener("hashchange", applyHashTab);
  }, []);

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

  const navigateView = (tab: MobileTab, desktopSectionId?: string) => {
    setMobileTab(tab);
    if (typeof window !== "undefined") {
      if (window.innerWidth < 768) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (desktopSectionId) {
        document
          .getElementById(desktopSectionId)
          ?.scrollIntoView({ behavior: "smooth" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const scrollToStudio = () => navigateView("studio", "studio");

  const activeMobilePkg =
    packages.find((p) => p.id === mobilePricingPkgId) ||
    packages.find((p) => p.popular) ||
    packages[0];

  const remainingSlots = Math.min(
    Math.max(1, settings.weeklySlotsTotal || 8),
    Math.max(1, settings.weeklySlotsRemaining ?? 3)
  );
  const totalSlots = Math.max(1, settings.weeklySlotsTotal || 8);

  return (
    <div className="relative min-h-screen overflow-x-clip paper-grain pb-24 md:pb-0">
      {/* Real WebGL Three.js 3D Floating Paper Petals & Depth Studio Canvas */}
      <ThreeStudioBackdrop />

      {/* Slim Single-Line Dismissible Promo Strip */}
      {promoBanner.enabled && !promoDismissed && (
        <div className="relative z-30 bg-[#5B1924] text-[#FAF3EC] px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between sm:justify-center gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="rounded-full bg-[#F4D6DA] text-[#5B1924] px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shrink-0">
                {promoBanner.badge}
              </span>
              <span className="font-medium truncate">{promoBanner.message}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {promoBanner.couponCode && (
                <button
                  type="button"
                  onClick={() => {
                    setBannerCoupon(promoBanner.couponCode);
                    scrollToStudio();
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase transition"
                >
                  <Tag className="w-3 h-3" /> {promoBanner.couponCode}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPromoDismissed(true)}
                className="sm:hidden p-0.5 text-white/75 hover:text-white"
                aria-label="Dismiss offer banner"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slim Single-Row Glassmorphic Studio Navbar (Zero 2nd-row clutter on mobile!) */}
      <header className="sticky top-0 z-40 px-3 sm:px-8 pt-2 sm:pt-3">
        <nav className="max-w-7xl mx-auto rounded-full bg-white/90 border border-[#E8D8CA] px-3 sm:px-6 py-1.5 sm:py-2.5 shadow-[0_10px_30px_rgba(31,25,27,0.06)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigateView("home")}
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-left"
            >
              <div className="shrink-0">
                <TmeSeal size={34} variant="blush" />
              </div>
              <div className="min-w-0">
                <p className="font-serif-editorial text-lg sm:text-2xl font-semibold leading-none tracking-tight text-[#1F191B] whitespace-nowrap">
                  {settings.brandName}
                </p>
                <p className="hidden sm:block text-[9px] uppercase tracking-[0.18em] text-[#7D2938] truncate mt-0.5">
                  {settings.tagline}
                </p>
              </div>
            </button>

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

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={scrollToStudio}
                className="rounded-full bg-[#1F191B] text-[#FAF5EF] px-3.5 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924] transition shadow-sm whitespace-nowrap"
              >
                Create Yours
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* =====================================================================
          MOBILE VIEW 1: HOME (Editorial 3D Welcome — Clean, Airy, Focused)
          ===================================================================== */}
      <div className={mobileTab === "home" ? "block" : "hidden md:block"}>
        <section className="relative z-10 pt-4 pb-8 sm:pt-14 sm:pb-20 px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-12 items-center">
            {/* Block A: Badge + Headline (Always top on mobile, top-left on desktop) */}
            <motion.div
              initial={{ opacity: 0.95, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 lg:col-start-1 lg:row-start-1 space-y-2.5 sm:space-y-4 text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/70 border border-[#E4B8C0] px-3 py-1 sm:px-4 sm:py-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5B1924] shrink-0" />
                <span className="font-handwritten text-base sm:text-lg leading-none text-[#5B1924]">
                  A little magazine, a lifetime of memories 🩷
                </span>
              </div>

              <h1 className="font-serif-editorial text-[32px] sm:text-6xl lg:text-[66px] font-semibold leading-[1.04] sm:leading-[0.98] tracking-tight text-[#1F191B]">
                Every Memory Deserves a{" "}
                <span className="italic text-[#7D2938]">Printed Page.</span>
              </h1>
            </motion.div>

            {/* Block B: Interactive 3D Physical Magazine (Right below headline on mobile so 3D is immediately visible above the fold!) */}
            <motion.div
              initial={{ opacity: 0.95, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 flex flex-col items-center"
            >
              {heroDesign && (
                <Magazine3DFlipbook design={heroDesign} showOrbitBadges />
              )}
            </motion.div>

            {/* Block C: Pitch, Primary CTAs & Craftsmanship Highlights */}
            <div className="lg:col-span-6 lg:col-start-1 lg:row-start-2 space-y-4 sm:space-y-6 text-center lg:text-left">
              <p className="text-xs sm:text-lg text-[#56464A] leading-relaxed max-w-xl mx-auto lg:mx-0 line-clamp-2 sm:line-clamp-none">
                {settings.subTagline}
              </p>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3.5">
                <button
                  type="button"
                  onClick={scrollToStudio}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 sm:px-7 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.15em] hover:bg-[#441019] transition shadow-[0_14px_32px_rgba(91,25,36,0.24)]"
                >
                  <Wand2 className="w-4 h-4" /> Build Yours in 3D Studio
                </button>
                <button
                  type="button"
                  onClick={() => navigateView("work", "editions")}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-white/90 border border-[#DECBC0] text-[#1F191B] px-6 py-3 text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] hover:border-[#5B1924] transition"
                >
                  Browse Real Client Work <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Compact 3-Column Trust & Slot Highlights */}
              <div className="pt-3 grid grid-cols-3 gap-2 sm:gap-4 border-t border-[#E6D7C9] max-w-lg mx-auto lg:mx-0 text-center lg:text-left">
                <div className="rounded-xl bg-white/65 lg:bg-transparent p-2 lg:p-0">
                  <p className="font-serif-editorial text-lg sm:text-2xl font-bold text-[#5B1924]">
                    {remainingSlots}/{totalSlots} Left
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#665559] leading-tight mt-0.5">
                    Weekly slots open
                  </p>
                </div>
                <div className="rounded-xl bg-white/65 lg:bg-transparent p-2 lg:p-0">
                  <p className="font-serif-editorial text-lg sm:text-2xl font-bold text-[#5B1924]">
                    Private
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#665559] leading-tight mt-0.5">
                    Confidential option
                  </p>
                </div>
                <div className="rounded-xl bg-white/65 lg:bg-transparent p-2 lg:p-0">
                  <p className="font-serif-editorial text-lg sm:text-2xl font-bold text-[#5B1924]">
                    Pan-India
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#665559] leading-tight mt-0.5">
                    Kraft-sealed gift
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile App-Like Quick-Explore Directory Cards (Replaces dumping 9 sections below!) */}
          <div className="md:hidden mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigateView("work")}
              className="text-left rounded-2xl bg-white/92 border border-[#E7D7C9] p-3.5 shadow-sm active:scale-[0.99] transition"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1F2] text-[#5B1924]">
                <BookOpen className="w-4 h-4" />
              </span>
              <p className="font-serif-editorial text-lg font-semibold text-[#1F191B] mt-2 leading-tight">
                Real 3D Editions
              </p>
              <p className="text-[11px] text-[#6B5A5E] mt-0.5">
                Flip {designs.length} issues &amp; real IG spreads →
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigateView("pricing")}
              className="text-left rounded-2xl bg-white/92 border border-[#E7D7C9] p-3.5 shadow-sm active:scale-[0.99] transition"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF4EC] text-[#7D2938]">
                <Tag className="w-4 h-4" />
              </span>
              <p className="font-serif-editorial text-lg font-semibold text-[#1F191B] mt-2 leading-tight">
                Pricing &amp; Delivery
              </p>
              <p className="text-[11px] text-[#6B5A5E] mt-0.5">
                From ₹
                {Math.min(...packages.map((p) => p.price)).toLocaleString(
                  "en-IN"
                )}{" "}
                • Check PIN date →
              </p>
            </button>
          </div>
        </section>
      </div>

      {/* =====================================================================
          MOBILE VIEW 2: REAL WORK (3D Client Editions + Real Spreads + Reviews)
          ===================================================================== */}
      <div className={mobileTab === "work" ? "block" : "hidden md:block"}>
        <Designs3DGallery
          designs={designs}
          onSelectForCustomize={(design) => {
            setSelectedDesignId(design.id);
            scrollToStudio();
          }}
        />

        <RealInstagramShowcase />

        <ReviewsSection testimonials={testimonials} designs={designs} />

        {/* Mobile Bottom Next-Step Card inside Real Work tab */}
        <div className="md:hidden px-4 pb-6">
          <button
            type="button"
            onClick={scrollToStudio}
            className="w-full rounded-2xl bg-[#5B1924] text-[#FAF3EC] p-4 flex items-center justify-between shadow-lg"
          >
            <div className="text-left">
              <p className="text-[10px] uppercase tracking-widest text-[#F4D6DA] font-bold">
                Ready to start yours?
              </p>
              <p className="font-serif-editorial text-xl font-semibold">
                Personalize in 3D Studio
              </p>
            </div>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>
        </div>
      </div>

      {/* =====================================================================
          MOBILE VIEW 3: PRICING, PIN DELIVERY & 3D KRAFT UNBOXING
          ===================================================================== */}
      <div className={mobileTab === "pricing" ? "block" : "hidden md:block"}>
        <section
          id="pricing"
          className="scroll-mt-24 relative z-10 py-6 sm:py-20 px-4 sm:px-8 max-w-7xl mx-auto"
        >
          <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
              <HeartHandshake className="w-3.5 h-3.5" /> Services &amp; Keepsake
              Tiers
            </span>
            <h2 className="font-serif-editorial mt-2 text-2xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
              Crafted Around Your{" "}
              <span className="italic text-[#7D2938]">Story &amp; Chapters</span>
            </h2>
            <p className="mt-1.5 text-xs sm:text-base text-[#5C4C50]">
              Includes custom layout design, 3D proof review before printing,
              and kraft-sealed gift packaging.
            </p>
          </div>

          {/* MOBILE SEGMENTED TIER SWITCHER (Shows 1 clean focused tier card instead of 3 tall stacked cards!) */}
          {activeMobilePkg && (
            <div className="md:hidden space-y-3.5">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/90 border border-[#E6D6C8] shadow-sm">
                {packages.map((pkg) => {
                  const active = pkg.id === activeMobilePkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setMobilePricingPkgId(pkg.id)}
                      className={`rounded-xl py-2 px-1.5 text-center transition ${
                        active
                          ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                          : "text-[#4E3E42]"
                      }`}
                    >
                      <p className="text-[11px] font-bold leading-tight truncate">
                        {pkg.name.replace("The ", "").split(" ")[0]}
                        {pkg.popular ? " ★" : ""}
                      </p>
                      <p
                        className={`text-[10px] mt-0.5 ${
                          active ? "text-[#F4D6DA]" : "text-[#7D2938]"
                        }`}
                      >
                        ₹{pkg.price.toLocaleString("en-IN")}
                      </p>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const pkg = activeMobilePkg;
                const savings =
                  pkg.originalPrice && pkg.originalPrice > pkg.price
                    ? pkg.originalPrice - pkg.price
                    : 0;
                return (
                  <div
                    className={`rounded-3xl p-5 border shadow-lg ${
                      pkg.popular
                        ? "bg-[#22191C] text-[#FAF3EC] border-[#5B1924]"
                        : "bg-white/95 text-[#1F191B] border-[#E7D7C9]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                          pkg.popular
                            ? "bg-[#F4D6DA] text-[#5B1924]"
                            : "bg-[#FAF1F2] text-[#7D2938]"
                        }`}
                      >
                        {pkg.popular
                          ? "Most Loved Tier"
                          : `${pkg.pages} Custom Pages`}
                      </span>
                      {savings > 0 && (
                        <span className="rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold">
                          Save ₹{savings.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif-editorial text-2xl font-semibold">
                      {pkg.name}
                    </h3>
                    <p
                      className={`text-xs mt-0.5 ${
                        pkg.popular ? "text-[#DEC9CE]" : "text-[#68575B]"
                      }`}
                    >
                      {pkg.tagline}
                    </p>

                    <div className="mt-3.5 pb-3.5 border-b border-current/15 flex items-baseline justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif-editorial text-4xl font-bold">
                          ₹{pkg.price.toLocaleString("en-IN")}
                        </span>
                        {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                          <span className="text-xs line-through opacity-55">
                            ₹{pkg.originalPrice.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] uppercase tracking-wider font-semibold ${
                          pkg.popular ? "text-[#F4D6DA]" : "text-[#7D2938]"
                        }`}
                      >
                        {pkg.pages} Pages • {pkg.deliveryDays}
                      </span>
                    </div>

                    <ul className="mt-3.5 space-y-2 text-xs">
                      {pkg.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              pkg.popular ? "text-[#F4D6DA]" : "text-[#7D2938]"
                            }`}
                          />
                          <span className="opacity-90 leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPackageId(pkg.id);
                        scrollToStudio();
                      }}
                      className={`mt-5 w-full rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${
                        pkg.popular
                          ? "bg-[#F4D6DA] text-[#1F191B] hover:bg-white"
                          : "bg-[#5B1924] text-[#FAF3EC] hover:bg-[#420F18]"
                      }`}
                    >
                      Customize {pkg.name} →
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {/* DESKTOP 3-COLUMN SIDE-BY-SIDE TIER CARDS */}
          <div className="hidden md:grid md:grid-cols-3 gap-5 sm:gap-8">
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

        <DeliverySlotEstimator
          settings={settings}
          onJumpToStudio={scrollToStudio}
        />

        <KraftEnvelope3D coverImage={heroDesign?.coverImage} />
      </div>

      {/* =====================================================================
          MOBILE VIEW 4: 3D STUDIO (Guided 4-Step Magazine Customizer)
          ===================================================================== */}
      <div className={mobileTab === "studio" ? "block" : "hidden md:block"}>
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
      </div>

      {/* PRIVACY PROMISE CALLOUT (Shown on Home tab on mobile + always on desktop) */}
      <section
        className={`${
          mobileTab === "home" ? "block" : "hidden md:block"
        } relative z-10 px-4 sm:px-8 pb-8 sm:pb-20 max-w-5xl mx-auto`}
      >
        <div className="rounded-3xl bg-gradient-to-r from-[#5B1924] via-[#47131C] to-[#2B1217] text-[#FAF3EC] p-5 sm:p-12 shadow-2xl flex flex-col md:flex-row items-center text-center md:text-left justify-between gap-4 sm:gap-8">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-[#F4D6DA]">
              <ShieldCheck className="w-3.5 h-3.5" /> Your Privacy, Our Priority
            </div>
            <h3 className="font-serif-editorial text-xl sm:text-4xl font-semibold leading-snug">
              “Your memories are yours to share, not ours.”
            </h3>
            <p className="text-xs sm:text-sm text-[#E9D6DA] leading-relaxed">
              {settings.privacyPromise}
            </p>
          </div>
          <div className="hidden sm:flex shrink-0 flex-col items-center gap-2">
            <TmeSeal size={74} variant="blush" />
            <span className="font-handwritten text-lg text-[#F4D6DA]">
              Confidential Keepsake Pledge 🤍
            </span>
          </div>
        </div>
      </section>

      {/* COMPACT FOOTER */}
      <footer className="relative z-10 border-t border-[#E6D7C9] bg-white/80 backdrop-blur-md px-4 sm:px-8 py-6 sm:py-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center text-center sm:text-left justify-between gap-3.5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <TmeSeal size={38} variant="blush" />
            <div>
              <p className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
                {settings.brandName}
              </p>
              <p className="text-[11px] sm:text-xs text-[#6D5B5F] max-w-md">
                {settings.shippingNote}
              </p>
            </div>
          </div>

          <a
            href={`https://www.instagram.com/${settings.instagramHandle}/`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-4 py-2 text-xs font-semibold text-[#5B1924] hover:bg-[#F4D6DA] transition"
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
        </div>
      </footer>

      {/* =====================================================================
          NATIVE APP-STYLE FROSTED GLASS BOTTOM TAB DOCK (MOBILE ONLY < 768px)
          ===================================================================== */}
      <nav
        aria-label="Mobile sections"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF5EF]/95 backdrop-blur-xl border-t border-[#E5D4C6] shadow-[0_-8px_30px_rgba(31,25,27,0.09)] px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {(
            [
              { id: "home", label: "Home", icon: Sparkles },
              { id: "work", label: "Real Work", icon: BookOpen },
              { id: "pricing", label: "Pricing", icon: Tag },
              { id: "studio", label: "3D Studio", icon: Wand2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateView(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 px-1 transition ${
                  active
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#5D4C50] active:bg-[#F3E7DC]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-semibold tracking-wide leading-none mt-0.5">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
