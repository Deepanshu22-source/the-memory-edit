"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Gift,
  ImagePlus,
  Loader2,
  Lock,
  MessageCircle,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  BrandSettings,
  CustomerUploadedPhoto,
  DiscountCoupon,
  MagazineDesign,
  OrderInquiry,
  ServiceAddon,
  ServicePackage,
} from "@/types/store";
import Magazine3DFlipbook from "./Magazine3DFlipbook";

const COVER_SWATCHES = [
  { name: "Crimson Wine", hex: "#8D2A32" },
  { name: "Signature Blush", hex: "#E6C6CE" },
  { name: "Noir Editorial", hex: "#261D20" },
  { name: "Newsprint Grey", hex: "#D8D6D2" },
  { name: "Emerald Heirloom", hex: "#1E3B32" },
  { name: "Champagne Linen", hex: "#EAE0D2" },
];

function copyTextSynchronously(text: string): boolean {
  let copied = false;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    copied = document.execCommand("copy");
    document.body.removeChild(ta);
  } catch {
    // Fallback to async clipboard below
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
    copied = true;
  }
  return copied;
}

interface Configurator3DProps {
  designs: MagazineDesign[];
  packages: ServicePackage[];
  addons: ServiceAddon[];
  coupons: DiscountCoupon[];
  settings: BrandSettings;
  selectedDesignId?: string;
  selectedPackageId?: string;
  externalCoupon?: string;
}

export default function Configurator3D({
  designs,
  packages,
  addons,
  coupons,
  settings,
  selectedDesignId,
  selectedPackageId,
  externalCoupon,
}: Configurator3DProps) {
  const [designId, setDesignId] = useState(
    selectedDesignId || designs[0]?.id || ""
  );
  const [packageId, setPackageId] = useState(
    selectedPackageId ||
      packages.find((p) => p.popular)?.id ||
      packages[0]?.id ||
      ""
  );
  const [extraPages, setExtraPages] = useState(0);
  const [customTitle, setCustomTitle] = useState("");
  const [customSubtitle, setCustomSubtitle] = useState("");
  const [coverColor, setCoverColor] = useState(
    designs[0]?.coverBg || "#8D2A32"
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([
    "addon-privacy",
  ]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  // Direct camera-roll photo uploads
  const [uploadedPhotos, setUploadedPhotos] = useState<CustomerUploadedPhoto[]>(
    []
  );
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState("");

  // Optional UPI Slot Booking / Full Payment
  const [paymentOption, setPaymentOption] = useState<
    "pay_after_dm" | "slot_advance" | "full_upi"
  >("pay_after_dm");
  const [paymentUtr, setPaymentUtr] = useState("");
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState("");
  const [uploadingPaymentShot, setUploadingPaymentShot] = useState(false);

  // Customer order brief fields
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [occasion, setOccasion] = useState("");
  const [occasionDate, setOccasionDate] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [driveLink, setDriveLink] = useState("");
  const [storyNotes, setStoryNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [redirectingToIg, setRedirectingToIg] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderInquiry | null>(
    null
  );
  const [copiedBrief, setCopiedBrief] = useState(false);

  useEffect(() => {
    if (selectedDesignId) {
      setDesignId(selectedDesignId);
      const found = designs.find((d) => d.id === selectedDesignId);
      if (found) setCoverColor(found.coverBg);
    }
  }, [selectedDesignId, designs]);

  useEffect(() => {
    if (selectedPackageId) {
      setPackageId(selectedPackageId);
    }
  }, [selectedPackageId]);

  useEffect(() => {
    if (externalCoupon) {
      setCouponInput(externalCoupon);
      setAppliedCouponCode(externalCoupon.toUpperCase());
      setCouponFeedback(`Promo code ${externalCoupon.toUpperCase()} applied!`);
    }
  }, [externalCoupon]);

  const activeDesign = useMemo(
    () => designs.find((d) => d.id === designId) || designs[0],
    [designs, designId]
  );

  const activePackage = useMemo(
    () => packages.find((p) => p.id === packageId) || packages[0],
    [packages, packageId]
  );

  const dynamicAccentColor = useMemo(() => {
    const hex = coverColor.replace("#", "");
    if (hex.length !== 6) return "#FAF2EA";
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? "#1F191B" : "#FAF2EA";
  }, [coverColor]);

  const previewDesign: MagazineDesign | undefined = useMemo(() => {
    if (!activeDesign) return undefined;
    return {
      ...activeDesign,
      coverBg: coverColor,
      accentColor: dynamicAccentColor,
      spineColor: coverColor,
    };
  }, [activeDesign, coverColor, dynamicAccentColor]);

  const pricing = useMemo(() => {
    const basePrice = activePackage?.price || 0;
    const basePages = activePackage?.pages || 20;
    const extraSpreads = Math.ceil(extraPages / 2);
    const extraCost = extraSpreads * settings.extraSpreadPrice;

    const chosenAddons = addons.filter((a) => selectedAddonIds.includes(a.id));
    const addonsCost = chosenAddons.reduce((sum, a) => sum + a.price, 0);
    const subtotal = basePrice + extraCost + addonsCost;

    let discountAmount = 0;
    let matchedCoupon: DiscountCoupon | undefined;

    if (appliedCouponCode) {
      const found = coupons.find(
        (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()
      );
      if (found && subtotal >= found.minOrderAmount) {
        matchedCoupon = found;
        discountAmount =
          found.type === "percentage"
            ? Math.round((subtotal * found.value) / 100)
            : found.value;
        discountAmount = Math.min(discountAmount, subtotal);
      }
    }

    return {
      basePrice,
      basePages,
      totalPages: basePages + extraPages,
      extraSpreads,
      extraCost,
      chosenAddons,
      addonsCost,
      subtotal,
      matchedCoupon,
      discountAmount,
      finalTotal: Math.max(0, subtotal - discountAmount),
    };
  }, [
    activePackage,
    extraPages,
    settings.extraSpreadPrice,
    addons,
    selectedAddonIds,
    appliedCouponCode,
    coupons,
  ]);

  const upiDueAmount =
    paymentOption === "slot_advance"
      ? settings.slotAdvanceAmount || 499
      : paymentOption === "full_upi"
      ? pricing.finalTotal
      : 0;

  const upiUri = useMemo(() => {
    if (!settings.upiId || upiDueAmount <= 0) return "";
    const params = new URLSearchParams({
      pa: settings.upiId.trim(),
      pn: settings.upiPayeeName || settings.brandName || "The Memory Edit",
      am: String(upiDueAmount),
      cu: "INR",
      tn: "The Memory Edit Custom Magazine",
    });
    return `upi://pay?${params.toString()}`;
  }, [settings.upiId, settings.upiPayeeName, settings.brandName, upiDueAmount]);

  const handlePhotoBatchUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files).slice(0, 35 - uploadedPhotos.length);
    if (list.length === 0) return;

    setUploadingPhotos(true);
    const newlyUploaded: CustomerUploadedPhoto[] = [];

    try {
      for (let i = 0; i < list.length; i++) {
        setUploadProgressText(`Uploading photo ${i + 1} of ${list.length}...`);
        const fd = new FormData();
        fd.append("file", list[i]);
        fd.append("folder", "photos");
        const res = await fetch("/api/upload/client", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          newlyUploaded.push({
            id: `ph-${Date.now()}-${i}`,
            url: data.url,
            name: data.name || list[i].name,
            uploadedAt: new Date().toISOString(),
          });
        }
      }
      setUploadedPhotos((prev) => [...prev, ...newlyUploaded]);
    } finally {
      setUploadingPhotos(false);
      setUploadProgressText("");
    }
  };

  const handlePaymentScreenshotUpload = async (file?: File) => {
    if (!file) return;
    setUploadingPaymentShot(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "payments");
      const res = await fetch("/api/upload/client", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setPaymentScreenshotUrl(data.url);
      }
    } finally {
      setUploadingPaymentShot(false);
    }
  };

  const handleApplyCoupon = (codeToTry?: string) => {
    const code = (codeToTry ?? couponInput).trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode("");
      setCouponFeedback(null);
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setCouponFeedback("Invalid or expired promo code.");
      return;
    }
    if (pricing.subtotal < found.minOrderAmount) {
      setCouponFeedback(
        `Add ₹${found.minOrderAmount - pricing.subtotal} more to unlock ${code} (Min ₹${found.minOrderAmount}).`
      );
      setAppliedCouponCode(code);
      return;
    }
    setCouponInput(code);
    setAppliedCouponCode(code);
    setCouponFeedback(`Unlocked: ${found.label}!`);
  };

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const formatShareMessage = (order: OrderInquiry) => {
    const siteOrigin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://the-memory-edit.vercel.app";

    const colorMatch = COVER_SWATCHES.find(
      (s) => s.hex.toLowerCase() === order.coverColor.toLowerCase()
    );
    const colorLabel = colorMatch
      ? `${colorMatch.name} (${order.coverColor})`
      : order.coverColor;

    const lines = [
      `Hi The Memory Edit! 🩷 Here are my custom magazine details from your website:`,
      `🔗 Order Card, Photos & Tracker: ${siteOrigin}/order/${order.id}`,
      ``,
      `📌 Order Ref: ${order.id}`,
      `👤 Name: ${order.customerName}`,
      `📱 Phone / WhatsApp: ${order.phone}${
        order.pinCode ? ` (PIN: ${order.pinCode})` : ""
      }`,
      `🎉 Occasion: ${order.occasion}${
        order.occasionDate ? ` (Target Date: ${order.occasionDate})` : ""
      }`,
      ``,
      `📖 Edition Style: ${order.designTitle}`,
      `📦 Package: ${order.packageName} — ${order.totalPages} Pages${
        order.extraPages > 0 ? ` (+${order.extraPages} extra pages)` : ""
      }`,
      `🖋️ Cover Title: "${order.customCoverTitle}"`,
      `✨ Cover Subtitle: "${order.customCoverSubtitle}"`,
      `🎨 Cover Color: ${colorLabel}`,
      `🔒 Privacy: ${
        order.keepPrivate
          ? "Private Vault (Please do NOT post online)"
          : "Standard"
      }`,
      order.selectedAddons.length > 0
        ? `🎀 Add-ons: ${order.selectedAddons
            .map((a) => `${a.name}${a.price > 0 ? ` (+₹${a.price})` : " (Free)"}`)
            .join(", ")}`
        : "",
      order.couponCode
        ? `🏷️ Promo Code: ${order.couponCode} (-₹${order.discountAmount.toLocaleString(
            "en-IN"
          )})`
        : "",
      `💰 Estimated Total: ₹${order.finalTotal.toLocaleString("en-IN")}`,
      order.paymentOption && order.paymentOption !== "pay_after_dm"
        ? `💳 Payment Mode: ${
            order.paymentOption === "slot_advance"
              ? `Slot Advance ₹${order.paymentDeclaredAmount}`
              : `Full UPI ₹${order.paymentDeclaredAmount}`
          }${order.paymentUtr ? ` (UTR: ${order.paymentUtr})` : ""}${
            order.paymentScreenshotUrl ? " [Screenshot Attached on Order Card]" : ""
          }`
        : "",
      order.uploadedPhotos && order.uploadedPhotos.length > 0
        ? `📸 Direct Uploaded Photos: ${order.uploadedPhotos.length} photos attached on Order Card`
        : "",
      order.driveLink ? `📂 Google Drive Photos: ${order.driveLink}` : "",
      order.storyNotes
        ? `💌 What I Need / Story Details:\n${order.storyNotes}`
        : "",
    ].filter((line, idx, arr) => {
      if (line === "" && arr[idx - 1] === "") return false;
      return line !== "" || idx === 2 || idx === 7;
    });
    return lines.join("\n");
  };

  const getInstagramDmUrl = (order: OrderInquiry, fullText: string) => {
    const handle = settings.instagramHandle.replace("@", "").trim();
    return `https://ig.me/m/${handle}?ref=${encodeURIComponent(
      order.id
    )}&text=${encodeURIComponent(fullText)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName || !trimmedPhone) {
      setSubmitError("Please enter your name and WhatsApp / phone number.");
      return;
    }

    const generatedOrderId = `TME-${Math.floor(1000 + Math.random() * 9000)}`;
    const draftOrder: OrderInquiry = {
      id: generatedOrderId,
      createdAt: new Date().toISOString(),
      customerName: trimmedName,
      phone: trimmedPhone,
      occasion: occasion.trim() || activeDesign?.category || "Custom Keepsake",
      occasionDate: occasionDate || undefined,
      pinCode: pinCode.trim() || undefined,
      designId: activeDesign?.id || "custom",
      designTitle: activeDesign?.title || "Custom Edition",
      packageId: activePackage?.id || "pkg-classic",
      packageName: activePackage?.name || "The Classic Keepsake",
      totalPages: pricing.totalPages,
      extraPages,
      customCoverTitle:
        customTitle.trim() || activeDesign?.title || "THE MEMORY EDIT",
      customCoverSubtitle:
        customSubtitle.trim() ||
        activeDesign?.subtitle ||
        "VOL. 01 • A LIFETIME OF MEMORIES",
      coverColor,
      selectedAddons: pricing.chosenAddons.map((a) => ({
        id: a.id,
        name: a.name,
        price: a.price,
      })),
      keepPrivate: selectedAddonIds.includes("addon-privacy"),
      driveLink: driveLink.trim() || undefined,
      storyNotes: storyNotes.trim() || undefined,
      couponCode: pricing.matchedCoupon?.code,
      subtotal: pricing.subtotal,
      discountAmount: pricing.discountAmount,
      finalTotal: pricing.finalTotal,
      status: "new",
      uploadedPhotos,
      paymentOption,
      paymentDeclaredAmount: upiDueAmount,
      paymentUtr: paymentUtr.trim() || undefined,
      paymentScreenshotUrl: paymentScreenshotUrl || undefined,
    };

    const detailedMessage = formatShareMessage(draftOrder);
    copyTextSynchronously(detailedMessage);
    setCopiedBrief(true);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: generatedOrderId,
          customerName: trimmedName,
          phone: trimmedPhone,
          occasion: draftOrder.occasion,
          occasionDate,
          pinCode: draftOrder.pinCode,
          designId: activeDesign?.id,
          packageId: activePackage?.id,
          extraPages,
          customCoverTitle: draftOrder.customCoverTitle,
          customCoverSubtitle: draftOrder.customCoverSubtitle,
          coverColor,
          addonIds: selectedAddonIds,
          keepPrivate: draftOrder.keepPrivate,
          driveLink: draftOrder.driveLink,
          storyNotes: draftOrder.storyNotes,
          couponCode: pricing.matchedCoupon?.code,
          uploadedPhotos,
          paymentOption,
          paymentUtr: draftOrder.paymentUtr,
          paymentScreenshotUrl: draftOrder.paymentScreenshotUrl,
        }),
      });

      const data = await res.json();
      const savedOrder: OrderInquiry =
        res.ok && data.order ? data.order : draftOrder;
      const finalDmMessage = formatShareMessage(savedOrder);
      copyTextSynchronously(finalDmMessage);

      setConfirmedOrder(savedOrder);
      setRedirectingToIg(true);

      const igDmUrl = getInstagramDmUrl(savedOrder, finalDmMessage);
      setTimeout(() => {
        window.location.href = igDmUrl;
      }, 1300);
    } catch {
      setConfirmedOrder(draftOrder);
      setRedirectingToIg(true);
      const igDmUrl = getInstagramDmUrl(draftOrder, detailedMessage);
      setTimeout(() => {
        window.location.href = igDmUrl;
      }, 1300);
    } finally {
      setSubmitting(false);
    }
  };

  if (!previewDesign || !activePackage) return null;

  return (
    <section
      id="studio"
      className="scroll-mt-28 relative z-10 py-14 sm:py-24 px-4 sm:px-8 max-w-7xl mx-auto"
    >
      {/* Full-Screen Auto-Redirecting Overlay when saving & jumping to Instagram DM */}
      {redirectingToIg && confirmedOrder && (
        <div className="fixed inset-0 z-50 bg-[#1A1114]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-[#FAF5EF] border border-[#E6D5C6] p-7 text-center shadow-2xl space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 shadow-sm">
              <Check className="w-7 h-7" />
            </div>
            <span className="inline-block rounded-full bg-[#F4D6DA] px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#5B1924]">
              Saved Ref #{confirmedOrder.id} • Details Copied!
            </span>
            <h3 className="font-serif-editorial text-3xl font-semibold text-[#1F191B]">
              Opening @{settings.instagramHandle} DM…
            </h3>
            <p className="text-xs sm:text-sm text-[#57464A] leading-relaxed">
              Your order link, uploaded photos &amp; custom brief are{" "}
              <strong className="text-[#5B1924]">
                saved and copied to your clipboard
              </strong>
              . Simply{" "}
              <strong className="underline">Long-Press / Paste &amp; Send</strong>{" "}
              inside Instagram DM! 🩷
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <a
                href={getInstagramDmUrl(
                  confirmedOrder,
                  formatShareMessage(confirmedOrder)
                )}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#5B1924] text-[#FAF3EC] py-3 px-6 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019] transition shadow-md"
              >
                Open Instagram DM Now <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href={`/order/${confirmedOrder.id}`}
                onClick={() => setRedirectingToIg(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-[#DECBC0] py-2.5 px-5 text-xs font-semibold text-[#5B1924]"
              >
                View Live Order Tracker &amp; Group-Wish Link →
              </Link>
              <button
                type="button"
                onClick={() => setRedirectingToIg(false)}
                className="text-[11px] font-medium text-[#7A666A] hover:text-[#1F191B]"
              >
                Stay on this page
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-14">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
          <Wand2 className="w-3.5 h-3.5" /> Interactive 3D Customizer &amp; Live
          Quote
        </span>
        <h2 className="font-serif-editorial mt-2.5 text-3xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
          Design Your{" "}
          <span className="italic text-[#7D2938]">3D Magazine &amp; Estimate</span>
        </h2>
        <p className="mt-2 text-xs sm:text-base text-[#5C4C50]">
          Personalize your cover, upload photos directly from your phone (no
          Google Drive needed!), apply discounts, and send straight to our DM.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 items-start">
        {/* LEFT: Sticky Live 3D Physical Magazine Preview + Live Receipt */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="rounded-3xl bg-gradient-to-b from-white/90 to-[#F5EBE0]/95 border border-[#E7D7C9] p-4 sm:p-7 shadow-[0_24px_60px_rgba(31,25,27,0.09)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7D2938]">
                Live 3D Model Preview
              </span>
              <span className="rounded-full bg-[#F4D6DA]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#5B1924]">
                {pricing.totalPages} Pages • Real-Time Spine
              </span>
            </div>

            <Magazine3DFlipbook
              design={previewDesign}
              customTitle={customTitle.trim() || undefined}
              customSubtitle={customSubtitle.trim() || undefined}
              overrideCoverBg={coverColor}
              pageCount={pricing.totalPages}
              compact
            />

            {/* Live Itemized Price Breakdown */}
            <div className="mt-6 rounded-2xl bg-white/95 border border-[#E8D9CC] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-[#3E3033]">
                <span>
                  {activePackage.name} ({activePackage.pages} Pages)
                </span>
                <span className="font-semibold">
                  ₹{pricing.basePrice.toLocaleString("en-IN")}
                </span>
              </div>

              {extraPages > 0 && (
                <div className="flex items-center justify-between text-[#5A474B]">
                  <span>
                    +{extraPages} Extra Pages ({pricing.extraSpreads} Spreads)
                  </span>
                  <span>+₹{pricing.extraCost.toLocaleString("en-IN")}</span>
                </div>
              )}

              {pricing.chosenAddons.map((addon) => (
                <div
                  key={addon.id}
                  className="flex items-center justify-between text-[#5A474B]"
                >
                  <span className="truncate pr-3">{addon.name}</span>
                  <span className="shrink-0 font-medium text-[#5B1924]">
                    {addon.price === 0
                      ? "FREE"
                      : `+₹${addon.price.toLocaleString("en-IN")}`}
                  </span>
                </div>
              ))}

              {pricing.discountAmount > 0 && pricing.matchedCoupon && (
                <div className="flex items-center justify-between text-emerald-700 font-semibold pt-1 border-t border-dashed border-[#E6D8CB]">
                  <span>Discount ({pricing.matchedCoupon.code})</span>
                  <span>
                    −₹{pricing.discountAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between pt-2.5 border-t border-[#E5D5C7]">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#7A6469]">
                    Estimated Keepsake Total
                  </p>
                  <p className="text-[10px] text-[#8B757A]">
                    Includes print &amp; kraft-sealed delivery
                  </p>
                </div>
                <p className="font-serif-editorial text-3xl font-bold text-[#5B1924]">
                  ₹{pricing.finalTotal.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Step-by-Step Customization & Order Form */}
        <div className="lg:col-span-7">
          {confirmedOrder ? (
            <div className="rounded-3xl bg-white border border-[#E5D3C5] p-6 sm:p-10 shadow-xl space-y-6">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
                <Check className="w-6 h-6" />
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#7D2938]">
                  Details Saved &amp; Copied • Ref #{confirmedOrder.id}
                </span>
                <h3 className="font-serif-editorial text-3xl sm:text-4xl font-semibold text-[#1F191B] mt-1">
                  Ready in Instagram DM, {confirmedOrder.customerName}!
                </h3>
                <p className="text-sm text-[#5A4A4E] mt-2 leading-relaxed">
                  Your order card,{" "}
                  {confirmedOrder.uploadedPhotos?.length
                    ? `${confirmedOrder.uploadedPhotos.length} uploaded photos, `
                    : ""}
                  and quote of{" "}
                  <strong className="text-[#5B1924]">
                    ₹{confirmedOrder.finalTotal.toLocaleString("en-IN")}
                  </strong>{" "}
                  are saved! Open your live tracker or collect secret wishes
                  from friends below:
                </p>
              </div>

              {/* Quick Portal Cards: Order Tracker + Viral Group-Wish Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  href={`/order/${confirmedOrder.id}`}
                  className="rounded-2xl bg-[#FAF2F4] border border-[#E6C3CA] p-4 hover:bg-[#F4D6DA]/60 transition block"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938]">
                    Live Order &amp; 3D Proof Portal
                  </p>
                  <p className="font-serif-editorial text-xl font-semibold text-[#1F191B] mt-0.5">
                    Track #{confirmedOrder.id} →
                  </p>
                  <p className="text-xs text-[#5E4D51] mt-1">
                    Add more photos, review your 3D draft proof &amp; track
                    delivery.
                  </p>
                </Link>

                <Link
                  href={`/wish/${confirmedOrder.id}`}
                  className="rounded-2xl bg-[#FAF6EE] border border-[#E6D7C3] p-4 hover:border-[#5B1924] transition block"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1">
                    <Gift className="w-3 h-3" /> Group-Gift Secret Feature
                  </p>
                  <p className="font-serif-editorial text-xl font-semibold text-[#1F191B] mt-0.5">
                    Collect Friends’ Wishes →
                  </p>
                  <p className="text-xs text-[#5E4D51] mt-1">
                    Share in WhatsApp groups so friends can drop secret letters
                    &amp; photos!
                  </p>
                </Link>
              </div>

              <div className="rounded-2xl bg-[#FAF4EC] border border-[#E7D7C8] p-4 text-xs text-[#3C2E31] whitespace-pre-line font-mono leading-relaxed">
                {formatShareMessage(confirmedOrder)}
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={getInstagramDmUrl(
                    confirmedOrder,
                    formatShareMessage(confirmedOrder)
                  )}
                  onClick={() => {
                    copyTextSynchronously(formatShareMessage(confirmedOrder));
                    setCopiedBrief(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#5B1924] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF3EC] hover:bg-[#431019] transition shadow-md"
                >
                  <ExternalLink className="w-4 h-4" /> Open @
                  {settings.instagramHandle} DM &amp; Paste
                </a>

                <button
                  type="button"
                  onClick={() => {
                    copyTextSynchronously(formatShareMessage(confirmedOrder));
                    setCopiedBrief(true);
                    setTimeout(() => setCopiedBrief(false), 2500);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white border border-[#D8C2B4] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#1F191B] hover:border-[#5B1924] transition"
                >
                  <Copy className="w-4 h-4" />
                  {copiedBrief ? "Details Copied!" : "Copy Details Again"}
                </button>

                {settings.whatsappNumber && (
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(
                      /\D/g,
                      ""
                    )}?text=${encodeURIComponent(
                      formatShareMessage(confirmedOrder)
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-emerald-800 transition shadow-md"
                  >
                    <MessageCircle className="w-4 h-4" /> Auto-Prefill on
                    WhatsApp
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  setRedirectingToIg(false);
                }}
                className="text-xs font-semibold text-[#7D2938] underline underline-offset-4"
              >
                ← Edit or customize another magazine
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl bg-white/92 border border-[#E7D7C9] p-4 sm:p-8 shadow-[0_20px_55px_rgba(31,25,27,0.06)] space-y-6 sm:space-y-8 backdrop-blur-md"
            >
              {/* 1. Base Design Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938] mb-3">
                  01 • Choose Magazine Edition Style
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {designs.map((d) => {
                    const active = d.id === activeDesign.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setDesignId(d.id);
                          setCoverColor(d.coverBg);
                        }}
                        className={`text-left rounded-2xl p-3.5 border transition flex items-center gap-3 ${
                          active
                            ? "border-[#5B1924] bg-[#FAF1F2] shadow-sm"
                            : "border-[#E8DACD] bg-white hover:border-[#C8A5AD]"
                        }`}
                      >
                        <span
                          style={{ backgroundColor: d.coverBg }}
                          className="h-9 w-7 rounded shrink-0 border border-black/15 shadow-sm"
                        />
                        <div className="min-w-0">
                          <p className="font-serif-editorial text-lg font-semibold leading-tight text-[#1F191B] truncate">
                            {d.title}
                          </p>
                          <p className="text-[11px] text-[#6E5A5E]">
                            {d.category}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Service Package + Extra Pages Slider */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938] mb-3">
                  02 • Select Service Tier &amp; Page Count
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {packages.map((pkg) => {
                    const active = pkg.id === activePackage.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setPackageId(pkg.id)}
                        className={`text-left rounded-2xl p-4 border transition relative ${
                          active
                            ? "border-[#5B1924] bg-[#5B1924] text-[#FAF3EC] shadow-md"
                            : "border-[#E8DACD] bg-white text-[#1F191B] hover:border-[#C8A5AD]"
                        }`}
                      >
                        {pkg.popular && (
                          <span
                            className={`inline-block mb-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                              active
                                ? "bg-[#F4D6DA] text-[#5B1924]"
                                : "bg-[#F4D6DA]/80 text-[#5B1924]"
                            }`}
                          >
                            Most Loved
                          </span>
                        )}
                        <p className="font-serif-editorial text-xl font-semibold leading-tight">
                          {pkg.name}
                        </p>
                        <p
                          className={`text-xs mt-0.5 ${
                            active ? "text-[#F4D6DA]" : "text-[#7A6569]"
                          }`}
                        >
                          {pkg.pages} Custom Pages
                        </p>
                        <div className="mt-2 flex items-baseline gap-1.5">
                          <span className="text-lg font-bold">
                            ₹{pkg.price.toLocaleString("en-IN")}
                          </span>
                          {pkg.originalPrice &&
                            pkg.originalPrice > pkg.price && (
                              <span className="text-xs line-through opacity-65">
                                ₹{pkg.originalPrice.toLocaleString("en-IN")}
                              </span>
                            )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Extra Spreads Slider */}
                <div className="mt-4 rounded-2xl bg-[#FAF4EC] border border-[#EAE0D3] p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-[#3B2D30] mb-2">
                    <span>
                      Need extra pages?{" "}
                      <strong className="text-[#5B1924]">
                        +{extraPages} extra pages
                      </strong>{" "}
                      (Total: {pricing.totalPages} pages)
                    </span>
                    <span>₹{settings.extraSpreadPrice} / 2-page spread</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={2}
                    value={extraPages}
                    onChange={(e) => setExtraPages(Number(e.target.value))}
                    className="w-full accent-[#5B1924] cursor-pointer"
                  />
                </div>
              </div>

              {/* 3. Live 3D Cover Text & Colorway */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938] mb-3">
                  03 • Live 3D Cover Title &amp; Colorway
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <input
                    type="text"
                    maxLength={32}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder={`Cover Masthead (e.g. ${activeDesign.title.toUpperCase()})`}
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={48}
                    value={customSubtitle}
                    onChange={(e) => setCustomSubtitle(e.target.value)}
                    placeholder="Cover Subtitle (e.g. VOL. 01 • RHEA & KABIR)"
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {COVER_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setCoverColor(swatch.hex)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs border transition ${
                        coverColor.toLowerCase() === swatch.hex.toLowerCase()
                          ? "border-[#5B1924] bg-[#FAF0F2] font-semibold"
                          : "border-[#E5D6C8] bg-white"
                      }`}
                    >
                      <span
                        style={{ backgroundColor: swatch.hex }}
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                      />
                      {swatch.name}
                    </button>
                  ))}
                  <label className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs border border-[#E5D6C8] bg-white cursor-pointer">
                    <input
                      type="color"
                      value={coverColor}
                      onChange={(e) => setCoverColor(e.target.value)}
                      className="h-4 w-4 border-0 bg-transparent cursor-pointer"
                    />
                    Custom Hue
                  </label>
                </div>
              </div>

              {/* 4. Add-ons & Private Vault */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938] mb-3">
                  04 • Privacy &amp; Finishing Touches
                </label>
                <div className="space-y-2.5">
                  {addons.map((addon) => {
                    const checked = selectedAddonIds.includes(addon.id);
                    return (
                      <div
                        key={addon.id}
                        onClick={() => toggleAddon(addon.id)}
                        className={`cursor-pointer rounded-2xl p-3.5 border transition flex items-start justify-between gap-3 ${
                          checked
                            ? "border-[#5B1924] bg-[#FAF1F2]/80"
                            : "border-[#E8DACD] bg-white hover:border-[#CBB0B6]"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 h-5 w-5 rounded-md flex items-center justify-center border ${
                              checked
                                ? "bg-[#5B1924] border-[#5B1924] text-white"
                                : "border-[#C8B7AC] bg-white"
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-[#1F191B]">
                                {addon.name}
                              </p>
                              {addon.badge && (
                                <span className="rounded-full bg-[#F4D6DA] px-2 py-0.5 text-[10px] font-bold text-[#5B1924]">
                                  {addon.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#655458] mt-0.5">
                              {addon.description}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-[#5B1924]">
                          {addon.price === 0 ? "FREE" : `+₹${addon.price}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5. Direct Camera-Roll Photo Upload (No Google Drive Needed!) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938]">
                    05 • Upload Photos Directly From Phone (Optional)
                  </label>
                  {uploadedPhotos.length > 0 && (
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold">
                      {uploadedPhotos.length} Photos Attached
                    </span>
                  )}
                </div>

                <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#DFBFC6] bg-[#FAF2F4]/70 hover:bg-[#FAF2F4] p-5 text-center cursor-pointer transition">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#5B1924] shadow-sm">
                    {uploadingPhotos ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-5 h-5" />
                    )}
                  </span>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-[#1F191B]">
                      {uploadingPhotos
                        ? uploadProgressText || "Uploading your photos..."
                        : "Tap to pick photos straight from your Camera Roll"}
                    </p>
                    <p className="text-[11px] text-[#6B585C] mt-0.5">
                      Skip Google Drive! Upload now or add more anytime on your
                      order tracker link.
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingPhotos}
                    onChange={(e) => handlePhotoBatchUpload(e.target.files)}
                    className="hidden"
                  />
                </label>

                {uploadedPhotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                    {uploadedPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative group rounded-xl bg-white p-1.5 border border-[#E7D8CA] shadow-sm"
                      >
                        <div className="aspect-square rounded-lg overflow-hidden bg-[#F3ECE3]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.url}
                            alt={photo.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <input
                          type="text"
                          value={photo.caption || ""}
                          onChange={(e) =>
                            setUploadedPhotos((prev) =>
                              prev.map((p) =>
                                p.id === photo.id
                                  ? { ...p, caption: e.target.value }
                                  : p
                              )
                            )
                          }
                          placeholder="Note..."
                          className="mt-1 w-full text-[10px] px-1 py-0.5 rounded border border-transparent focus:border-[#DFCFC1] focus:outline-none truncate"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setUploadedPhotos((prev) =>
                              prev.filter((p) => p.id !== photo.id)
                            )
                          }
                          className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-[#1F191B] text-white flex items-center justify-center shadow"
                          title="Remove photo"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="url"
                  value={driveLink}
                  onChange={(e) => setDriveLink(e.target.value)}
                  placeholder="Or paste a Google Drive folder link (optional — can share later too!)"
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                />
              </div>

              {/* 6. Promo / Discount Code */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938] mb-2.5">
                  06 • Studio Discount / Promo Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#8C6D73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Enter promo code (e.g. MEMORY15)"
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white pl-10 pr-3.5 py-2.5 text-base sm:text-sm uppercase focus:border-[#5B1924] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="rounded-xl bg-[#1F191B] text-[#FAF5EF] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924] transition"
                  >
                    Apply
                  </button>
                </div>

                {coupons.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#7A6569]">
                      Available offers:
                    </span>
                    {coupons.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F4D6DA]/60 border border-[#E3B8C0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B1924] hover:bg-[#F4D6DA] transition"
                      >
                        <Sparkles className="w-3 h-3" /> {c.code} ({c.label})
                      </button>
                    ))}
                  </div>
                )}

                {couponFeedback && (
                  <p className="mt-2 text-xs font-medium text-[#7D2938]">
                    {couponFeedback}
                  </p>
                )}
              </div>

              {/* 7. Booking Mode & Optional Instant UPI Slot Lock */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938]">
                  07 • Booking &amp; Payment Preference
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      id: "pay_after_dm",
                      title: "Pay After DM Chat",
                      sub: "₹0 now • Finalize in DM",
                    },
                    {
                      id: "slot_advance",
                      title: "Lock Priority Slot",
                      sub: `₹${settings.slotAdvanceAmount || 499} UPI Advance`,
                    },
                    {
                      id: "full_upi",
                      title: "Full UPI Booking",
                      sub: `₹${pricing.finalTotal.toLocaleString("en-IN")} via UPI`,
                    },
                  ].map((opt) => {
                    const active = paymentOption === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setPaymentOption(
                            opt.id as
                              | "pay_after_dm"
                              | "slot_advance"
                              | "full_upi"
                          )
                        }
                        className={`text-left rounded-2xl p-3 border transition ${
                          active
                            ? "border-[#5B1924] bg-[#FAF1F2] shadow-sm"
                            : "border-[#E8DACD] bg-white hover:border-[#C8A5AD]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#1F191B]">
                          {opt.title}
                        </p>
                        <p className="text-[11px] text-[#7D2938] mt-0.5">
                          {opt.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {paymentOption !== "pay_after_dm" && (
                  <div className="rounded-2xl bg-[#FAF4EC] border border-[#E7D7C8] p-4 space-y-3">
                    {settings.upiId ? (
                      <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="bg-white p-2 rounded-xl border border-[#E6D7C8] shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                              upiUri
                            )}`}
                            alt="UPI Payment QR"
                            className="w-28 h-28 object-contain"
                          />
                        </div>
                        <div className="space-y-2 text-center sm:text-left flex-1">
                          <p className="text-xs font-bold text-[#1F191B]">
                            Pay ₹{upiDueAmount.toLocaleString("en-IN")} to{" "}
                            <span className="font-mono text-[#5B1924]">
                              {settings.upiId}
                            </span>
                          </p>
                          <a
                            href={upiUri}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-white px-4 py-2 text-xs font-semibold"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Tap to Open
                            GPay / PhonePe / Paytm
                          </a>
                          <p className="text-[11px] text-[#6B595D]">
                            After paying, attach your payment screenshot below
                            for instant slot verification!
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#5B494D]">
                        We’ll share our official UPI QR right inside DM for{" "}
                        <strong>₹{upiDueAmount.toLocaleString("en-IN")}</strong>{" "}
                        — or if you already paid, attach your screenshot below:
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-[#DCCAB9] px-3.5 py-2.5 text-xs font-semibold text-[#5B1924] cursor-pointer hover:border-[#5B1924]">
                        <Camera className="w-4 h-4" />
                        {uploadingPaymentShot
                          ? "Uploading Screenshot..."
                          : paymentScreenshotUrl
                          ? "✓ Payment Screenshot Attached"
                          : "Upload Payment Screenshot"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handlePaymentScreenshotUpload(e.target.files?.[0])
                          }
                        />
                      </label>
                      <input
                        type="text"
                        value={paymentUtr}
                        onChange={(e) => setPaymentUtr(e.target.value)}
                        placeholder="UPI Ref / UTR No. (optional)"
                        className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2 text-base sm:text-xs focus:border-[#5B1924] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 8. Contact, Detailed Requirements & Direct Redirect to Instagram DM */}
              <div className="pt-2 border-t border-[#EAE0D5] space-y-3.5">
                <label className="block text-xs font-bold uppercase tracking-[0.2em] text-[#7D2938]">
                  08 • Your Details &amp; What You Need in Detail
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="WhatsApp / Phone Number *"
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    placeholder="Occasion (e.g. 25th Anniversary)"
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="date"
                    value={occasionDate}
                    onChange={(e) => setOccasionDate(e.target.value)}
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#4D3D41] focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) =>
                      setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Delivery PIN Code"
                    className="rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={3}
                  value={storyNotes}
                  onChange={(e) => setStoryNotes(e.target.value)}
                  placeholder="Write what you need in detail (chapters, cutout spread ideas, inside jokes, letters, Spotify song name...)"
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                />

                {submitError && (
                  <p className="text-xs font-semibold text-red-600">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || uploadingPhotos}
                  className="w-full rounded-full bg-[#5B1924] py-4 px-4 sm:px-6 text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#FAF3EC] hover:bg-[#44111A] transition shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-center"
                >
                  <span>
                    {submitting
                      ? "Saving & Opening Instagram DM..."
                      : `Save & Send to Instagram DM • ₹${pricing.finalTotal.toLocaleString(
                          "en-IN"
                        )}`}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#7A666A] text-center">
                  <Lock className="w-3.5 h-3.5 text-[#7D2938] shrink-0" />{" "}
                  Saves your order card &amp; photos, copies your full summary,
                  and opens <strong>@{settings.instagramHandle}</strong> DM!
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
