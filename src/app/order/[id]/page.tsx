"use client";

import React, { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquarePlus,
  Package,
  Send,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  CustomerUploadedPhoto,
  MagazineDesign,
  MagazineSpread,
  OrderStatus,
  ProofApprovalStatus,
  ProofFeedbackItem,
  ProofPageItem,
} from "@/types/store";
import TmeSeal from "@/components/TmeSeal";
import Magazine3DFlipbook from "@/components/Magazine3DFlipbook";

interface PublicOrderPayload {
  id: string;
  createdAt: string;
  customerFirstName: string;
  customerName: string;
  occasion: string;
  occasionDate?: string;
  designTitle: string;
  packageName: string;
  totalPages: number;
  customCoverTitle: string;
  customCoverSubtitle: string;
  coverColor: string;
  keepPrivate: boolean;
  finalTotal: number;
  status: OrderStatus;
  paymentOption?: string;
  paymentDeclaredAmount?: number;
  paymentVerified: boolean;
  hasPaymentScreenshot: boolean;
  proofStatus: ProofApprovalStatus;
  proofPageCount: number;
  uploadedPhotoCount: number;
  friendWishCount: number;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  unlocked: boolean;
  uploadedPhotos: CustomerUploadedPhoto[];
  proofPages: ProofPageItem[];
  proofFeedback: ProofFeedbackItem[];
  paymentScreenshotUrl?: string;
  paymentUtr?: string;
}

const STATUS_STEPS: { key: OrderStatus; label: string; sub: string }[] = [
  { key: "new", label: "Brief Received", sub: "Saved in studio queue" },
  {
    key: "contacted",
    label: "Confirmed & Official",
    sub: "Slot locked for design",
  },
  {
    key: "designing",
    label: "In Layout Curation",
    sub: "Crafting bespoke spreads",
  },
  {
    key: "proof_sent",
    label: "3D Proof Ready",
    sub: "Flip & approve draft below",
  },
  {
    key: "printed_shipped",
    label: "Kraft-Sealed & Shipped",
    sub: "On the way to your doorstep",
  },
];

export default function OrderTrackerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [order, setOrder] = useState<PublicOrderPayload | null>(null);
  const [brand, setBrand] = useState<{
    brandName: string;
    instagramHandle: string;
    whatsappNumber: string;
    upiId: string;
    upiPayeeName: string;
    slotAdvanceAmount: number;
  } | null>(null);

  const [pinInput, setPinInput] = useState("");
  const [activePin, setActivePin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const [uploadingMore, setUploadingMore] = useState(false);
  const [uploadingPayShot, setUploadingPayShot] = useState(false);
  const [utrInput, setUtrInput] = useState("");

  const [revisionPage, setRevisionPage] = useState("");
  const [revisionText, setRevisionText] = useState("");
  const [submittingProofAction, setSubmittingProofAction] = useState(false);
  const [copiedWishLink, setCopiedWishLink] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchOrder = useCallback(
    async (pinToUse?: string) => {
      try {
        const query = pinToUse ? `?pin=${encodeURIComponent(pinToUse)}` : "";
        const res = await fetch(`/api/orders/${id}${query}`, {
          cache: "no-store",
        });
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        const data = await res.json();
        setOrder(data.order);
        setBrand(data.brand);
        return data.order as PublicOrderPayload;
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const cleaned = pinInput.replace(/\D/g, "").slice(-4);
    if (cleaned.length < 4) {
      setPinError("Enter the last 4 digits of the phone number on this order.");
      return;
    }
    const fetched = await fetchOrder(cleaned);
    if (fetched?.unlocked) {
      setActivePin(cleaned);
      showToast("Private Order Vault unlocked!");
    } else {
      setPinError("Incorrect 4 digits — please check the phone number used.");
    }
  };

  // Convert Admin-uploaded proofPages into an interactive 3D MagazineDesign!
  const proof3DDesign: MagazineDesign | null = useMemo(() => {
    if (!order || !order.unlocked || order.proofPages.length === 0) return null;
    const sorted = [...order.proofPages].sort(
      (a, b) => a.pageNumber - b.pageNumber
    );
    const cover = sorted[0];
    const interior = sorted.slice(1);
    const spreads: MagazineSpread[] = [];

    if (interior.length === 0) {
      spreads.push({
        id: "pf-sp-1",
        pageLabel: "3D DRAFT PROOF",
        heading: cover.label || "Cover Proof",
        handwrittenNote: "Review typography, spelling & photo framing ♡",
        storyExcerpt:
          "Use the revision box below to request any font tweaks, photo swaps, or text edits before we go to print.",
        layoutStyle: "editorial",
        leftImage: cover.imageUrl,
      });
    } else {
      for (let i = 0; i < interior.length; i += 2) {
        const left = interior[i];
        const right = interior[i + 1];
        spreads.push({
          id: `pf-sp-${i}`,
          pageLabel: `PROOF PAGES ${left.pageNumber}${
            right ? `–${right.pageNumber}` : ""
          }`,
          heading: right ? `${left.label} • ${right.label}` : left.label,
          handwrittenNote: left.label,
          storyExcerpt: "Draft proof spread for your review.",
          layoutStyle: "editorial",
          leftImage: left.imageUrl,
          rightImage: right?.imageUrl,
        });
      }
    }

    return {
      id: `proof-${order.id}`,
      title: order.customCoverTitle,
      subtitle: order.customCoverSubtitle,
      category: order.occasion,
      tagline: "Interactive 3D Client Proof",
      description: "Live 3D Proof",
      coverImage: cover.imageUrl,
      backCoverImage:
        sorted.length > 2 ? sorted[sorted.length - 1].imageUrl : undefined,
      fullBleedCover: true,
      coverBg: order.coverColor || "#8D2A32",
      accentColor: "#FAF2EA",
      spineColor: order.coverColor || "#631920",
      startingPrice: order.finalTotal,
      recommendedPages: order.totalPages,
      active: true,
      featured: false,
      spreads,
    };
  }, [order]);

  const handleUploadMorePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0 || !order) return;
    setUploadingMore(true);
    try {
      const uploaded: CustomerUploadedPhoto[] = [];
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append("file", files[i]);
        fd.append("folder", "photos");
        const upRes = await fetch("/api/upload/client", {
          method: "POST",
          body: fd,
        });
        const upData = await upRes.json();
        if (upRes.ok && upData.url) {
          uploaded.push({
            id: `ph-${Date.now()}-${i}`,
            url: upData.url,
            name: upData.name || files[i].name,
            uploadedAt: new Date().toISOString(),
          });
        }
      }
      if (uploaded.length > 0) {
        const res = await fetch(`/api/orders/${order.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pin: activePin,
            action: "add_photos",
            photos: uploaded,
          }),
        });
        const data = await res.json();
        if (res.ok && data.order) {
          setOrder(data.order);
          showToast(`Added ${uploaded.length} photos to your magazine folder!`);
        }
      }
    } finally {
      setUploadingMore(false);
    }
  };

  const handlePaymentUpload = async (file?: File) => {
    if (!file || !order) return;
    setUploadingPayShot(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "payments");
      const upRes = await fetch("/api/upload/client", {
        method: "POST",
        body: fd,
      });
      const upData = await upRes.json();
      if (upRes.ok && upData.url) {
        const res = await fetch(`/api/orders/${order.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pin: activePin,
            action: "upload_payment",
            paymentScreenshotUrl: upData.url,
            paymentUtr: utrInput,
          }),
        });
        const data = await res.json();
        if (res.ok && data.order) {
          setOrder(data.order);
          showToast("Payment screenshot sent to studio!");
        }
      }
    } finally {
      setUploadingPayShot(false);
    }
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !revisionText.trim()) return;
    setSubmittingProofAction(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: activePin,
          action: "proof_feedback",
          pageNumber: revisionPage ? Number(revisionPage) : undefined,
          comment: revisionText.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
        setRevisionText("");
        setRevisionPage("");
        showToast("Revision notes sent to designer!");
      }
    } finally {
      setSubmittingProofAction(false);
    }
  };

  const handleApproveProof = async () => {
    if (!order) return;
    setSubmittingProofAction(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: activePin,
          action: "approve_proof",
        }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
        showToast("🎉 Approved for final printing!");
      }
    } finally {
      setSubmittingProofAction(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5EF] text-[#5B1924]">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading your keepsake
        portal...
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF5EF] px-4 text-center space-y-4">
        <TmeSeal size={72} variant="blush" />
        <h1 className="font-serif-editorial text-3xl font-semibold">
          Order Reference Not Found
        </h1>
        <p className="text-sm text-[#635256] max-w-md">
          Please double-check your link or create a new custom 3D magazine
          brief on our main page.
        </p>
        <Link
          href="/"
          className="rounded-full bg-[#5B1924] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider"
        >
          Back to 3D Storefront
        </Link>
      </div>
    );
  }

  const currentStepIdx = Math.max(
    0,
    STATUS_STEPS.findIndex((s) => s.key === order.status)
  );
  const wishShareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/wish/${order.id}`
      : `https://the-memory-edit.vercel.app/wish/${order.id}`;

  return (
    <div className="min-h-screen bg-[#FAF5EF] text-[#1F191B] pb-20 paper-grain">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-full bg-[#1F191B] text-[#FAF5EF] px-5 py-3 text-xs font-semibold shadow-2xl flex items-center gap-2">
          <Check className="w-4 h-4 text-[#F4D6DA]" /> {toast}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/88 backdrop-blur-xl border-b border-[#E7D8CA] px-4 sm:px-8 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <TmeSeal size={38} variant="blush" />
            <div>
              <p className="font-serif-editorial text-xl font-semibold leading-none">
                {brand?.brandName || "The Memory Edit"}
              </p>
              <p className="text-[10px] text-[#7D2938] font-semibold">
                Order &amp; 3D Proof Portal • #{order.id}
              </p>
            </div>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DECBC0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4B3B3E] hover:border-[#5B1924]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 3D Storefront
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-8 space-y-7">
        {/* Top Summary Card + Live Status Stepper */}
        <div className="rounded-3xl bg-white border border-[#E7D7C8] p-5 sm:p-8 shadow-[0_18px_48px_rgba(31,25,27,0.06)] space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#FAF1F2] text-[#5B1924] font-mono text-xs font-bold px-3 py-0.5">
                  #{order.id}
                </span>
                {order.keepPrivate && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#22191C] text-[#F4D6DA] px-2.5 py-0.5 text-[10px] font-bold">
                    <Lock className="w-3 h-3" /> Private Vault
                  </span>
                )}
                {order.paymentVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Payment Verified
                  </span>
                )}
              </div>
              <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold mt-2">
                {order.customerName}’s{" "}
                <span className="italic text-[#7D2938]">{order.occasion}</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#5E4D51] mt-1">
                {order.designTitle} • {order.packageName} ({order.totalPages}{" "}
                Pages) • Cover: “{order.customCoverTitle}”
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#7A6569]">
                Estimated Keepsake Total
              </p>
              <p className="font-serif-editorial text-3xl font-bold text-[#5B1924]">
                ₹{order.finalTotal.toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-[#7A6569]">
                {order.uploadedPhotoCount} photos • {order.friendWishCount}{" "}
                friend wishes
              </p>
            </div>
          </div>

          {/* 5-Stage Visual Progress Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 pt-2">
            {STATUS_STEPS.map((st, idx) => {
              const done = idx <= currentStepIdx;
              const current = idx === currentStepIdx;
              return (
                <div
                  key={st.key}
                  className={`rounded-2xl p-3 border transition ${
                    current
                      ? "bg-[#5B1924] text-[#FAF3EC] border-[#5B1924] shadow-md"
                      : done
                      ? "bg-[#FAF2F4] text-[#1F191B] border-[#E6C5CC]"
                      : "bg-[#FAF7F3] text-[#8B787C] border-[#ECE2D8]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                    <span>0{idx + 1}</span>
                    {done && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <p className="font-serif-editorial text-base font-semibold leading-tight mt-1">
                    {st.label}
                  </p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      current ? "text-[#F4D6DA]" : "opacity-80"
                    }`}
                  >
                    {st.sub}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Courier Tracking Banner if Shipped */}
          {order.courierName && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-emerald-700" />
                <div>
                  <p className="text-xs font-bold text-emerald-900">
                    Dispatched via {order.courierName}
                  </p>
                  {order.trackingNumber && (
                    <p className="text-xs text-emerald-800 font-mono">
                      Tracking #: {order.trackingNumber}
                    </p>
                  )}
                </div>
              </div>
              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 text-white px-4 py-1.5 text-xs font-semibold"
                >
                  Track Parcel <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* VIRAL GROUP-GIFT SECRET WISHES LAUNCHER */}
        <div className="rounded-3xl bg-gradient-to-r from-[#5B1924] via-[#48131C] to-[#2B1217] text-[#FAF3EC] p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#F4D6DA]">
              <Gift className="w-3.5 h-3.5" /> Group-Gift Secret Wish Collector
              • {order.friendWishCount} Collected
            </span>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold">
              Collect Secret Letters &amp; Photos From Friends &amp; Family!
            </h2>
            <p className="text-xs sm:text-sm text-[#EAD7DB] leading-relaxed">
              Share this link in your friends or family WhatsApp group — their
              messages &amp; photos drop straight into your magazine folder
              without you chasing anyone!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(wishShareUrl).catch(() => {});
                setCopiedWishLink(true);
                setTimeout(() => setCopiedWishLink(false), 2500);
              }}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#1F191B] px-4 py-2.5 text-xs font-semibold"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedWishLink ? "Link Copied!" : "Copy Wish Link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Shhh! 🩷 We're creating a surprise custom printed magazine for ${order.occasion}! Drop your secret letter & favorite photo here so we can include your page inside: ${wishShareUrl}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold hover:bg-emerald-700"
            >
              Share on WhatsApp <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* PRIVATE VAULT PIN GATE (Protects personal photos & 3D proofs!) */}
        {!order.unlocked ? (
          <div className="rounded-3xl bg-white border border-[#E7D7C8] p-6 sm:p-8 text-center max-w-lg mx-auto space-y-4 shadow-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF1F2] text-[#5B1924]">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="font-serif-editorial text-2xl font-semibold">
              Unlock Your Private Photos &amp; 3D Draft Proof
            </h3>
            <p className="text-xs text-[#635256]">
              To protect your privacy, enter the{" "}
              <strong>last 4 digits of the phone number</strong> used on this
              order to view or upload photos, attach UPI screenshots, and flip
              through your 3D magazine proof.
            </p>
            <form
              onSubmit={handleUnlock}
              className="flex items-center justify-center gap-2 max-w-xs mx-auto"
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) =>
                  setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="Last 4 digits"
                className="w-36 rounded-xl border border-[#DFCFC1] bg-[#FAF6F0] px-4 py-2.5 text-center text-base font-mono tracking-widest focus:border-[#5B1924] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#5B1924] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider"
              >
                Unlock
              </button>
            </form>
            {pinError && (
              <p className="text-xs font-semibold text-red-600">{pinError}</p>
            )}
          </div>
        ) : (
          <div className="space-y-7">
            {/* 1. INTERACTIVE 3D DRAFT PROOFING STUDIO */}
            <div className="rounded-3xl bg-white border border-[#E7D7C8] p-5 sm:p-8 space-y-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE4D8] pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#7D2938]">
                    <BookOpen className="w-3.5 h-3.5" /> Step 04 • Interactive
                    3D Digital Proofing
                  </span>
                  <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
                    Your 3D Magazine Draft Preview
                  </h2>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    order.proofStatus === "approved_for_print"
                      ? "bg-emerald-100 text-emerald-800"
                      : order.proofStatus === "changes_requested"
                      ? "bg-amber-100 text-amber-800"
                      : order.proofStatus === "ready_for_review"
                      ? "bg-[#F4D6DA] text-[#5B1924]"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {order.proofStatus === "approved_for_print"
                    ? "✓ Approved for Printing"
                    : order.proofStatus === "changes_requested"
                    ? "Revisions In Progress"
                    : order.proofStatus === "ready_for_review"
                    ? "Ready for Your Review!"
                    : "Draft Being Designed"}
                </span>
              </div>

              {proof3DDesign ? (
                <div className="space-y-6">
                  <Magazine3DFlipbook design={proof3DDesign} />

                  {/* Revision History & Approval Controls */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#EFE4D8]">
                    <div className="lg:col-span-6 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#7D2938]">
                        Studio &amp; Revision Thread
                      </h4>
                      {order.proofFeedback.length === 0 ? (
                        <p className="text-xs text-[#6E5C60]">
                          Flip through every page above! Request any photo swaps
                          or text edits on the right, or approve for print.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {order.proofFeedback.map((fb) => (
                            <div
                              key={fb.id}
                              className={`rounded-2xl p-3 text-xs ${
                                fb.author === "studio"
                                  ? "bg-[#FAF2F4] border border-[#E7C6CD]"
                                  : "bg-[#FAF6F0] border border-[#E7D8CA]"
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold text-[#7D2938] mb-0.5">
                                <span>
                                  {fb.author === "studio"
                                    ? "The Memory Edit Studio"
                                    : "Your Note"}
                                  {fb.pageNumber
                                    ? ` • Page ${fb.pageNumber}`
                                    : ""}
                                </span>
                              </div>
                              <p className="text-[#2E2225]">{fb.comment}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-6 space-y-3">
                      <form
                        onSubmit={handleSubmitRevision}
                        className="space-y-2.5"
                      >
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={1}
                            value={revisionPage}
                            onChange={(e) => setRevisionPage(e.target.value)}
                            placeholder="Page #"
                            className="w-24 rounded-xl border border-[#DFCFC1] px-3 py-2 text-base sm:text-xs"
                          />
                          <input
                            type="text"
                            value={revisionText}
                            onChange={(e) => setRevisionText(e.target.value)}
                            placeholder="Request font tweak, photo swap, or text edit..."
                            className="flex-1 rounded-xl border border-[#DFCFC1] px-3.5 py-2 text-base sm:text-xs"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="submit"
                            disabled={submittingProofAction}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#5B1924] text-[#5B1924] px-4 py-2 text-xs font-semibold hover:bg-[#FAF1F2]"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" /> Send
                            Revision Note
                          </button>

                          {order.proofStatus !== "approved_for_print" && (
                            <button
                              type="button"
                              onClick={handleApproveProof}
                              disabled={submittingProofAction}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 text-white px-5 py-2 text-xs font-semibold hover:bg-emerald-800 shadow-sm"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              Draft for Printing ✓
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#FAF6F0] border border-dashed border-[#DECAB8] p-8 text-center space-y-2">
                  <Sparkles className="w-6 h-6 text-[#7D2938] mx-auto" />
                  <p className="font-serif-editorial text-xl font-semibold">
                    Your Custom 3D Draft Is Being Handcrafted
                  </p>
                  <p className="text-xs text-[#655458] max-w-md mx-auto">
                    As soon as our designer uploads your magazine draft pages,
                    you’ll be able to flip through your actual issue in 3D right
                    here before printing!
                  </p>
                </div>
              )}
            </div>

            {/* 2. UPLOAD MORE PHOTOS & PAYMENT SCREENSHOT */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white border border-[#E7D7C8] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-editorial text-2xl font-semibold">
                    Your Uploaded Photos ({order.uploadedPhotos.length})
                  </h3>
                  <label className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-white px-4 py-1.5 text-xs font-semibold cursor-pointer">
                    {uploadingMore ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    {uploadingMore ? "Uploading..." : "Add Photos"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingMore}
                      onChange={(e) => handleUploadMorePhotos(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>

                {order.uploadedPhotos.length === 0 ? (
                  <p className="text-xs text-[#6B5A5E]">
                    No direct photos uploaded yet — tap{" "}
                    <strong>Add Photos</strong> above to upload straight from
                    your gallery!
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 max-h-56 overflow-y-auto">
                    {order.uploadedPhotos.map((ph) => (
                      <a
                        key={ph.id}
                        href={ph.url}
                        target="_blank"
                        rel="noreferrer"
                        className="aspect-square rounded-xl overflow-hidden border border-[#E6D7C8] bg-[#F5EDE4]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ph.url}
                          alt={ph.name}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl bg-white border border-[#E7D7C8] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-editorial text-2xl font-semibold">
                    Payment &amp; Confirmation
                  </h3>
                  <Package className="w-4 h-4 text-[#7D2938]" />
                </div>

                {order.paymentVerified ? (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 font-medium">
                    ✓ Payment verified by studio! Your magazine is officially
                    scheduled.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[#5F4E52]">
                      Paid via UPI after chatting in DM? Upload your payment
                      screenshot below for instant confirmation:
                    </p>
                    <input
                      type="text"
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="Optional 12-digit UPI UTR / Ref"
                      className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2 text-base sm:text-xs"
                    />
                    <label className="inline-flex items-center gap-2 rounded-full bg-[#FAF1F2] border border-[#E3BDC5] px-4 py-2 text-xs font-semibold text-[#5B1924] cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      {uploadingPayShot
                        ? "Uploading..."
                        : order.paymentScreenshotUrl
                        ? "Replace Payment Screenshot"
                        : "Attach UPI Payment Screenshot"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handlePaymentUpload(e.target.files?.[0])
                        }
                      />
                    </label>
                    {order.paymentScreenshotUrl && (
                      <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                        <Send className="w-3 h-3" /> Screenshot received —
                        awaiting studio verification!
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
