"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  IndianRupee,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DiscountCoupon,
  MagazineDesign,
  MagazineSpread,
  OrderStatus,
  ServiceAddon,
  ServicePackage,
  StoreData,
} from "@/types/store";
import TmeSeal from "@/components/TmeSeal";

type AdminTab = "designs" | "pricing" | "discounts" | "orders" | "settings";

const EMPTY_DESIGN = (): MagazineDesign => ({
  id: `design-${Date.now()}`,
  title: "New Custom Edition",
  subtitle: "VOL. 01 • SPECIAL KEEPSAKE ISSUE",
  category: "Special Occasion",
  tagline: "Every chapter of your story, printed to hold forever.",
  description:
    "Bespoke magazine edition crafted around your photographs, personal notes, timelines, and favorite memories.",
  coverImage: "/work/anniversary-cover-clean.jpg",
  fullBleedCover: true,
  coverBg: "#8D2A32",
  accentColor: "#FAF2EA",
  spineColor: "#3D1018",
  badge: "New Edition",
  startingPrice: 1499,
  recommendedPages: 20,
  active: true,
  featured: false,
  spreads: [
    {
      id: `sp-${Date.now()}-1`,
      pageLabel: "SPREAD 01 • OPENING STORY",
      heading: "Where Our Favorite Chapter Began",
      handwrittenNote: "handcrafted around your favorite moments ♡",
      storyExcerpt:
        "Custom editorial layout combining your high-resolution photographs, heartfelt notes, and unforgettable milestones.",
      layoutStyle: "editorial",
      accentQuote: "Every memory deserves a page.",
    },
    {
      id: `sp-${Date.now()}-2`,
      pageLabel: "SPREAD 02 • SCRAPBOOK COLLAGE",
      heading: "Little Moments We Never Want to Forget",
      handwrittenNote: "polaroids, inside jokes & favorite lyrics ✨",
      storyExcerpt:
        "Playful scrapbook spread featuring taped polaroid frames, handwritten annotations, and personal letters.",
      layoutStyle: "scrapbook",
      accentQuote: "Made with love, designed just for you.",
    },
  ],
});

export default function AdminDashboardPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [store, setStore] = useState<StoreData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("designs");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Design modal/drawer editing state
  const [editingDesign, setEditingDesign] = useState<MagazineDesign | null>(
    null
  );
  const [uploadingCover, setUploadingCover] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchAdminStore = useCallback(async () => {
    const res = await fetch("/api/admin/store", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as StoreData;
      setStore(data);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/auth");
        const data = await res.json();
        if (data.authenticated) {
          setAuthenticated(true);
          await fetchAdminStore();
        }
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, [fetchAdminStore]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: passwordInput }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Login failed");
      return;
    }
    setAuthenticated(true);
    await fetchAdminStore();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setStore(null);
    setPasswordInput("");
  };

  const persistStore = async (nextStore: StoreData, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/store", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextStore),
      });
      const data = await res.json();
      if (res.ok && data.store) {
        setStore(data.store);
        showToast(successMsg);
        try {
          const bc = new BroadcastChannel("tme_store_sync");
          bc.postMessage({ updatedAt: Date.now() });
          bc.close();
        } catch {
          // BroadcastChannel optional
        }
      } else {
        showToast("Error saving changes.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (file: File) => {
    if (!editingDesign) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setEditingDesign({ ...editingDesign, coverImage: data.url });
        showToast("Cover photo uploaded!");
      }
    } finally {
      setUploadingCover(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5EF] text-[#5B1924]">
        <div className="flex items-center gap-3 text-sm font-semibold">
          <RefreshCw className="w-4 h-4 animate-spin" /> Loading Studio
          Admin...
        </div>
      </div>
    );
  }

  // STUDIO LOGIN SCREEN
  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5EF] px-4 paper-grain">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#E7D7C9] p-8 shadow-[0_24px_65px_rgba(31,25,27,0.09)]">
          <div className="flex flex-col items-center text-center mb-6">
            <TmeSeal size={76} variant="blush" />
            <span className="mt-4 text-[10px] font-bold uppercase tracking-[0.24em] text-[#7D2938]">
              Studio Control Room
            </span>
            <h1 className="font-serif-editorial text-3xl font-semibold text-[#1F191B] mt-1">
              The Memory Edit Admin
            </h1>
            <p className="text-xs text-[#68575B] mt-1">
              Manage 3D magazine designs, service packages, pricing, discounts,
              and customer briefs.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#4A3A3E] mb-1.5">
                Studio Passcode
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter studio passcode"
                className="w-full rounded-xl border border-[#DFCFC1] bg-[#FAF7F2] px-4 py-3 text-sm focus:border-[#5B1924] focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-red-600">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-[#5B1924] text-[#FAF3EC] py-3.5 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#420F18] transition shadow-md"
            >
              Unlock Admin Studio
            </button>

            <div className="rounded-xl bg-[#FAF2F4] border border-[#EBCFD5] p-3 text-center">
              <p className="text-[11px] text-[#5B1924]">
                Default local passcode:{" "}
                <button
                  type="button"
                  onClick={() => setPasswordInput("memoryedit")}
                  className="font-mono font-bold underline underline-offset-2"
                >
                  memoryedit
                </button>{" "}
                (tap to fill • override via <code className="font-mono">ADMIN_PASSWORD</code> env var)
              </p>
            </div>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E5B5F] hover:text-[#5B1924]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to 3D Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!store) return null;

  return (
    <div className="min-h-screen bg-[#FAF5EF] text-[#1F191B] pb-20">
      {/* Top Studio Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#E6D7C9] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TmeSeal size={42} variant="blush" />
            <div>
              <h1 className="font-serif-editorial text-2xl font-semibold leading-none">
                {store.settings.brandName}{" "}
                <span className="italic text-[#7D2938]">Studio Admin</span>
              </h1>
              <p className="text-[11px] text-[#6E5B5F] mt-0.5">
                Changes go live immediately on the 3D website
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DECBC0] bg-white px-4 py-2 text-xs font-semibold text-[#2C2023] hover:border-[#5B1924] transition"
            >
              View Live 3D Site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => persistStore(store, "All studio changes saved!")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-5 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019] transition shadow-sm disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save All"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center h-9 w-9 rounded-full border border-[#E5D5C7] text-[#6E5A5E] hover:text-[#5B1924] transition"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Floating Save Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-full bg-[#1F191B] text-[#FAF5EF] px-5 py-3 text-xs font-semibold shadow-2xl flex items-center gap-2">
          <Check className="w-4 h-4 text-[#F4D6DA]" /> {toast}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl bg-white border border-[#E8D9CC] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#7A666A] font-semibold">
              Active 3D Designs
            </p>
            <p className="font-serif-editorial text-3xl font-bold text-[#1F191B] mt-1">
              {store.designs.filter((d) => d.active).length}{" "}
              <span className="text-sm font-sans font-normal text-[#7E6B6F]">
                / {store.designs.length}
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E8D9CC] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#7A666A] font-semibold">
              Service Packages
            </p>
            <p className="font-serif-editorial text-3xl font-bold text-[#1F191B] mt-1">
              {store.packages.filter((p) => p.active).length} Tiers
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E8D9CC] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#7A666A] font-semibold">
              Active Coupons
            </p>
            <p className="font-serif-editorial text-3xl font-bold text-[#5B1924] mt-1">
              {store.coupons.filter((c) => c.active).length} Live
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E8D9CC] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#7A666A] font-semibold">
              Customer Orders
            </p>
            <p className="font-serif-editorial text-3xl font-bold text-[#1F191B] mt-1">
              {store.orders.length} Briefs
            </p>
          </div>
        </div>

        {/* Navigation Tabs (Horizontally scrollable on mobile phones) */}
        <div className="flex items-center gap-2 mb-6 sm:mb-8 border-b border-[#E6D7C9] pb-3.5 overflow-x-auto no-scrollbar">
          {[
            { id: "designs", label: "Magazine Designs", icon: BookOpen },
            { id: "pricing", label: "Pricing & Packages", icon: IndianRupee },
            { id: "discounts", label: "Discounts & Banners", icon: Tag },
            {
              id: "orders",
              label: `Orders (${store.orders.length})`,
              icon: ShoppingBag,
            },
            { id: "settings", label: "Brand Settings", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`shrink-0 inline-flex items-center gap-2 rounded-full px-4 sm:px-5 py-2 sm:py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-md"
                    : "bg-white text-[#4E3E42] border border-[#E6D7C9] hover:border-[#C29BA3]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* =========================================================
            TAB 1: MAGAZINE DESIGNS MANAGEMENT
           ========================================================= */}
        {activeTab === "designs" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif-editorial text-3xl font-semibold">
                  3D Magazine Designs &amp; Editions
                </h2>
                <p className="text-xs text-[#665559]">
                  Add new magazine themes, upload custom cover photography, pick
                  3D spine &amp; cover colors, or edit interior flipbook
                  spreads.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDesign(EMPTY_DESIGN())}
                className="inline-flex items-center gap-2 rounded-full bg-[#1F191B] text-[#FAF5EF] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924] transition self-start"
              >
                <Plus className="w-4 h-4" /> Add New Design
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {store.designs.map((d) => (
                <div
                  key={d.id}
                  className={`rounded-3xl bg-white border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start transition ${
                    d.active
                      ? "border-[#E6D7C9]"
                      : "border-dashed border-[#D5C6B9] opacity-65"
                  }`}
                >
                  {/* Mini 3D Cover Thumbnail */}
                  <div
                    style={{
                      backgroundColor: d.coverBg,
                      color: d.accentColor,
                    }}
                    className="w-24 h-32 rounded-lg p-2 flex flex-col justify-between shrink-0 shadow-md overflow-hidden"
                  >
                    <p className="font-serif-editorial text-[11px] font-semibold uppercase leading-tight line-clamp-2">
                      {d.title}
                    </p>
                    <div className="flex-1 my-1 rounded overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={d.coverImage}
                        alt={d.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[8px] opacity-80">{d.category}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#FAF1F2] px-2.5 py-0.5 text-[10px] font-bold text-[#7D2938]">
                        {d.category}
                      </span>
                      {d.featured && (
                        <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold">
                          Hero Featured
                        </span>
                      )}
                      {!d.active && (
                        <span className="rounded-full bg-neutral-200 text-neutral-700 px-2.5 py-0.5 text-[10px] font-bold">
                          Hidden
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif-editorial text-2xl font-semibold mt-1 truncate">
                      {d.title}
                    </h3>
                    <p className="text-xs text-[#635256] line-clamp-2 mt-0.5">
                      {d.description}
                    </p>
                    <p className="text-xs font-semibold text-[#5B1924] mt-2">
                      Starts ₹{d.startingPrice.toLocaleString("en-IN")} •{" "}
                      {d.recommendedPages} Pages • {d.spreads.length} 3D Spreads
                    </p>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingDesign(structuredClone(d))
                        }
                        className="rounded-full bg-[#FAF2F4] border border-[#E5C3CA] px-3.5 py-1.5 text-xs font-semibold text-[#5B1924] hover:bg-[#F4D6DA] transition"
                      >
                        Edit Design &amp; Spreads
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const next = {
                            ...store,
                            designs: store.designs.map((item) =>
                              item.id === d.id
                                ? { ...item, active: !item.active }
                                : item
                            ),
                          };
                          persistStore(
                            next,
                            d.active
                              ? "Design hidden from storefront"
                              : "Design published!"
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E2D3C5] px-3 py-1.5 text-xs font-medium text-[#5A494D] hover:border-[#5B1924]"
                      >
                        {d.active ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hide
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Show
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const next = {
                            ...store,
                            designs: store.designs.map((item) => ({
                              ...item,
                              featured: item.id === d.id,
                            })),
                          };
                          persistStore(next, `${d.title} set as Hero 3D Issue!`);
                        }}
                        className="rounded-full border border-[#E2D3C5] px-3 py-1.5 text-xs font-medium text-[#5A494D] hover:border-[#5B1924]"
                      >
                        Set as Hero
                      </button>

                      {store.designs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = {
                              ...store,
                              designs: store.designs.filter(
                                (item) => item.id !== d.id
                              ),
                            };
                            persistStore(next, "Design removed.");
                          }}
                          className="inline-flex items-center justify-center h-8 w-8 rounded-full text-red-600 hover:bg-red-50"
                          title="Delete design"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DESIGN EDITOR MODAL */}
        {editingDesign && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-4xl rounded-3xl bg-[#FAF5EF] border border-[#E5D5C7] p-6 sm:p-8 shadow-2xl my-auto max-h-[92vh] overflow-y-auto space-y-6">
              <div className="flex items-center justify-between border-b border-[#E5D5C7] pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7D2938]">
                    3D Edition Editor
                  </span>
                  <h3 className="font-serif-editorial text-3xl font-semibold">
                    {editingDesign.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDesign(null)}
                  className="rounded-full border border-[#DFCEC0] bg-white px-4 py-1.5 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Live Mini 3D Cover Preview */}
                <div className="md:col-span-4 flex flex-col items-center">
                  <div
                    style={{
                      backgroundColor: editingDesign.coverBg,
                      color: editingDesign.accentColor,
                    }}
                    className="w-48 h-64 rounded-r-xl rounded-l-sm p-4 flex flex-col justify-between shadow-2xl border border-black/15"
                  >
                    <div>
                      <p className="text-[8px] tracking-[0.24em] uppercase opacity-75">
                        THE MEMORY EDIT
                      </p>
                      <p className="font-serif-editorial text-xl font-semibold uppercase leading-tight mt-0.5">
                        {editingDesign.title}
                      </p>
                      <p className="text-[8px] uppercase tracking-wider opacity-80 truncate">
                        {editingDesign.subtitle}
                      </p>
                    </div>
                    <div className="my-2 flex-1 rounded overflow-hidden border border-current/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={editingDesign.coverImage}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="font-handwritten text-sm truncate">
                      {editingDesign.tagline}
                    </p>
                  </div>

                  {/* Cover Image Upload or Preset */}
                  <label className="mt-4 inline-flex items-center gap-2 rounded-full bg-white border border-[#DCCAB9] px-4 py-2 text-xs font-semibold cursor-pointer hover:border-[#5B1924] transition">
                    <Upload className="w-3.5 h-3.5 text-[#5B1924]" />
                    {uploadingCover
                      ? "Uploading..."
                      : "Upload Cover Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCoverUpload(f);
                      }}
                    />
                  </label>
                </div>

                {/* Form Fields */}
                <div className="md:col-span-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Edition Title
                      </label>
                      <input
                        type="text"
                        value={editingDesign.title}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            title: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Category (Occasion)
                      </label>
                      <input
                        type="text"
                        value={editingDesign.category}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            category: e.target.value,
                          })
                        }
                        placeholder="Anniversary, Friendship, Wedding, Travel..."
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Cover Subtitle
                      </label>
                      <input
                        type="text"
                        value={editingDesign.subtitle}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            subtitle: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Highlight Badge (Optional)
                      </label>
                      <input
                        type="text"
                        value={editingDesign.badge || ""}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            badge: e.target.value,
                          })
                        }
                        placeholder="e.g. Signature Bestseller"
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Handwritten Cover Quote / Tagline
                    </label>
                    <input
                      type="text"
                      value={editingDesign.tagline}
                      onChange={(e) =>
                        setEditingDesign({
                          ...editingDesign,
                          tagline: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={editingDesign.description}
                      onChange={(e) =>
                        setEditingDesign({
                          ...editingDesign,
                          description: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Start Price (₹)
                      </label>
                      <input
                        type="number"
                        value={editingDesign.startingPrice}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            startingPrice: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Rec. Pages
                      </label>
                      <input
                        type="number"
                        value={editingDesign.recommendedPages}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            recommendedPages: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Cover Color
                      </label>
                      <input
                        type="color"
                        value={editingDesign.coverBg}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            coverBg: e.target.value,
                          })
                        }
                        className="h-9 w-full rounded-lg border border-[#DFCFC1] bg-white p-1 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Text Color
                      </label>
                      <input
                        type="color"
                        value={editingDesign.accentColor}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            accentColor: e.target.value,
                          })
                        }
                        className="h-9 w-full rounded-lg border border-[#DFCFC1] bg-white p-1 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        3D Spine
                      </label>
                      <input
                        type="color"
                        value={editingDesign.spineColor}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            spineColor: e.target.value,
                          })
                        }
                        className="h-9 w-full rounded-lg border border-[#DFCFC1] bg-white p-1 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Cover Image Path or URL
                    </label>
                    <input
                      type="text"
                      value={editingDesign.coverImage}
                      onChange={(e) =>
                        setEditingDesign({
                          ...editingDesign,
                          coverImage: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs font-mono"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B1924] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingDesign.fullBleedCover)}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            fullBleedCover: e.target.checked,
                          })
                        }
                        className="accent-[#5B1924]"
                      />
                      Full-Bleed Printed Cover Photo (Edge-to-Edge 3D Book)
                    </label>
                  </div>
                </div>
              </div>

              {/* Interior 3D Spreads Editor */}
              <div className="pt-4 border-t border-[#E5D5C7] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif-editorial text-2xl font-semibold">
                    Interior 3D Flipbook Spreads ({editingDesign.spreads.length}
                    )
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSpread: MagazineSpread = {
                        id: `sp-${Date.now()}`,
                        pageLabel: `SPREAD 0${
                          editingDesign.spreads.length + 1
                        } • CHAPTER`,
                        heading: "New Story Spread",
                        handwrittenNote: "handwritten memory note ♡",
                        storyExcerpt:
                          "Describe what goes on this custom spread...",
                        layoutStyle: "editorial",
                        accentQuote: "Every memory deserves a page.",
                      };
                      setEditingDesign({
                        ...editingDesign,
                        spreads: [...editingDesign.spreads, nextSpread],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#DCCAB9] px-3.5 py-1.5 text-xs font-semibold hover:border-[#5B1924]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add 3D Spread
                  </button>
                </div>

                <div className="space-y-3">
                  {editingDesign.spreads.map((sp, idx) => (
                    <div
                      key={sp.id}
                      className="rounded-2xl bg-white border border-[#E7D8CA] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#7D2938]">
                          Spread #{idx + 1}
                        </span>
                        {editingDesign.spreads.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingDesign({
                                ...editingDesign,
                                spreads: editingDesign.spreads.filter(
                                  (item) => item.id !== sp.id
                                ),
                              })
                            }
                            className="text-xs text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={sp.heading}
                          onChange={(e) => {
                            const copy = [...editingDesign.spreads];
                            copy[idx] = { ...sp, heading: e.target.value };
                            setEditingDesign({
                              ...editingDesign,
                              spreads: copy,
                            });
                          }}
                          placeholder="Spread Heading"
                          className="rounded-lg border border-[#DFCFC1] px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={sp.handwrittenNote}
                          onChange={(e) => {
                            const copy = [...editingDesign.spreads];
                            copy[idx] = {
                              ...sp,
                              handwrittenNote: e.target.value,
                            };
                            setEditingDesign({
                              ...editingDesign,
                              spreads: copy,
                            });
                          }}
                          placeholder="Handwritten Script Note"
                          className="rounded-lg border border-[#DFCFC1] px-3 py-1.5 text-xs"
                        />
                        <select
                          value={sp.layoutStyle}
                          onChange={(e) => {
                            const copy = [...editingDesign.spreads];
                            copy[idx] = {
                              ...sp,
                              layoutStyle: e.target
                                .value as MagazineSpread["layoutStyle"],
                            };
                            setEditingDesign({
                              ...editingDesign,
                              spreads: copy,
                            });
                          }}
                          className="rounded-lg border border-[#DFCFC1] px-3 py-1.5 text-xs bg-white"
                        >
                          <option value="editorial">Editorial Layout</option>
                          <option value="scrapbook">Scrapbook Layout</option>
                          <option value="collage">Doodle Cutout Collage</option>
                          <option value="letter">Letter &amp; Soundtrack</option>
                        </select>
                      </div>
                      <textarea
                        rows={2}
                        value={sp.storyExcerpt}
                        onChange={(e) => {
                          const copy = [...editingDesign.spreads];
                          copy[idx] = { ...sp, storyExcerpt: e.target.value };
                          setEditingDesign({ ...editingDesign, spreads: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] px-3 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5D5C7]">
                <button
                  type="button"
                  onClick={() => setEditingDesign(null)}
                  className="rounded-full border border-[#DCCAB9] bg-white px-5 py-2.5 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const exists = store.designs.some(
                      (item) => item.id === editingDesign.id
                    );
                    const nextDesigns = exists
                      ? store.designs.map((item) =>
                          item.id === editingDesign.id ? editingDesign : item
                        )
                      : [editingDesign, ...store.designs];

                    await persistStore(
                      { ...store, designs: nextDesigns },
                      exists
                        ? "Magazine design updated!"
                        : "New 3D magazine design added!"
                    );
                    setEditingDesign(null);
                  }}
                  className="rounded-full bg-[#5B1924] text-[#FAF3EC] px-7 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019]"
                >
                  Save 3D Edition
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 2: PRICING, SERVICE PACKAGES & ADD-ONS
           ========================================================= */}
        {activeTab === "pricing" && (
          <div className="space-y-10">
            {/* Service Packages */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif-editorial text-3xl font-semibold">
                    Service Packages &amp; Page Tiers (₹)
                  </h2>
                  <p className="text-xs text-[#665559]">
                    Update package prices, strike-through original prices (shows
                    automatic savings badges!), page counts, and included
                    features.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newPkg: ServicePackage = {
                      id: `pkg-${Date.now()}`,
                      name: "New Custom Tier",
                      tagline: "Tailored edition for special celebrations",
                      pages: 24,
                      price: 2299,
                      originalPrice: 2799,
                      deliveryDays: "6–8 working days",
                      features: [
                        "24 bespoke custom-designed pages",
                        "Digital proof approval before printing",
                        "Kraft-sealed TME gift packaging",
                      ],
                      popular: false,
                      active: true,
                    };
                    setStore({
                      ...store,
                      packages: [...store.packages, newPkg],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F191B] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924]"
                >
                  <Plus className="w-4 h-4" /> Add Service Tier
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {store.packages.map((pkg, idx) => (
                  <div
                    key={pkg.id}
                    className="rounded-3xl bg-white border border-[#E6D7C9] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={pkg.active}
                          onChange={(e) => {
                            const copy = [...store.packages];
                            copy[idx] = { ...pkg, active: e.target.checked };
                            setStore({ ...store, packages: copy });
                          }}
                          className="accent-[#5B1924]"
                        />
                        Visible on Site
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#7D2938]">
                        <input
                          type="checkbox"
                          checked={pkg.popular}
                          onChange={(e) => {
                            const copy = [...store.packages];
                            copy[idx] = { ...pkg, popular: e.target.checked };
                            setStore({ ...store, packages: copy });
                          }}
                          className="accent-[#5B1924]"
                        />
                        Most Loved Badge
                      </label>
                    </div>

                    <input
                      type="text"
                      value={pkg.name}
                      onChange={(e) => {
                        const copy = [...store.packages];
                        copy[idx] = { ...pkg, name: e.target.value };
                        setStore({ ...store, packages: copy });
                      }}
                      placeholder="Package Name"
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm font-semibold"
                    />
                    <input
                      type="text"
                      value={pkg.tagline}
                      onChange={(e) => {
                        const copy = [...store.packages];
                        copy[idx] = { ...pkg, tagline: e.target.value };
                        setStore({ ...store, packages: copy });
                      }}
                      placeholder="Short Tagline"
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-1.5 text-xs"
                    />

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          value={pkg.price}
                          onChange={(e) => {
                            const copy = [...store.packages];
                            copy[idx] = {
                              ...pkg,
                              price: Number(e.target.value),
                            };
                            setStore({ ...store, packages: copy });
                          }}
                          className="w-full rounded-lg border border-[#DFCFC1] px-2.5 py-1.5 text-sm font-bold text-[#5B1924]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                          MRP / Old (₹)
                        </label>
                        <input
                          type="number"
                          value={pkg.originalPrice || ""}
                          onChange={(e) => {
                            const copy = [...store.packages];
                            copy[idx] = {
                              ...pkg,
                              originalPrice: e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            };
                            setStore({ ...store, packages: copy });
                          }}
                          className="w-full rounded-lg border border-[#DFCFC1] px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                          Pages
                        </label>
                        <input
                          type="number"
                          value={pkg.pages}
                          onChange={(e) => {
                            const copy = [...store.packages];
                            copy[idx] = {
                              ...pkg,
                              pages: Number(e.target.value),
                            };
                            setStore({ ...store, packages: copy });
                          }}
                          className="w-full rounded-lg border border-[#DFCFC1] px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Delivery Turnaround
                      </label>
                      <input
                        type="text"
                        value={pkg.deliveryDays}
                        onChange={(e) => {
                          const copy = [...store.packages];
                          copy[idx] = { ...pkg, deliveryDays: e.target.value };
                          setStore({ ...store, packages: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] px-3 py-1.5 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Features (One per line)
                      </label>
                      <textarea
                        rows={4}
                        value={pkg.features.join("\n")}
                        onChange={(e) => {
                          const copy = [...store.packages];
                          copy[idx] = {
                            ...pkg,
                            features: e.target.value
                              .split("\n")
                              .filter((line) => line.trim() !== ""),
                          };
                          setStore({ ...store, packages: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] px-3 py-2 text-xs"
                      />
                    </div>

                    {store.packages.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setStore({
                            ...store,
                            packages: store.packages.filter(
                              (item) => item.id !== pkg.id
                            ),
                          })
                        }
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove Tier
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Extra Spread Rate + Add-ons */}
            <div className="rounded-3xl bg-white border border-[#E6D7C9] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE4D8] pb-4">
                <div>
                  <h3 className="font-serif-editorial text-2xl font-semibold">
                    Extra Page Rate &amp; Finishing Add-ons
                  </h3>
                  <p className="text-xs text-[#68575B]">
                    Customize per-spread pricing and optional add-ons in the 3D
                    Configurator.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">
                    Extra 2-Page Spread Rate (₹):
                  </span>
                  <input
                    type="number"
                    value={store.settings.extraSpreadPrice}
                    onChange={(e) =>
                      setStore({
                        ...store,
                        settings: {
                          ...store.settings,
                          extraSpreadPrice: Number(e.target.value),
                        },
                      })
                    }
                    className="w-24 rounded-xl border border-[#DFCFC1] px-3 py-1.5 text-sm font-bold text-[#5B1924]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {store.addons.map((addon, idx) => (
                  <div
                    key={addon.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-2xl bg-[#FAF6F0] border border-[#EAE0D5] p-3.5"
                  >
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={addon.name}
                        onChange={(e) => {
                          const copy = [...store.addons];
                          copy[idx] = { ...addon, name: e.target.value };
                          setStore({ ...store, addons: copy });
                        }}
                        placeholder="Add-on Name"
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-3 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <input
                        type="text"
                        value={addon.description}
                        onChange={(e) => {
                          const copy = [...store.addons];
                          copy[idx] = { ...addon, description: e.target.value };
                          setStore({ ...store, addons: copy });
                        }}
                        placeholder="Description"
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-center gap-1.5">
                      <span className="text-xs font-semibold">₹</span>
                      <input
                        type="number"
                        value={addon.price}
                        onChange={(e) => {
                          const copy = [...store.addons];
                          copy[idx] = {
                            ...addon,
                            price: Number(e.target.value),
                          };
                          setStore({ ...store, addons: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-2.5 py-1.5 text-xs font-bold"
                      />
                    </div>
                    <div className="md:col-span-1 flex items-center justify-end gap-2">
                      <input
                        type="checkbox"
                        checked={addon.active}
                        onChange={(e) => {
                          const copy = [...store.addons];
                          copy[idx] = { ...addon, active: e.target.checked };
                          setStore({ ...store, addons: copy });
                        }}
                        className="accent-[#5B1924]"
                        title="Toggle active"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setStore({
                            ...store,
                            addons: store.addons.filter(
                              (item) => item.id !== addon.id
                            ),
                          })
                        }
                        className="text-red-600 hover:bg-red-50 p-1 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const nextAddon: ServiceAddon = {
                      id: `addon-${Date.now()}`,
                      name: "New Finishing Touch",
                      description: "Optional custom upgrade",
                      price: 199,
                      active: true,
                    };
                    setStore({
                      ...store,
                      addons: [...store.addons, nextAddon],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold hover:border-[#5B1924]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Add-on
                </button>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    persistStore(store, "Pricing, packages & add-ons updated!")
                  }
                  className="rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019]"
                >
                  Save Pricing Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 3: DISCOUNTS, SALE BANNER & PROMO CODES
           ========================================================= */}
        {activeTab === "discounts" && (
          <div className="space-y-8">
            {/* Site-Wide Announcement Sale Banner */}
            <div className="rounded-3xl bg-white border border-[#E6D7C9] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif-editorial text-3xl font-semibold">
                    Site-Wide Offer Banner
                  </h2>
                  <p className="text-xs text-[#665559]">
                    Appears at the very top of the 3D website with a 1-click
                    promo apply button.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-full bg-[#FAF1F2] px-4 py-2 text-xs font-semibold text-[#5B1924] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={store.promoBanner.enabled}
                    onChange={(e) =>
                      setStore({
                        ...store,
                        promoBanner: {
                          ...store.promoBanner,
                          enabled: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#5B1924]"
                  />
                  Banner Enabled
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    Pill Badge
                  </label>
                  <input
                    type="text"
                    value={store.promoBanner.badge}
                    onChange={(e) =>
                      setStore({
                        ...store,
                        promoBanner: {
                          ...store.promoBanner,
                          badge: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold mb-1">
                    Announcement Message
                  </label>
                  <input
                    type="text"
                    value={store.promoBanner.message}
                    onChange={(e) =>
                      setStore({
                        ...store,
                        promoBanner: {
                          ...store.promoBanner,
                          message: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    Quick-Apply Coupon Code
                  </label>
                  <input
                    type="text"
                    value={store.promoBanner.couponCode}
                    onChange={(e) =>
                      setStore({
                        ...store,
                        promoBanner: {
                          ...store.promoBanner,
                          couponCode: e.target.value.toUpperCase(),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm uppercase font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Promo / Coupon Codes */}
            <div className="rounded-3xl bg-white border border-[#E6D7C9] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif-editorial text-3xl font-semibold">
                    Discount &amp; Coupon Codes
                  </h3>
                  <p className="text-xs text-[#665559]">
                    Create percentage (%) or flat (₹) discount codes for
                    festivals, anniversaries, or Instagram followers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newCoupon: DiscountCoupon = {
                      id: `coup-${Date.now()}`,
                      code: "SPECIAL10",
                      type: "percentage",
                      value: 10,
                      minOrderAmount: 1200,
                      label: "10% OFF Special Offer",
                      active: true,
                    };
                    setStore({
                      ...store,
                      coupons: [newCoupon, ...store.coupons],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F191B] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924]"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Create Promo Code
                </button>
              </div>

              <div className="space-y-3">
                {store.coupons.map((coupon, idx) => (
                  <div
                    key={coupon.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-2xl bg-[#FAF6F0] border border-[#EAE0D5] p-4"
                  >
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Code
                      </label>
                      <input
                        type="text"
                        value={coupon.code}
                        onChange={(e) => {
                          const copy = [...store.coupons];
                          copy[idx] = {
                            ...coupon,
                            code: e.target.value.toUpperCase(),
                          };
                          setStore({ ...store, coupons: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-3 py-1.5 text-xs font-mono font-bold uppercase text-[#5B1924]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Discount Type
                      </label>
                      <select
                        value={coupon.type}
                        onChange={(e) => {
                          const copy = [...store.coupons];
                          copy[idx] = {
                            ...coupon,
                            type: e.target.value as "percentage" | "flat",
                          };
                          setStore({ ...store, coupons: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="flat">Flat Amount (₹)</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Value ({coupon.type === "percentage" ? "%" : "₹"})
                      </label>
                      <input
                        type="number"
                        value={coupon.value}
                        onChange={(e) => {
                          const copy = [...store.coupons];
                          copy[idx] = {
                            ...coupon,
                            value: Number(e.target.value),
                          };
                          setStore({ ...store, coupons: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-2.5 py-1.5 text-xs font-bold"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Min Order (₹)
                      </label>
                      <input
                        type="number"
                        value={coupon.minOrderAmount}
                        onChange={(e) => {
                          const copy = [...store.coupons];
                          copy[idx] = {
                            ...coupon,
                            minOrderAmount: Number(e.target.value),
                          };
                          setStore({ ...store, coupons: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[10px] font-bold uppercase text-[#7A6569] mb-1">
                        Offer Label
                      </label>
                      <input
                        type="text"
                        value={coupon.label}
                        onChange={(e) => {
                          const copy = [...store.coupons];
                          copy[idx] = { ...coupon, label: e.target.value };
                          setStore({ ...store, coupons: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div className="md:col-span-1 flex items-center justify-end gap-2 pt-4">
                      <input
                        type="checkbox"
                        checked={coupon.active}
                        onChange={(e) => {
                          const copy = [...store.coupons];
                          copy[idx] = { ...coupon, active: e.target.checked };
                          setStore({ ...store, coupons: copy });
                        }}
                        className="accent-[#5B1924]"
                        title="Active"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setStore({
                            ...store,
                            coupons: store.coupons.filter(
                              (item) => item.id !== coupon.id
                            ),
                          })
                        }
                        className="text-red-600 hover:bg-red-50 p-1 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  persistStore(store, "Discounts & sale banner saved!")
                }
                className="rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019]"
              >
                Save Discounts &amp; Banner
              </button>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 4: CUSTOMER ORDERS & BRIEFS
           ========================================================= */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif-editorial text-3xl font-semibold">
                Customer 3D Magazine Briefs &amp; Orders
              </h2>
              <p className="text-xs text-[#665559]">
                Every brief submitted from the 3D Configurator lands here with
                cover choices, privacy flags, and Google Drive photo folders.
              </p>
            </div>

            {store.orders.length === 0 ? (
              <div className="rounded-3xl bg-white border border-[#E6D7C9] p-12 text-center text-sm text-[#6E5C60]">
                No customer briefs yet. Try submitting one from the 3D Studio!
              </div>
            ) : (
              <div className="space-y-4">
                {store.orders.map((order, idx) => (
                  <div
                    key={order.id}
                    className="rounded-3xl bg-white border border-[#E6D7C9] p-6 space-y-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#5B1924] bg-[#FAF1F2] px-2.5 py-0.5 rounded-full">
                            {order.id}
                          </span>
                          <span className="text-xs text-[#7A666A]">
                            {new Date(order.createdAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </span>
                          {order.keepPrivate && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#241A1D] text-[#F4D6DA] px-2.5 py-0.5 text-[10px] font-bold">
                              <Lock className="w-3 h-3" /> Private Vault (Do Not
                              Post)
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif-editorial text-2xl font-semibold mt-1">
                          {order.customerName} •{" "}
                          <span className="text-[#7D2938]">
                            {order.occasion}
                          </span>
                        </h3>
                        <p className="text-xs text-[#5E4D51]">
                          Phone / WhatsApp: <strong>{order.phone}</strong>
                          {order.occasionDate
                            ? ` • Target Date: ${order.occasionDate}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <select
                          value={order.status}
                          onChange={(e) => {
                            const copy = [...store.orders];
                            copy[idx] = {
                              ...order,
                              status: e.target.value as OrderStatus,
                            };
                            const next = { ...store, orders: copy };
                            persistStore(next, `Order ${order.id} updated!`);
                          }}
                          className="rounded-full border border-[#DCCAB9] bg-[#FAF6F0] px-4 py-1.5 text-xs font-semibold"
                        >
                          <option value="new">New Inquiry</option>
                          <option value="contacted">Contacted / Paid</option>
                          <option value="designing">In Layout Design</option>
                          <option value="proof_sent">Digital Proof Sent</option>
                          <option value="printed_shipped">
                            Printed &amp; Shipped
                          </option>
                        </select>

                        <a
                          href={`https://wa.me/91${order.phone
                            .replace(/\D/g, "")
                            .slice(-10)}?text=${encodeURIComponent(
                            `Hi ${order.customerName}! 🩷 Thank you for customizing your magazine (${order.id} — ${order.designTitle}) with The Memory Edit!`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-emerald-700 text-white px-4 py-1.5 text-xs font-semibold hover:bg-emerald-800 transition"
                        >
                          WhatsApp Reply
                        </a>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-2xl bg-[#FAF6F0] border border-[#ECE1D5] p-4 text-xs">
                      <div>
                        <p className="font-bold uppercase text-[10px] text-[#7A6569]">
                          3D Edition &amp; Cover
                        </p>
                        <p className="font-semibold mt-0.5">
                          {order.designTitle} ({order.packageName} •{" "}
                          {order.totalPages} Pages)
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            style={{ backgroundColor: order.coverColor }}
                            className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                          />
                          <span className="truncate">
                            “{order.customCoverTitle}”
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="font-bold uppercase text-[10px] text-[#7A6569]">
                          Story Notes &amp; Photos
                        </p>
                        <p className="text-[#4F3F43] mt-0.5 line-clamp-2">
                          {order.storyNotes || "No extra notes submitted."}
                        </p>
                        {order.driveLink && (
                          <a
                            href={order.driveLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#5B1924] font-semibold underline mt-1"
                          >
                            <FolderOpen className="w-3.5 h-3.5" /> Open Google
                            Drive Folder
                          </a>
                        )}
                      </div>

                      <div className="md:text-right">
                        <p className="font-bold uppercase text-[10px] text-[#7A6569]">
                          Quote Summary
                        </p>
                        <p className="text-[#5F4E52] mt-0.5">
                          Subtotal: ₹{order.subtotal.toLocaleString("en-IN")}
                          {order.discountAmount > 0
                            ? ` • Promo (${order.couponCode}): -₹${order.discountAmount}`
                            : ""}
                        </p>
                        <p className="font-serif-editorial text-2xl font-bold text-[#5B1924] mt-0.5">
                          ₹{order.finalTotal.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            TAB 5: BRAND SETTINGS & BACKUP
           ========================================================= */}
        {activeTab === "settings" && (
          <div className="rounded-3xl bg-white border border-[#E6D7C9] p-6 sm:p-8 space-y-6 max-w-3xl">
            <div>
              <h2 className="font-serif-editorial text-3xl font-semibold">
                Brand Contact &amp; Storefront Settings
              </h2>
              <p className="text-xs text-[#665559]">
                Configure Instagram handle, WhatsApp ordering number, and
                brand copy.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={store.settings.brandName}
                  onChange={(e) =>
                    setStore({
                      ...store,
                      settings: {
                        ...store.settings,
                        brandName: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Seal Motto / Tagline
                </label>
                <input
                  type="text"
                  value={store.settings.tagline}
                  onChange={(e) =>
                    setStore({
                      ...store,
                      settings: { ...store.settings, tagline: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Instagram Handle (without @)
                </label>
                <input
                  type="text"
                  value={store.settings.instagramHandle}
                  onChange={(e) =>
                    setStore({
                      ...store,
                      settings: {
                        ...store.settings,
                        instagramHandle: e.target.value.replace("@", ""),
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  WhatsApp Number (with country code, e.g. 919876543210)
                </label>
                <input
                  type="text"
                  value={store.settings.whatsappNumber}
                  onChange={(e) =>
                    setStore({
                      ...store,
                      settings: {
                        ...store.settings,
                        whatsappNumber: e.target.value,
                      },
                    })
                  }
                  placeholder="Optional — enables direct WhatsApp checkout button"
                  className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Hero Introduction Copy
              </label>
              <textarea
                rows={2}
                value={store.settings.subTagline}
                onChange={(e) =>
                  setStore({
                    ...store,
                    settings: { ...store.settings, subTagline: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Confidentiality / Privacy Pledge Copy
              </label>
              <textarea
                rows={2}
                value={store.settings.privacyPromise}
                onChange={(e) =>
                  setStore({
                    ...store,
                    settings: {
                      ...store.settings,
                      privacyPromise: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#ECE0D4]">
              <button
                type="button"
                onClick={() => persistStore(store, "Brand settings saved!")}
                className="rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019]"
              >
                Save Brand Settings
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(store, null, 2)], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "the-memory-edit-backup.json";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCCAB9] px-4 py-2 text-xs font-semibold hover:border-[#5B1924]"
                >
                  <Download className="w-3.5 h-3.5" /> Export Backup JSON
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
