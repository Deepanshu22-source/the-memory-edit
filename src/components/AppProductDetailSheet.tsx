"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ExternalLink,
  Flame,
  Heart,
  Images,
  Lock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Truck,
  Wand2,
} from "lucide-react";
import {
  BrandSettings,
  DiscountCoupon,
  MagazineDesign,
  ServicePackage,
  Testimonial,
} from "@/types/store";
import { computeDeliveryEstimate } from "@/lib/deliveryEstimate";
import Magazine3DFlipbook from "./Magazine3DFlipbook";

interface AppProductDetailSheetProps {
  design: MagazineDesign;
  packages: ServicePackage[];
  coupons: DiscountCoupon[];
  settings: BrandSettings;
  testimonials: Testimonial[];
  deliveryPin: string;
  onOpenPinPicker: () => void;
  clippedCouponCode?: string;
  onClipCoupon: (code: string) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
  onBack: () => void;
  onProceedToCustomize: (opts: {
    designId: string;
    packageId: string;
    couponCode?: string;
  }) => void;
}

export default function AppProductDetailSheet({
  design,
  packages,
  coupons,
  settings,
  testimonials,
  deliveryPin,
  onOpenPinPicker,
  clippedCouponCode,
  onClipCoupon,
  isWishlisted = false,
  onToggleWishlist,
  onBack,
  onProceedToCustomize,
}: AppProductDetailSheetProps) {
  const [mediaMode, setMediaMode] = useState<"3d" | "photos">("3d");
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    packages.find((p) => p.popular)?.id || packages[0]?.id || ""
  );
  const [expressProof, setExpressProof] = useState(false);

  const selectedPkg =
    packages.find((p) => p.id === selectedPkgId) || packages[0];

  // Collect all unique real photos from this edition's cover + spreads
  const galleryPhotos = useMemo(() => {
    const urls: { url: string; label: string }[] = [
      { url: design.coverImage, label: "Front Cover" },
    ];
    for (const sp of design.spreads || []) {
      if (sp.leftImage) {
        urls.push({ url: sp.leftImage, label: sp.heading || sp.pageLabel });
      }
      if (sp.rightImage) {
        urls.push({ url: sp.rightImage, label: sp.heading || sp.pageLabel });
      }
    }
    if (design.backCoverImage) {
      urls.push({ url: design.backCoverImage, label: "Back Cover" });
    }
    const seen = new Set<string>();
    return urls.filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });
  }, [design]);

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Best eligible coupon for this package price
  const bestCoupon = useMemo(() => {
    if (!coupons || coupons.length === 0) return undefined;
    if (clippedCouponCode) {
      const match = coupons.find(
        (c) => c.code.toUpperCase() === clippedCouponCode.toUpperCase()
      );
      if (match) return match;
    }
    return coupons[0];
  }, [coupons, clippedCouponCode]);

  const isCouponApplied =
    Boolean(bestCoupon) &&
    Boolean(clippedCouponCode) &&
    clippedCouponCode?.toUpperCase() === bestCoupon?.code.toUpperCase();

  const priceCalc = useMemo(() => {
    const base = selectedPkg?.price || design.startingPrice;
    const mrp =
      selectedPkg?.originalPrice && selectedPkg.originalPrice > base
        ? selectedPkg.originalPrice
        : Math.round(base / 0.85);

    let couponDiscount = 0;
    if (
      isCouponApplied &&
      bestCoupon &&
      base >= (bestCoupon.minOrderAmount || 0)
    ) {
      couponDiscount =
        bestCoupon.type === "percentage"
          ? Math.round((base * bestCoupon.value) / 100)
          : bestCoupon.value;
    }

    const finalPrice = Math.max(0, base - couponDiscount);
    const totalOffPercent = Math.round(((mrp - finalPrice) / mrp) * 100);

    return {
      base,
      mrp,
      couponDiscount,
      finalPrice,
      totalOffPercent,
      couponEligible: bestCoupon
        ? base >= (bestCoupon.minOrderAmount || 0)
        : false,
    };
  }, [selectedPkg, design.startingPrice, isCouponApplied, bestCoupon]);

  const delivery = useMemo(
    () =>
      computeDeliveryEstimate(
        deliveryPin,
        settings.standardProofDays,
        expressProof
      ),
    [deliveryPin, settings.standardProofDays, expressProof]
  );

  const remainingSlots = Math.min(
    Math.max(1, settings.weeklySlotsTotal || 8),
    Math.max(1, settings.weeklySlotsRemaining ?? 3)
  );

  return (
    <div className="relative z-20 max-w-6xl mx-auto px-3.5 sm:px-8 pt-2 pb-28 md:pb-16">
      {/* Top App Product Navigation Bar */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#E5D5C7] px-3.5 py-1.5 text-xs font-semibold text-[#1F191B] shadow-sm hover:border-[#5B1924] transition"
        >
          <ArrowLeft className="w-4 h-4 text-[#5B1924]" />
          <span>Back to Shop</span>
        </button>

        <div className="flex items-center gap-2">
          {onToggleWishlist && (
            <button
              type="button"
              onClick={onToggleWishlist}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                isWishlisted
                  ? "bg-[#FAF1F2] border-[#5B1924] text-[#5B1924]"
                  : "bg-white/95 border-[#E5D5C7] text-[#4E3E42]"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isWishlisted ? "fill-[#8D2A32] text-[#8D2A32]" : ""
                }`}
              />
              <span>{isWishlisted ? "Saved" : "Save"}</span>
            </button>
          )}
          {design.instagramUrl && (
            <a
              href={design.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white/95 border border-[#E5D5C7] px-3 py-1.5 text-[11px] font-semibold text-[#5B1924]"
            >
              <span>Real IG Reel/Post</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Main Amazon / App-Style 2-Column Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-9 items-start">
        {/* LEFT: Product Media Gallery (Interactive 3D Book <-> Real Spread Photos) */}
        <div className="lg:col-span-6 lg:sticky lg:top-20 rounded-3xl bg-white/95 border border-[#E7D7C9] p-3.5 sm:p-6 shadow-[0_14px_40px_rgba(31,25,27,0.06)]">
          {/* Media Mode Segmented Toggle */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="inline-flex rounded-full bg-[#FAF3EB] border border-[#E7D7C8] p-0.5">
              <button
                type="button"
                onClick={() => setMediaMode("3d")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  mediaMode === "3d"
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#5A484C]"
                }`}
              >
                <BookOpen className="w-3 h-3" /> Interactive 3D
              </button>
              <button
                type="button"
                onClick={() => setMediaMode("photos")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  mediaMode === "photos"
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#5A484C]"
                }`}
              >
                <Images className="w-3 h-3" /> Photos ({galleryPhotos.length})
              </button>
            </div>

            <span className="rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-2.5 py-0.5 text-[10px] font-bold text-[#5B1924]">
              {design.category}
            </span>
          </div>

          {mediaMode === "3d" ? (
            <div className="py-1">
              <Magazine3DFlipbook
                design={design}
                pageCount={selectedPkg?.pages || design.recommendedPages}
                compact
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="aspect-[3/4] max-h-[370px] mx-auto rounded-2xl overflow-hidden bg-[#F5ECE2] border border-[#EADCD0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    galleryPhotos[activePhotoIdx]?.url || design.coverImage
                  }
                  alt={galleryPhotos[activePhotoIdx]?.label || design.title}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {galleryPhotos.map((ph, idx) => (
                  <button
                    key={ph.url + idx}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`shrink-0 h-14 w-11 rounded-lg overflow-hidden border-2 transition ${
                      idx === activePhotoIdx
                        ? "border-[#5B1924] scale-105 shadow-sm"
                        : "border-[#E6D7C8] opacity-70"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ph.url}
                      alt={ph.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: E-Commerce Product Details, Tier Variants, Coupon & Delivery */}
        <div className="lg:col-span-6 space-y-4">
          {/* Title, Rating & Stock Urgency Card */}
          <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 rounded-md bg-emerald-700 text-white px-2 py-0.5 text-[11px] font-bold">
                <span>4.9</span>
                <Star className="w-3 h-3 fill-white" />
                <span className="font-normal text-white/90 ml-0.5">
                  | Verified Keepsake
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8D2A32]">
                <Flame className="w-3.5 h-3.5" /> Only {remainingSlots} slots
                left this week
              </span>
            </div>

            <div>
              <h1 className="font-serif-editorial text-2xl sm:text-4xl font-semibold text-[#1F191B] leading-tight">
                {design.title}
              </h1>
              <p className="text-xs text-[#6A585C] mt-0.5">{design.tagline}</p>
            </div>

            {/* Amazon-Style Price + 15% Discount Block */}
            <div className="pt-1 border-t border-[#EFE3D7]">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="rounded-md bg-emerald-700 text-white px-2 py-0.5 text-xs font-bold">
                  {priceCalc.totalOffPercent}% OFF
                </span>
                <span className="font-serif-editorial text-3xl sm:text-4xl font-bold text-[#1F191B]">
                  ₹{priceCalc.finalPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-xs text-[#7D6B6F]">
                  M.R.P.:{" "}
                  <span className="line-through">
                    ₹{priceCalc.mrp.toLocaleString("en-IN")}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-[#665458] mt-1">
                ✓ Price after 15% discount • +₹{settings.shippingCharge ?? 79}{" "}
                PAN-India shipping (Free for bulk orders!)
              </p>
            </div>

            {/* Amazon-Style 1-Tap Green Coupon Checkbox */}
            {bestCoupon && (
              <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 p-3 flex items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                  <input
                    type="checkbox"
                    checked={isCouponApplied && priceCalc.couponEligible}
                    disabled={!priceCalc.couponEligible}
                    onChange={() =>
                      onClipCoupon(isCouponApplied ? "" : bestCoupon.code)
                    }
                    className="h-4 w-4 accent-emerald-700 rounded cursor-pointer shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="rounded bg-emerald-700 text-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                        Coupon: {bestCoupon.code}
                      </span>
                      <span className="text-xs font-bold text-emerald-900">
                        {bestCoupon.label}
                      </span>
                    </div>
                    <p className="text-[10px] text-emerald-800 truncate mt-0.5">
                      {priceCalc.couponEligible
                        ? isCouponApplied
                          ? `✓ Extra ₹${priceCalc.couponDiscount} saved on this tier!`
                          : "Tap checkbox to apply instant studio savings"
                        : `Valid on orders ₹${bestCoupon.minOrderAmount}+ (pick Classic or Heirloom)`}
                    </p>
                  </div>
                </label>
                <Tag className="w-4 h-4 text-emerald-700 shrink-0" />
              </div>
            )}

            {/* Variant Selector: All 5 Official Packages (Pages & Sides) */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#1F191B]">
                  Pick Your Package:
                </span>
                <span className="text-[11px] font-semibold text-[#7D2938]">
                  {selectedPkg?.pages} Pages (
                  {selectedPkg?.sides || (selectedPkg?.pages || 4) * 2} Sides)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {packages.map((pkg) => {
                  const active = pkg.id === selectedPkg?.id;
                  const sides = pkg.sides || pkg.pages * 2;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`rounded-2xl p-2.5 text-left border transition relative ${
                        active
                          ? "border-[#5B1924] bg-[#FAF1F2] ring-1 ring-[#5B1924]"
                          : "border-[#E5D5C7] bg-white hover:border-[#C59BA4]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-[#1F191B] leading-tight">
                          {pkg.pages} Pages
                        </p>
                        {pkg.popular && (
                          <span className="rounded bg-[#5B1924] text-white px-1.5 py-0.5 text-[8px] font-bold uppercase">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-[#6E5C60]">
                        {sides} Printed Sides
                      </p>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-xs sm:text-sm font-bold text-[#5B1924]">
                          ₹{pkg.price.toLocaleString("en-IN")}
                        </span>
                        {pkg.originalPrice && (
                          <span className="text-[10px] line-through text-[#8B787C]">
                            ₹{pkg.originalPrice}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Delivery App Location & Timeline Card */}
          <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenPinPicker}
                className="flex items-center gap-1.5 text-xs font-bold text-[#5B1924] hover:underline text-left"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>
                  {delivery.isValidPin
                    ? `Deliver to ${delivery.cleanPin} (${delivery.regionLabel})`
                    : "Deliver to India — Tap to enter PIN code"}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenPinPicker}
                className="text-[11px] font-bold text-[#7D2938] shrink-0"
              >
                Change
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#FAF4EC] border border-[#EAE0D4] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#7A6569]">
                  PAN-India Shipping
                </p>
                <p className="text-sm font-bold text-[#1F191B] mt-0.5">
                  ₹{settings.shippingCharge ?? 79}
                </p>
                <p className="text-[10px] text-emerald-700 font-semibold">
                  Free for bulk orders!
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF1F2] border border-[#E8C8CF] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#7D2938] flex items-center gap-1">
                  <Truck className="w-3 h-3" /> Delivery Time
                </p>
                <p className="text-sm font-bold text-[#5B1924] mt-0.5">
                  10–15 Days
                </p>
                <p className="text-[10px] text-[#6B5A5E]">
                  Est. {delivery.deliveryWindow}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpressProof((v) => !v)}
              className={`w-full rounded-xl px-3 py-2 text-xs font-semibold border flex items-center justify-between transition ${
                expressProof
                  ? "bg-[#5B1924] text-white border-[#5B1924]"
                  : "bg-[#FAF7F3] text-[#4E3D41] border-[#E6D7C9]"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Need it sooner? Preview 48-Hour Express Fast-Track
              </span>
              <span className="text-[10px] font-bold uppercase">
                {expressProof ? "Active" : "Try"}
              </span>
            </button>
          </div>

          {/* App Trust Badges Strip (4-Icon Grid like Amazon/Nykaa) */}
          <div className="grid grid-cols-4 gap-2 rounded-2xl bg-white/90 border border-[#E7D7C9] p-3 text-center">
            {[
              { icon: Wand2, label: "100% Custom Layout" },
              { icon: BookOpen, label: "Free 3D Proofing" },
              { icon: Lock, label: "Private Vault" },
              { icon: PackageCheck, label: "Kraft Gift Sleeve" },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.label} className="flex flex-col items-center gap-1">
                  <span className="h-8 w-8 rounded-full bg-[#FAF1F2] text-[#5B1924] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-medium text-[#4A393D] leading-tight">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* About This Edition & Package Features */}
          <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-[#1F191B]">
              Product Highlights &amp; What’s Inside
            </h2>
            <p className="text-xs text-[#58484C] leading-relaxed">
              {design.description}
            </p>
            {selectedPkg && (
              <ul className="space-y-1.5 pt-1 border-t border-[#EFE3D7] text-xs text-[#3C2E31]">
                {selectedPkg.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="rounded-2xl bg-[#22191C] text-[#FAF3EC] p-3.5 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#F4D6DA] shrink-0" />
              <p className="text-[11px] leading-snug text-[#EAD7DC]">
                <strong className="text-white">
                  100% Privacy Guarantee:
                </strong>{" "}
                Enable Free Private Vault at checkout and we will never post a
                single page on Instagram.
              </p>
            </div>
          </div>

          {/* Compact Buyer Reviews Preview */}
          {testimonials.length > 0 && (
            <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1F191B]">
                  Verified Customer Reviews
                </h3>
                <span className="text-xs font-bold text-emerald-700">
                  4.9 ★
                </span>
              </div>
              <div className="space-y-2.5">
                {testimonials.slice(0, 2).map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#1F191B]">
                        {rev.customerName} • {rev.city}
                      </span>
                      <span className="text-amber-600 font-bold">★★★★★</span>
                    </div>
                    <p className="text-xs text-[#4C3C40] leading-snug">
                      “{rev.quote}”
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Desktop Primary Action Button */}
          <div className="hidden md:block pt-1">
            <button
              type="button"
              onClick={() =>
                onProceedToCustomize({
                  designId: design.id,
                  packageId: selectedPkg?.id || "",
                  couponCode:
                    isCouponApplied && priceCalc.couponEligible
                      ? bestCoupon?.code
                      : undefined,
                })
              }
              className="w-full rounded-full bg-[#5B1924] text-[#FAF3EC] py-4 px-6 text-sm font-bold uppercase tracking-wider hover:bg-[#44111A] transition shadow-xl flex items-center justify-center gap-2"
            >
              <Wand2 className="w-4 h-4" />
              <span>
                Personalize &amp; Order • ₹
                {priceCalc.finalPrice.toLocaleString("en-IN")}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE STICKY PRODUCT BUY / CUSTOMIZE ACTION BAR (Above Bottom Nav, Just Like Amazon / Nykaa!) */}
      <div className="md:hidden fixed bottom-[58px] inset-x-0 z-30 bg-white/98 backdrop-blur-xl border-t border-[#E6D5C7] px-4 py-2.5 shadow-[0_-8px_25px_rgba(31,25,27,0.08)] flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif-editorial text-2xl font-bold text-[#1F191B] leading-none">
              ₹{priceCalc.finalPrice.toLocaleString("en-IN")}
            </span>
            <span className="text-[11px] line-through text-[#8B787C]">
              ₹{priceCalc.mrp.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
            {selectedPkg?.pages}P (
            {selectedPkg?.sides || (selectedPkg?.pages || 4) * 2} Sides) • +₹
            {settings.shippingCharge ?? 79} Shipping • 10–15 Days
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onProceedToCustomize({
              designId: design.id,
              packageId: selectedPkg?.id || "",
              couponCode:
                isCouponApplied && priceCalc.couponEligible
                  ? bestCoupon?.code
                  : undefined,
            })
          }
          className="rounded-full bg-[#5B1924] text-[#FAF3EC] px-5 py-3 text-xs font-bold uppercase tracking-wider shadow-md active:scale-[0.98] transition flex items-center gap-1.5 shrink-0"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>Customize Now</span>
        </button>
      </div>
    </div>
  );
}
