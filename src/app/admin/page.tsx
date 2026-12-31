"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Gift,
  ImagePlus,
  IndianRupee,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquareQuote,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";
import {
  DiscountCoupon,
  MagazineDesign,
  MagazineSpread,
  OrderInquiry,
  OrderStatus,
  ProofPageItem,
  ServiceAddon,
  ServicePackage,
  StoreData,
  Testimonial,
} from "@/types/store";
import TmeSeal from "@/components/TmeSeal";

type AdminSection = "orders" | "products" | "pricing" | "offers" | "settings";
type OrderDetailTab = "shipping" | "media" | "proof";
type DesignModalTab = "basics" | "style" | "spreads";
type SettingsSubTab = "general" | "payments" | "reviews" | "database";

interface AdminDbHealth {
  status: string;
  database: string;
  engine: string;
  schemaVersion: string;
  tableCount: number;
  latencyMs: number;
  totalRevenueInr?: number;
  tables?: Record<string, number>;
  recentAuditLogs?: {
    id: number;
    createdAt: string;
    actorType: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string | null;
    ipAddress: string | null;
  }[];
}

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: "New Order",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
  },
  contacted: {
    label: "Confirmed",
    badgeClass: "bg-blue-100 text-blue-900 border-blue-200",
  },
  designing: {
    label: "Designing",
    badgeClass: "bg-purple-100 text-purple-900 border-purple-200",
  },
  proof_sent: {
    label: "3D Proof Sent",
    badgeClass: "bg-[#FAF1F2] text-[#5B1924] border-[#E5C2C9]",
  },
  printed_shipped: {
    label: "Shipped",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
};

const EMPTY_DESIGN = (): MagazineDesign => ({
  id: `design-${Date.now()}`,
  seoSlug: `custom-edition-${Date.now()}`,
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
  spineColor: "#631920",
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
  ],
});

export default function AdminDashboardPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [store, setStore] = useState<StoreData | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSection>("orders");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Orders pipeline filters & expanded workspace state
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | OrderStatus
  >("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [orderDetailTab, setOrderDetailTab] =
    useState<OrderDetailTab>("shipping");
  const [uploadingProofOrderId, setUploadingProofOrderId] = useState<
    string | null
  >(null);

  // Focused Modals (Products, Packages, Coupons, Reviews)
  const [editingDesign, setEditingDesign] = useState<MagazineDesign | null>(
    null
  );
  const [designModalTab, setDesignModalTab] =
    useState<DesignModalTab>("basics");
  const [uploadingCover, setUploadingCover] = useState(false);

  const [editingPackage, setEditingPackage] = useState<ServicePackage | null>(
    null
  );
  const [editingAddon, setEditingAddon] = useState<ServiceAddon | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<DiscountCoupon | null>(
    null
  );
  const [editingReview, setEditingReview] = useState<Testimonial | null>(null);

  // Settings sub-tab
  const [settingsTab, setSettingsTab] = useState<SettingsSubTab>("general");
  const [testingAlert, setTestingAlert] = useState(false);
  const [dbHealth, setDbHealth] = useState<AdminDbHealth | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);

  const fetchDbHealth = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as AdminDbHealth;
        setDbHealth(data);
      }
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    if (
      authenticated &&
      activeSection === "settings" &&
      settingsTab === "database"
    ) {
      fetchDbHealth();
    }
  }, [authenticated, activeSection, settingsTab, fetchDbHealth]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const updateDraftStore = (next: StoreData) => {
    setStore(next);
    setHasUnsavedChanges(true);
  };

  const fetchAdminStore = useCallback(async () => {
    const res = await fetch("/api/admin/store", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as StoreData;
      setStore(data);
      setHasUnsavedChanges(false);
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
      body: JSON.stringify({
        username: usernameInput,
        password: passwordInput,
      }),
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
        setHasUnsavedChanges(false);
        showToast(successMsg);
        try {
          const bc = new BroadcastChannel("tme_store_sync");
          bc.postMessage({ updatedAt: Date.now() });
          bc.close();
        } catch {
          // Ignore unsupported environments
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

  const handleUploadProofPages = async (
    orderId: string,
    files: FileList | null
  ) => {
    if (!store || !files || files.length === 0) return;
    const orderIdx = store.orders.findIndex((o) => o.id === orderId);
    if (orderIdx === -1) return;
    const targetOrder = store.orders[orderIdx];
    setUploadingProofOrderId(targetOrder.id);

    try {
      const existingCount = targetOrder.proofPages?.length || 0;
      const newPages: ProofPageItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append("file", files[i]);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          const pageNum = existingCount + i + 1;
          newPages.push({
            id: `pf-${Date.now()}-${i}`,
            pageNumber: pageNum,
            label: pageNum === 1 ? "Front Cover" : `Page ${pageNum}`,
            imageUrl: data.url,
          });
        }
      }
      if (newPages.length > 0) {
        const updatedOrders = [...store.orders];
        updatedOrders[orderIdx] = {
          ...targetOrder,
          status: "proof_sent",
          proofStatus: "ready_for_review",
          proofPages: [...(targetOrder.proofPages || []), ...newPages],
        };
        await persistStore(
          { ...store, orders: updatedOrders },
          `Uploaded ${newPages.length} proof pages for ${targetOrder.id}!`
        );
      }
    } finally {
      setUploadingProofOrderId(null);
    }
  };

  const formatCourierLabel = (order: OrderInquiry) => {
    return [
      `TO: ${order.customerName}`,
      [order.addressLine1, order.addressLine2].filter(Boolean).join(", "),
      [order.city, order.state, order.pinCode ? `- ${order.pinCode}` : ""]
        .filter(Boolean)
        .join(" "),
      `Mobile: ${order.phone}${order.email ? ` | Email: ${order.email}` : ""}`,
      `Order: ${order.id} (${order.designTitle} • ${order.totalPages}P)`,
    ]
      .filter(Boolean)
      .join("\n");
  };

  const exportCourierCsv = () => {
    if (!store) return;
    const esc = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const headers = [
      "Order ID",
      "Created At",
      "Customer Name",
      "Mobile / WhatsApp",
      "Email",
      "Address Line 1",
      "Address Line 2",
      "City",
      "State",
      "PIN Code",
      "Edition",
      "Package",
      "Pages",
      "Amount INR",
      "Payment Verified",
      "Status",
      "Courier",
      "Tracking Number",
    ];

    const rows = store.orders.map((o) =>
      [
        o.id,
        o.createdAt,
        o.customerName,
        o.phone,
        o.email || "",
        o.addressLine1 || "",
        o.addressLine2 || "",
        o.city || "",
        o.state || "",
        o.pinCode || "",
        o.designTitle,
        o.packageName,
        o.totalPages,
        o.finalTotal,
        o.paymentVerified ? "YES" : "NO",
        o.status,
        o.courierName || "",
        o.trackingNumber || "",
      ]
        .map(esc)
        .join(",")
    );

    const csv = [headers.map(esc).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `the-memory-edit-orders-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportOrderBundle = (order: OrderInquiry) => {
    const lines = [
      `THE MEMORY EDIT — CLIENT PRODUCTION BRIEF (${order.id})`,
      `====================================================`,
      `Client: ${order.customerName} (${order.phone})`,
      order.email ? `Email: ${order.email}` : "",
      `Shipping Address: ${
        [
          order.addressLine1,
          order.addressLine2,
          order.city,
          order.state,
          order.pinCode,
        ]
          .filter(Boolean)
          .join(", ") || "(Not entered yet)"
      }`,
      `Occasion: ${order.occasion} ${
        order.occasionDate ? `(${order.occasionDate})` : ""
      }`,
      `Edition: ${order.designTitle} — ${order.packageName} (${order.totalPages} Pages)`,
      `Cover Title: ${order.customCoverTitle}`,
      `Cover Subtitle: ${order.customCoverSubtitle}`,
      `Privacy: ${
        order.keepPrivate ? "PRIVATE VAULT (DO NOT POST)" : "Standard"
      }`,
      `Final Total: ₹${order.finalTotal}`,
      ``,
      `STORY NOTES:`,
      order.storyNotes || "(None)",
      ``,
      `GOOGLE DRIVE LINK:`,
      order.driveLink || "(None)",
      ``,
      `DIRECT UPLOADED PHOTOS (${order.uploadedPhotos?.length || 0}):`,
      ...(order.uploadedPhotos || []).map(
        (p, i) =>
          `${i + 1}. ${p.name}${p.caption ? ` [Note: ${p.caption}]` : ""} -> ${
            p.url
          }`
      ),
      ``,
      `SECRET FRIEND & FAMILY WISHES (${order.friendWishes?.length || 0}):`,
      ...(order.friendWishes || []).map(
        (w, i) =>
          `${i + 1}. From ${w.senderName} (${w.relation}):\n"${w.message}"${
            w.photoUrl ? `\nPhoto: ${w.photoUrl}` : ""
          }\n`
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${order.id}-production-brief.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrders = useMemo(() => {
    if (!store) return [];
    const q = orderSearch.trim().toLowerCase();
    return store.orders.filter((o) => {
      if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        (o.email || "").toLowerCase().includes(q) ||
        (o.city || "").toLowerCase().includes(q) ||
        (o.pinCode || "").includes(q)
      );
    });
  }, [store, orderStatusFilter, orderSearch]);

  const orderStats = useMemo(() => {
    if (!store)
      return { total: 0, newCount: 0, proofingCount: 0, totalValue: 0 };
    return {
      total: store.orders.length,
      newCount: store.orders.filter(
        (o) => o.status === "new" || o.proofStatus === "changes_requested"
      ).length,
      proofingCount: store.orders.filter(
        (o) => o.status === "designing" || o.status === "proof_sent"
      ).length,
      totalValue: store.orders.reduce((sum, o) => sum + (o.finalTotal || 0), 0),
    };
  }, [store]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5EF] text-[#5B1924]">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <RefreshCw className="w-4 h-4 animate-spin" /> Loading Studio Admin...
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5EF] px-4 paper-grain">
        <div className="w-full max-w-sm rounded-3xl bg-white border border-[#E7D7C9] p-7 shadow-[0_20px_55px_rgba(31,25,27,0.08)]">
          <div className="flex flex-col items-center text-center mb-6">
            <TmeSeal size={68} variant="blush" />
            <span className="mt-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#7D2938]">
              Private Seller Dashboard
            </span>
            <h1 className="font-serif-editorial text-3xl font-semibold text-[#1F191B] mt-1">
              Studio Sign In
            </h1>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#4A3A3E] mb-1">
                Username
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Owner username"
                className="w-full rounded-xl border border-[#DFCFC1] bg-[#FAF7F2] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4A3A3E] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Studio password"
                className="w-full rounded-xl border border-[#DFCFC1] bg-[#FAF7F2] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-red-600">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-[#5B1924] text-[#FAF3EC] py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#420F18] transition shadow-md"
            >
              Open Admin Panel
            </button>

            <p className="text-[11px] text-center text-[#7A666A] flex items-center justify-center gap-1 pt-1">
              <Lock className="w-3 h-3 text-[#7D2938]" /> Encrypted owner-only
              access
            </p>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E5B5F] hover:text-[#5B1924]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!store) return null;

  const NAV_ITEMS: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: "orders",
      label: "Orders",
      icon: ShoppingBag,
      badge: orderStats.total,
    },
    {
      id: "products",
      label: "Products",
      icon: BookOpen,
      badge: store.designs.filter((d) => d.active).length,
    },
    { id: "pricing", label: "Pricing", icon: IndianRupee },
    { id: "offers", label: "Offers", icon: Tag },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F7F2EC] text-[#1F191B] pb-24 lg:pb-12">
      {/* =========================================================
          CLEAN STICKY TOP BAR
         ========================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#E6D8CB]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TmeSeal size={34} variant="blush" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif-editorial text-lg sm:text-2xl font-semibold leading-none truncate">
                  Studio Admin
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  <Database className="w-2.5 h-2.5" /> Neon DB Live
                </span>
              </div>
              <p className="text-[10px] text-[#7A666A] truncate mt-0.5">
                {store.settings.brandName} • @{store.settings.instagramHandle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchAdminStore()}
              className="h-8 w-8 rounded-full border border-[#E5D5C7] bg-white flex items-center justify-center text-[#5D4C50] hover:border-[#5B1924]"
              title="Refresh from database"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-full border border-[#DECBC0] bg-white px-3 py-1.5 text-xs font-semibold text-[#2C2023] hover:border-[#5B1924] transition"
            >
              <span className="hidden sm:inline">View Store</span>
              <span className="sm:hidden">Store</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={() => persistStore(store, "Changes saved to Neon DB!")}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-3.5 py-1.5 text-xs font-bold shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="h-8 w-8 rounded-full border border-[#E5D5C7] bg-white flex items-center justify-center text-[#6E5A5E] hover:text-[#5B1924]"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Feedback Pill */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-full bg-[#1F191B] text-[#FAF5EF] px-4 py-2.5 text-xs font-semibold shadow-2xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      {/* Floating Unsaved Changes Bar */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-[66px] lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-[#22191C] text-[#FAF3EC] px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3 border border-white/10">
          <span className="text-xs font-semibold">You have unsaved edits</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchAdminStore()}
              className="rounded-full px-3 py-1 text-[11px] font-semibold text-[#DEC9CE] hover:text-white"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => persistStore(store, "Saved live to storefront!")}
              className="rounded-full bg-[#F4D6DA] text-[#5B1924] px-4 py-1 text-xs font-bold"
            >
              {saving ? "Saving..." : "Save Now"}
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          MAIN WORKSPACE: LEFT SIDEBAR (DESKTOP) + FOCUSED CONTENT
         ========================================================= */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 grid grid-cols-1 lg:grid-cols-[215px_1fr] gap-6 items-start">
        {/* Desktop Clean Left Sidebar */}
        <aside className="hidden lg:block sticky top-20 rounded-2xl bg-white border border-[#E7D9CC] p-2 shadow-sm space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#4D3D41] hover:bg-[#FAF4EC]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#FAF1F2] text-[#5B1924]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-[#EFE4D8] px-3 py-2 text-[11px] text-[#6E5C60] space-y-1">
            <p className="font-bold text-[#1F191B]">Weekly Capacity</p>
            <p>
              <strong className="text-[#5B1924]">
                {store.settings.weeklySlotsRemaining}
              </strong>{" "}
              of {store.settings.weeklySlotsTotal} slots open
            </p>
          </div>
        </aside>

        {/* Right Primary Section Content */}
        <main className="min-w-0 space-y-5">
          {/* =========================================================
              SECTION 1: ORDERS PIPELINE (CLEAN SCANNABLE LIST + DRAWER)
             ========================================================= */}
          {activeSection === "orders" && (
            <div className="space-y-4">
              {/* Compact 4-Card KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A666A]">
                    Total Orders
                  </p>
                  <p className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1F191B] mt-0.5">
                    {orderStats.total}
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Needs Attention
                  </p>
                  <p className="font-serif-editorial text-2xl sm:text-3xl font-bold text-amber-800 mt-0.5">
                    {orderStats.newCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938]">
                    In Design / Proof
                  </p>
                  <p className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#5B1924] mt-0.5">
                    {orderStats.proofingCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                    Order Value
                  </p>
                  <p className="font-serif-editorial text-2xl sm:text-3xl font-bold text-emerald-800 mt-0.5">
                    ₹{orderStats.totalValue.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Search + Status Filter + CSV Export Bar */}
              <div className="rounded-2xl bg-white border border-[#E7D9CC] p-3 sm:p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#8B767A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Filter orders by Name, Mobile, ID or City..."
                      className="w-full rounded-xl border border-[#E2D3C5] bg-[#FAF7F3] pl-9 pr-3 py-2 text-base sm:text-xs focus:border-[#5B1924] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={exportCourierCsv}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F191B] text-[#FAF5EF] px-4 py-2 text-xs font-bold hover:bg-[#5B1924] transition shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Courier CSV
                  </button>
                </div>

                {/* Status Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "new", label: "New" },
                      { id: "contacted", label: "Confirmed" },
                      { id: "designing", label: "Designing" },
                      { id: "proof_sent", label: "3D Proof" },
                      { id: "printed_shipped", label: "Shipped" },
                    ] as const
                  ).map((st) => {
                    const active = orderStatusFilter === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setOrderStatusFilter(st.id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          active
                            ? "bg-[#5B1924] text-white"
                            : "bg-[#FAF4EC] text-[#5B4A4E] hover:bg-[#EFE4D7]"
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Scannable Order Cards (Tap any order to open organized 3-tab drawer!) */}
              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-8 text-center text-xs text-[#6E5C60]">
                  No orders match this filter.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredOrders.map((order) => {
                    const orderIdx = store.orders.findIndex(
                      (o) => o.id === order.id
                    );
                    const isExpanded = expandedOrderId === order.id;
                    const statusMeta =
                      ORDER_STATUS_META[order.status] || ORDER_STATUS_META.new;

                    return (
                      <div
                        key={order.id}
                        className={`rounded-2xl bg-white border transition overflow-hidden ${
                          isExpanded
                            ? "border-[#5B1924] shadow-md"
                            : "border-[#E7D9CC] hover:border-[#CBB3B9]"
                        }`}
                      >
                        {/* Compact Summary Header Row */}
                        <div
                          onClick={() =>
                            setExpandedOrderId(isExpanded ? null : order.id)
                          }
                          className="cursor-pointer p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-xs font-bold text-[#5B1924]">
                                  #{order.id}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                                >
                                  {statusMeta.label}
                                </span>
                                {order.keepPrivate && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#22191C] text-[#F4D6DA] px-2 py-0.5 text-[9px] font-bold">
                                    <Lock className="w-2.5 h-2.5" /> Private
                                  </span>
                                )}
                                {order.proofStatus === "approved_for_print" && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[9px] font-bold">
                                    <CheckCircle2 className="w-2.5 h-2.5" />{" "}
                                    Proof Approved
                                  </span>
                                )}
                              </div>

                              <p className="font-serif-editorial text-lg sm:text-xl font-semibold text-[#1F191B] leading-snug mt-0.5 truncate">
                                {order.customerName}{" "}
                                <span className="text-xs font-sans font-normal text-[#6D5B5F]">
                                  • {order.designTitle} ({order.totalPages}p)
                                </span>
                              </p>

                              <p className="text-[11px] text-[#6E5C60] truncate">
                                {order.phone}
                                {order.city || order.pinCode
                                  ? ` • ${[order.city, order.pinCode]
                                      .filter(Boolean)
                                      .join(" - ")}`
                                  : ""}
                                {(order.uploadedPhotos?.length || 0) > 0
                                  ? ` • 📸 ${order.uploadedPhotos?.length}`
                                  : ""}
                                {(order.friendWishes?.length || 0) > 0
                                  ? ` • 💌 ${order.friendWishes?.length}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F1E6DC] shrink-0"
                          >
                            <span className="font-serif-editorial text-xl font-bold text-[#5B1924]">
                              ₹{order.finalTotal.toLocaleString("en-IN")}
                            </span>

                            <select
                              value={order.status}
                              onChange={(e) => {
                                const copy = [...store.orders];
                                copy[orderIdx] = {
                                  ...order,
                                  status: e.target.value as OrderStatus,
                                };
                                persistStore(
                                  { ...store, orders: copy },
                                  `#${order.id} marked ${
                                    ORDER_STATUS_META[
                                      e.target.value as OrderStatus
                                    ].label
                                  }!`
                                );
                              }}
                              className="rounded-xl border border-[#DCCAB9] bg-[#FAF6F0] px-2.5 py-1.5 text-xs font-semibold"
                            >
                              <option value="new">New Order</option>
                              <option value="contacted">Confirmed</option>
                              <option value="designing">Designing</option>
                              <option value="proof_sent">3D Proof Sent</option>
                              <option value="printed_shipped">Shipped</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedOrderId(isExpanded ? null : order.id)
                              }
                              className="h-8 w-8 rounded-xl bg-[#FAF4EC] flex items-center justify-center text-[#5B1924]"
                              aria-label="Toggle order details"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform ${
                                  isExpanded ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Expanded Organized 3-Tab Order Workspace */}
                        {isExpanded && (
                          <div className="border-t border-[#ECE0D4] bg-[#FAF7F3] p-3.5 sm:p-5 space-y-4">
                            {/* Quick Contact & Portal Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex rounded-xl bg-white border border-[#E5D5C7] p-0.5">
                                {(
                                  [
                                    {
                                      id: "shipping",
                                      label: "1. Shipping & Info",
                                    },
                                    {
                                      id: "media",
                                      label: `2. Photos (${
                                        order.uploadedPhotos?.length || 0
                                      }) & Wishes (${
                                        order.friendWishes?.length || 0
                                      })`,
                                    },
                                    {
                                      id: "proof",
                                      label: `3. 3D Proof (${
                                        order.proofPages?.length || 0
                                      }) & Courier`,
                                    },
                                  ] as const
                                ).map((sub) => (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => setOrderDetailTab(sub.id)}
                                    className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-[11px] font-bold transition ${
                                      orderDetailTab === sub.id
                                        ? "bg-[#5B1924] text-white"
                                        : "text-[#5A494D]"
                                    }`}
                                  >
                                    {sub.label}
                                  </button>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <a
                                  href={`https://wa.me/91${order.phone
                                    .replace(/\D/g, "")
                                    .slice(-10)}?text=${encodeURIComponent(
                                    `Hi ${order.customerName}! 🩷 Here is your live 3D Proof & Order Tracker link for ${order.id}: ${
                                      typeof window !== "undefined"
                                        ? window.location.origin
                                        : "https://the-memory-edit.vercel.app"
                                    }/order/${order.id}`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-xl bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-bold hover:bg-emerald-800"
                                >
                                  WhatsApp
                                </a>
                                <Link
                                  href={`/order/${order.id}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 rounded-xl bg-white border border-[#DCCAB9] px-3 py-1.5 text-[11px] font-bold text-[#1F191B]"
                                >
                                  Portal <ExternalLink className="w-3 h-3" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => exportOrderBundle(order)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-white border border-[#DCCAB9] px-3 py-1.5 text-[11px] font-bold text-[#5B1924]"
                                >
                                  <Download className="w-3 h-3" /> Brief .txt
                                </button>
                              </div>
                            </div>

                            {/* SUB-TAB 1: CUSTOMER CONTACT, SHIPPING LABEL & SPEC */}
                            {orderDetailTab === "shipping" && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                                {/* Doorstep Shipping Label Card */}
                                <div className="rounded-2xl bg-white border border-[#E6D7C9] p-4 space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1">
                                      <Truck className="w-3.5 h-3.5" /> Courier
                                      Shipping Label
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard
                                          .writeText(formatCourierLabel(order))
                                          .catch(() => {});
                                        showToast(
                                          `Copied shipping label for ${order.id}!`
                                        );
                                      }}
                                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-2.5 py-1 text-[10px] font-bold text-[#5B1924]"
                                    >
                                      <Copy className="w-3 h-3" /> Copy Label
                                    </button>
                                  </div>

                                  <div className="rounded-xl bg-[#FAF6F1] p-3 space-y-1 text-[#2A1F22]">
                                    <p className="font-bold text-sm">
                                      {order.customerName}
                                    </p>
                                    <p>
                                      {[
                                        order.addressLine1,
                                        order.addressLine2,
                                        order.city,
                                        order.state,
                                        order.pinCode
                                          ? `- ${order.pinCode}`
                                          : "",
                                      ]
                                        .filter(Boolean)
                                        .join(", ") ||
                                        "No street address entered yet"}
                                    </p>
                                    <div className="pt-1 flex flex-wrap gap-3 text-[11px] text-[#5B1924] font-semibold">
                                      <a
                                        href={`tel:${order.phone}`}
                                        className="inline-flex items-center gap-1 underline"
                                      >
                                        <Phone className="w-3 h-3" />{" "}
                                        {order.phone}
                                      </a>
                                      {order.email && (
                                        <a
                                          href={`mailto:${order.email}`}
                                          className="inline-flex items-center gap-1 underline"
                                        >
                                          <Mail className="w-3 h-3" />{" "}
                                          {order.email}
                                        </a>
                                      )}
                                    </div>
                                    <p className="text-[10px] text-[#7A666A] pt-0.5">
                                      Client 4-Digit Proof PIN:{" "}
                                      <code className="font-mono font-bold text-[#1F191B]">
                                        {order.phone
                                          .replace(/\D/g, "")
                                          .slice(-4)}
                                      </code>
                                    </p>
                                  </div>
                                </div>

                                {/* Magazine Customization & Payment Card */}
                                <div className="rounded-2xl bg-white border border-[#E6D7C9] p-4 space-y-2.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938]">
                                    Magazine Spec &amp; Payment
                                  </span>
                                  <div className="space-y-1 text-[#3B2D30]">
                                    <p>
                                      <strong>Edition:</strong>{" "}
                                      {order.designTitle} • {order.packageName}{" "}
                                      ({order.totalPages} Pages)
                                    </p>
                                    <p>
                                      <strong>Cover Title:</strong> “
                                      {order.customCoverTitle}”
                                    </p>
                                    <p>
                                      <strong>Occasion:</strong>{" "}
                                      {order.occasion}
                                      {order.occasionDate
                                        ? ` (${order.occasionDate})`
                                        : ""}
                                    </p>
                                    {order.storyNotes && (
                                      <p className="rounded-lg bg-[#FAF6F1] p-2 text-[11px] mt-1">
                                        <strong>Notes:</strong>{" "}
                                        {order.storyNotes}
                                      </p>
                                    )}
                                  </div>

                                  <div className="pt-2 border-t border-[#EFE3D7] flex flex-wrap items-center justify-between gap-2">
                                    <label className="inline-flex items-center gap-1.5 font-bold text-emerald-800 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(order.paymentVerified)}
                                        onChange={(e) => {
                                          const copy = [...store.orders];
                                          copy[orderIdx] = {
                                            ...order,
                                            paymentVerified: e.target.checked,
                                          };
                                          persistStore(
                                            { ...store, orders: copy },
                                            "Payment status updated!"
                                          );
                                        }}
                                        className="accent-emerald-700"
                                      />
                                      Payment Verified
                                    </label>

                                    {order.paymentScreenshotUrl && (
                                      <a
                                        href={order.paymentScreenshotUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[11px] font-bold text-[#5B1924] underline"
                                      >
                                        UPI Screenshot ↗
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* SUB-TAB 2: UPLOADED PHOTOS & FRIEND WISHES */}
                            {orderDetailTab === "media" && (
                              <div className="space-y-3.5 text-xs">
                                <div className="rounded-2xl bg-white border border-[#E6D7C9] p-4 space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-[#1F191B]">
                                      Customer Photos (
                                      {order.uploadedPhotos?.length || 0})
                                    </span>
                                    {order.driveLink && (
                                      <a
                                        href={order.driveLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-bold text-[#5B1924] underline"
                                      >
                                        <FolderOpen className="w-3.5 h-3.5" />{" "}
                                        Open Google Drive
                                      </a>
                                    )}
                                  </div>

                                  {order.uploadedPhotos &&
                                  order.uploadedPhotos.length > 0 ? (
                                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                                      {order.uploadedPhotos.map((ph) => (
                                        <a
                                          key={ph.id}
                                          href={ph.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="aspect-square rounded-xl overflow-hidden border border-[#E5D6C7] bg-[#FAF6F0]"
                                          title={ph.caption || ph.name}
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
                                  ) : (
                                    <p className="text-[#6E5C60]">
                                      No direct photos uploaded yet.
                                    </p>
                                  )}
                                </div>

                                <div className="rounded-2xl bg-white border border-[#E6D7C9] p-4 space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-[#1F191B] flex items-center gap-1.5">
                                      <Gift className="w-3.5 h-3.5 text-[#7D2938]" />
                                      Friend &amp; Family Wishes (
                                      {order.friendWishes?.length || 0})
                                    </span>
                                    {(order.friendWishes?.length || 0) > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const txt = (order.friendWishes || [])
                                            .map(
                                              (w) =>
                                                `${w.senderName} (${w.relation}):\n"${w.message}"`
                                            )
                                            .join("\n\n");
                                          navigator.clipboard
                                            .writeText(txt)
                                            .catch(() => {});
                                          showToast("Copied all wishes!");
                                        }}
                                        className="inline-flex items-center gap-1 font-bold text-[#5B1924] hover:underline"
                                      >
                                        <Copy className="w-3 h-3" /> Copy All
                                      </button>
                                    )}
                                  </div>

                                  {order.friendWishes &&
                                  order.friendWishes.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {order.friendWishes.map((w) => (
                                        <div
                                          key={w.id}
                                          className="rounded-xl bg-[#FAF6F0] p-2.5 space-y-1"
                                        >
                                          <div className="flex justify-between font-bold">
                                            <span>
                                              {w.senderName} ({w.relation})
                                            </span>
                                            {w.photoUrl && (
                                              <a
                                                href={w.photoUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-[#5B1924] underline"
                                              >
                                                Photo ↗
                                              </a>
                                            )}
                                          </div>
                                          <p className="italic text-[#4E3E42]">
                                            “{w.message}”
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[#6E5C60]">
                                      Share{" "}
                                      <Link
                                        href={`/wish/${order.id}`}
                                        target="_blank"
                                        className="text-[#5B1924] font-semibold underline"
                                      >
                                        /wish/{order.id}
                                      </Link>{" "}
                                      with the client to collect group wishes.
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* SUB-TAB 3: 3D DRAFT PROOF & COURIER TRACKING */}
                            {orderDetailTab === "proof" && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                                <div className="rounded-2xl bg-white border border-[#E6D7C9] p-4 space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <div>
                                      <p className="font-bold text-[#1F191B]">
                                        3D Draft Proof (
                                        {order.proofPages?.length || 0} Pages)
                                      </p>
                                      <p className="text-[11px] text-[#6E5C60]">
                                        Upload exported JPG/PNG spreads in order
                                      </p>
                                    </div>
                                    <label className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-white px-3.5 py-1.5 text-[11px] font-bold cursor-pointer shrink-0">
                                      {uploadingProofOrderId === order.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <ImagePlus className="w-3.5 h-3.5" />
                                      )}
                                      <span>Upload Pages</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        onChange={(e) =>
                                          handleUploadProofPages(
                                            order.id,
                                            e.target.files
                                          )
                                        }
                                      />
                                    </label>
                                  </div>

                                  {(order.proofPages?.length || 0) > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const copy = [...store.orders];
                                        copy[orderIdx] = {
                                          ...order,
                                          proofPages: [],
                                          proofStatus: "not_uploaded",
                                        };
                                        persistStore(
                                          { ...store, orders: copy },
                                          "Cleared proof pages."
                                        );
                                      }}
                                      className="text-[11px] text-red-600 font-semibold hover:underline"
                                    >
                                      Clear uploaded proof pages
                                    </button>
                                  )}

                                  {order.proofFeedback &&
                                    order.proofFeedback.length > 0 && (
                                      <div className="space-y-1.5 pt-2 border-t border-[#EFE3D7]">
                                        <p className="text-[10px] font-bold uppercase text-[#7D2938]">
                                          Client Revision Notes
                                        </p>
                                        {order.proofFeedback.map((fb) => (
                                          <div
                                            key={fb.id}
                                            className="rounded-lg bg-[#FAF6F1] p-2"
                                          >
                                            <strong>
                                              {fb.author === "client"
                                                ? "Client"
                                                : "Studio"}
                                              {fb.pageNumber
                                                ? ` (P${fb.pageNumber})`
                                                : ""}
                                              :
                                            </strong>{" "}
                                            {fb.comment}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                </div>

                                <div className="rounded-2xl bg-white border border-[#E6D7C9] p-4 space-y-2.5">
                                  <p className="font-bold text-[#1F191B]">
                                    Courier &amp; AWB Tracking
                                  </p>
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      type="text"
                                      value={order.courierName || ""}
                                      onChange={(e) => {
                                        const copy = [...store.orders];
                                        copy[orderIdx] = {
                                          ...order,
                                          courierName: e.target.value,
                                        };
                                        updateDraftStore({
                                          ...store,
                                          orders: copy,
                                        });
                                      }}
                                      placeholder="Courier (Delhivery)"
                                      className="rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs"
                                    />
                                    <input
                                      type="text"
                                      value={order.trackingNumber || ""}
                                      onChange={(e) => {
                                        const copy = [...store.orders];
                                        copy[orderIdx] = {
                                          ...order,
                                          trackingNumber: e.target.value,
                                        };
                                        updateDraftStore({
                                          ...store,
                                          orders: copy,
                                        });
                                      }}
                                      placeholder="AWB Tracking #"
                                      className="rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs"
                                    />
                                  </div>
                                  <input
                                    type="url"
                                    value={order.trackingUrl || ""}
                                    onChange={(e) => {
                                      const copy = [...store.orders];
                                      copy[orderIdx] = {
                                        ...order,
                                        trackingUrl: e.target.value,
                                      };
                                      updateDraftStore({
                                        ...store,
                                        orders: copy,
                                      });
                                    }}
                                    placeholder="Live Tracking Link (https://...)"
                                    className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      persistStore(
                                        store,
                                        `Saved courier tracking for ${order.id}!`
                                      )
                                    }
                                    className="rounded-full bg-[#5B1924] text-white px-4 py-2 text-xs font-bold"
                                  >
                                    Save Tracking Info
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              SECTION 2: PRODUCTS (MAGAZINE EDITIONS)
             ========================================================= */}
          {activeSection === "products" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold">
                    Magazine Editions ({store.designs.length})
                  </h2>
                  <p className="text-xs text-[#6E5C60]">
                    Manage products shown in the Shop app &amp; 3D Rack
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDesignModalTab("basics");
                    setEditingDesign(EMPTY_DESIGN());
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-4 py-2 text-xs font-bold shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {store.designs.map((d) => (
                  <div
                    key={d.id}
                    className={`rounded-2xl bg-white border p-3.5 flex gap-3.5 items-center transition ${
                      d.active
                        ? "border-[#E7D9CC]"
                        : "border-dashed border-[#D5C6B9] opacity-65"
                    }`}
                  >
                    <div
                      style={{ backgroundColor: d.coverBg }}
                      className="w-18 h-24 rounded-xl overflow-hidden shrink-0 shadow-sm border border-black/10"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={d.coverImage}
                        alt={d.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-md bg-[#FAF1F2] px-2 py-0.5 text-[10px] font-bold text-[#7D2938]">
                          {d.category}
                        </span>
                        {d.featured && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 text-amber-900 px-1.5 py-0.5 text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5 fill-amber-600 text-amber-600" />{" "}
                            Featured
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif-editorial text-xl font-semibold truncate">
                        {d.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#5B1924]">
                        ₹{d.startingPrice.toLocaleString("en-IN")} •{" "}
                        {d.recommendedPages}p • {d.spreads.length} spreads
                      </p>

                      <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setDesignModalTab("basics");
                            setEditingDesign(structuredClone(d));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FAF2F4] border border-[#E5C3CA] px-2.5 py-1 text-[11px] font-bold text-[#5B1924]"
                        >
                          <Pencil className="w-3 h-3" /> Edit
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
                              d.active ? "Product hidden" : "Product visible!"
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2D3C5] px-2.5 py-1 text-[11px] font-semibold text-[#5A494D]"
                        >
                          {d.active ? (
                            <>
                              <EyeOff className="w-3 h-3" /> Hide
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" /> Show
                            </>
                          )}
                        </button>

                        {!d.featured && (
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
                              persistStore(
                                next,
                                `${d.title} set as Featured Banner Book!`
                              );
                            }}
                            className="rounded-lg border border-[#E2D3C5] px-2.5 py-1 text-[11px] font-semibold text-[#5A494D]"
                          >
                            Feature
                          </button>
                        )}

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
                              persistStore(next, "Product deleted.");
                            }}
                            className="p-1 text-red-600 hover:bg-red-50 rounded-lg ml-auto"
                            title="Delete product"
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

          {/* =========================================================
              SECTION 3: PRICING TIERS & ADD-ONS (CLEAN CARDS + MODAL)
             ========================================================= */}
          {activeSection === "pricing" && (
            <div className="space-y-6">
              {/* Service Packages */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold">
                      Page Tiers &amp; Pricing
                    </h2>
                    <p className="text-xs text-[#6E5C60]">
                      Tap any tier card to edit its price, MRP, pages or
                      features
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPackage({
                        id: `pkg-${Date.now()}`,
                        name: "New Custom Tier",
                        tagline: "Tailored edition for special celebrations",
                        pages: 24,
                        price: 2299,
                        originalPrice: 2799,
                        deliveryDays: "6–8 working days",
                        features: [
                          "24 bespoke custom-designed pages",
                          "Interactive 3D proof approval before printing",
                          "Kraft-sealed TME gift packaging",
                        ],
                        popular: false,
                        active: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-white px-4 py-2 text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" /> Add Tier
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
                  {store.packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className={`rounded-2xl bg-white border p-4 flex flex-col justify-between gap-3 ${
                        pkg.popular
                          ? "border-[#5B1924] ring-1 ring-[#5B1924]/20"
                          : "border-[#E7D9CC]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-[#FAF1F2] px-2 py-0.5 text-[10px] font-bold text-[#5B1924]">
                            {pkg.pages}P ({pkg.sides || pkg.pages * 2} Sides)
                          </span>
                          {pkg.popular && (
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                              ★ Popular
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif-editorial text-xl font-semibold mt-2">
                          {pkg.name}
                        </h3>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="text-2xl font-bold text-[#5B1924]">
                            ₹{pkg.price.toLocaleString("en-IN")}
                          </span>
                          {pkg.originalPrice && (
                            <span className="text-xs line-through text-[#8B787C]">
                              ₹{pkg.originalPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6E5C60] mt-1 line-clamp-2">
                          {pkg.tagline}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#F1E6DC] flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#6E5C60]">
                          {pkg.active ? "Visible" : "Hidden"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPackage(structuredClone(pkg))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FAF2F4] border border-[#E5C3CA] px-3 py-1 text-xs font-bold text-[#5B1924]"
                        >
                          <Pencil className="w-3 h-3" /> Edit Tier
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extra Spread Rate & Finishing Add-ons */}
              <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE3D7]">
                  <div>
                    <h3 className="font-serif-editorial text-xl font-semibold">
                      Finishing Add-ons &amp; Extra Spread Rate
                    </h3>
                    <p className="text-xs text-[#6E5C60]">
                      Optional upgrades shown during checkout
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">
                      Extra 2-Page Spread:
                    </span>
                    <div className="flex items-center rounded-xl border border-[#DFCFC1] bg-[#FAF7F3] px-2.5 py-1">
                      <span className="text-xs font-bold text-[#5B1924] mr-1">
                        ₹
                      </span>
                      <input
                        type="number"
                        value={store.settings.extraSpreadPrice}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              extraSpreadPrice: Number(e.target.value),
                            },
                          })
                        }
                        className="w-16 bg-transparent text-xs font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {store.addons.map((addon) => (
                    <div
                      key={addon.id}
                      className="rounded-xl bg-[#FAF7F3] border border-[#EAE0D4] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs sm:text-sm font-bold text-[#1F191B] truncate">
                            {addon.name}
                          </p>
                          <span className="text-xs font-bold text-[#5B1924]">
                            {addon.price === 0 ? "FREE" : `+₹${addon.price}`}
                          </span>
                          {!addon.active && (
                            <span className="text-[10px] bg-neutral-200 px-1.5 py-0.5 rounded font-semibold">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6E5C60] truncate">
                          {addon.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingAddon(structuredClone(addon))
                          }
                          className="rounded-lg bg-white border border-[#DFCEC0] px-2.5 py-1 text-[11px] font-bold text-[#5B1924]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = {
                              ...store,
                              addons: store.addons.filter(
                                (a) => a.id !== addon.id
                              ),
                            };
                            persistStore(next, "Add-on removed.");
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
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
                    setEditingAddon({
                      id: `addon-${Date.now()}`,
                      name: "New Finishing Touch",
                      description: "Optional custom upgrade",
                      price: 199,
                      active: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCCAB9] bg-white px-4 py-1.5 text-xs font-bold text-[#1F191B]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Upgrade Option
                </button>
              </div>
            </div>
          )}

          {/* =========================================================
              SECTION 4: OFFERS (APP PROMO CARD & COUPON CODES)
             ========================================================= */}
          {activeSection === "offers" && (
            <div className="space-y-5">
              {/* App Promo Card */}
              <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif-editorial text-2xl font-semibold">
                      App Offer Banner
                    </h2>
                    <p className="text-xs text-[#6E5C60]">
                      Shown at the top of the Shop home screen with 1-tap Clip
                      Coupon
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-full bg-[#FAF1F2] px-3.5 py-1.5 text-xs font-bold text-[#5B1924] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={store.promoBanner.enabled}
                      onChange={(e) => {
                        const next = {
                          ...store,
                          promoBanner: {
                            ...store.promoBanner,
                            enabled: e.target.checked,
                          },
                        };
                        persistStore(
                          next,
                          e.target.checked
                            ? "Offer banner enabled!"
                            : "Offer banner hidden."
                        );
                      }}
                      className="accent-[#5B1924]"
                    />
                    Active
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-[#6E5C60] mb-1">
                      Badge
                    </label>
                    <input
                      type="text"
                      value={store.promoBanner.badge}
                      onChange={(e) =>
                        updateDraftStore({
                          ...store,
                          promoBanner: {
                            ...store.promoBanner,
                            badge: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-bold text-[#6E5C60] mb-1">
                      Offer Headline
                    </label>
                    <input
                      type="text"
                      value={store.promoBanner.message}
                      onChange={(e) =>
                        updateDraftStore({
                          ...store,
                          promoBanner: {
                            ...store.promoBanner,
                            message: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-[#6E5C60] mb-1">
                      Coupon Code
                    </label>
                    <input
                      type="text"
                      value={store.promoBanner.couponCode}
                      onChange={(e) =>
                        updateDraftStore({
                          ...store,
                          promoBanner: {
                            ...store.promoBanner,
                            couponCode: e.target.value.toUpperCase(),
                          },
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs font-mono uppercase font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Coupon Codes List */}
              <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif-editorial text-2xl font-semibold">
                      Coupon Codes ({store.coupons.length})
                    </h3>
                    <p className="text-xs text-[#6E5C60]">
                      Percentage or flat ₹ discounts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCoupon({
                        id: `cpn-${Date.now()}`,
                        code: "GIFT10",
                        type: "percentage",
                        value: 10,
                        minOrderAmount: 999,
                        label: "10% OFF Gifting Offer",
                        active: true,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[#5B1924] text-white px-4 py-2 text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Coupon
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {store.coupons.map((cpn) => (
                    <div
                      key={cpn.id}
                      className="rounded-xl bg-[#FAF7F3] border border-[#EAE0D4] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold bg-[#5B1924] text-white px-2 py-0.5 rounded">
                            {cpn.code}
                          </span>
                          <span className="text-xs font-bold text-emerald-800">
                            {cpn.type === "percentage"
                              ? `${cpn.value}% OFF`
                              : `₹${cpn.value} OFF`}
                          </span>
                          {!cpn.active && (
                            <span className="text-[10px] bg-neutral-200 px-1.5 py-0.5 rounded">
                              Paused
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#5F4E52] mt-1">
                          {cpn.label} • Min ₹{cpn.minOrderAmount}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCoupon(structuredClone(cpn))
                          }
                          className="rounded-lg bg-white border border-[#DFCEC0] px-2.5 py-1 text-[11px] font-bold text-[#5B1924]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = {
                              ...store,
                              coupons: store.coupons.filter(
                                (c) => c.id !== cpn.id
                              ),
                            };
                            persistStore(next, "Coupon deleted.");
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              SECTION 5: SETTINGS (SUB-TABS: GENERAL | UPI & ALERTS | REVIEWS)
             ========================================================= */}
          {activeSection === "settings" && (
            <div className="space-y-4">
              {/* Sub-Tab Switcher */}
              <div className="inline-flex flex-wrap rounded-xl bg-white border border-[#E7D9CC] p-1 gap-0.5">
                {(
                  [
                    { id: "general", label: "Store & Weekly Slots" },
                    { id: "payments", label: "UPI & Phone Alerts" },
                    {
                      id: "reviews",
                      label: `Reviews (${store.testimonials.length})`,
                    },
                    { id: "database", label: "Database & Audit" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSettingsTab(t.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                      settingsTab === t.id
                        ? "bg-[#5B1924] text-white"
                        : "text-[#5A494D]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {settingsTab === "general" && (
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-6 space-y-4 max-w-2xl">
                  <h2 className="font-serif-editorial text-2xl font-semibold">
                    Brand Profile &amp; Weekly Slot Capacity
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Brand Name
                      </label>
                      <input
                        type="text"
                        value={store.settings.brandName}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              brandName: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Instagram Handle
                      </label>
                      <input
                        type="text"
                        value={store.settings.instagramHandle}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              instagramHandle: e.target.value.replace("@", ""),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        WhatsApp Business Number (optional, e.g. 919876543210)
                      </label>
                      <input
                        type="text"
                        value={store.settings.whatsappNumber}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              whatsappNumber: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Support Email (shown on Policy &amp; Contact pages)
                      </label>
                      <input
                        type="email"
                        value={store.settings.supportEmail || ""}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              supportEmail: e.target.value,
                            },
                          })
                        }
                        placeholder="thememoryedit.in@gmail.com"
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Studio / Dispatch Location (shown on Contact Us page)
                    </label>
                    <input
                      type="text"
                      value={store.settings.businessAddress || ""}
                      onChange={(e) =>
                        updateDraftStore({
                          ...store,
                          settings: {
                            ...store.settings,
                            businessAddress: e.target.value,
                          },
                        })
                      }
                      placeholder="e.g. New Delhi, India (PAN-India Studio Dispatch)"
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-[#EFE3D7]">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Shipping (₹)
                      </label>
                      <input
                        type="number"
                        value={store.settings.shippingCharge ?? 79}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              shippingCharge: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm font-bold text-[#5B1924]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Free Bulk Qty
                      </label>
                      <input
                        type="number"
                        value={store.settings.freeShippingBulkQty ?? 3}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              freeShippingBulkQty: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Slots Open
                      </label>
                      <input
                        type="number"
                        value={store.settings.weeklySlotsRemaining}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              weeklySlotsRemaining: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm font-bold text-[#5B1924]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Weekly Total
                      </label>
                      <input
                        type="number"
                        value={store.settings.weeklySlotsTotal}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              weeklySlotsTotal: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Proof Days
                      </label>
                      <input
                        type="number"
                        value={store.settings.standardProofDays}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              standardProofDays: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      persistStore(store, "Store profile & weekly slots saved!")
                    }
                    className="rounded-full bg-[#5B1924] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
                  >
                    Save Store Settings
                  </button>
                </div>
              )}

              {settingsTab === "payments" && (
                <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-6 space-y-4 max-w-2xl">
                  <h2 className="font-serif-editorial text-2xl font-semibold">
                    UPI Checkout &amp; Instant Alerts
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        UPI ID (for QR &amp; GPay button)
                      </label>
                      <input
                        type="text"
                        value={store.settings.upiId}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              upiId: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g. thememoryedit@okicici"
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Slot Advance Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={store.settings.slotAdvanceAmount}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              slotAdvanceAmount: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-[#EFE3D7]">
                    <p className="text-xs font-bold text-[#7D2938] flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5" /> Telegram / Webhook Order
                      Alerts
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="password"
                        value={store.settings.telegramBotToken}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              telegramBotToken: e.target.value,
                            },
                          })
                        }
                        placeholder="Telegram Bot Token"
                        className="rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs font-mono"
                      />
                      <input
                        type="text"
                        value={store.settings.telegramChatId}
                        onChange={(e) =>
                          updateDraftStore({
                            ...store,
                            settings: {
                              ...store.settings,
                              telegramChatId: e.target.value,
                            },
                          })
                        }
                        placeholder="Telegram Chat ID"
                        className="rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <input
                      type="url"
                      value={store.settings.notificationWebhookUrl}
                      onChange={(e) =>
                        updateDraftStore({
                          ...store,
                          settings: {
                            ...store.settings,
                            notificationWebhookUrl: e.target.value,
                          },
                        })
                      }
                      placeholder="Or Discord / Slack / Zapier Webhook URL"
                      className="w-full rounded-xl border border-[#DFCFC1] px-3 py-2 text-xs font-mono"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        persistStore(store, "UPI & alert settings saved!")
                      }
                      className="rounded-full bg-[#5B1924] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
                    >
                      Save UPI &amp; Alerts
                    </button>

                    <button
                      type="button"
                      disabled={testingAlert}
                      onClick={async () => {
                        setTestingAlert(true);
                        try {
                          const res = await fetch("/api/admin/notify-test", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ settings: store.settings }),
                          });
                          const data = await res.json();
                          if (data.sentTelegram || data.sentWebhook) {
                            showToast("✓ Test alert sent!");
                          } else {
                            showToast("Add a Telegram token or Webhook first.");
                          }
                        } finally {
                          setTestingAlert(false);
                        }
                      }}
                      className="rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold"
                    >
                      {testingAlert ? "Sending..." : "Test Alert"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob(
                          [JSON.stringify(store, null, 2)],
                          { type: "application/json" }
                        );
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "the-memory-edit-backup.json";
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Backup JSON
                    </button>
                  </div>
                </div>
              )}

              {settingsTab === "reviews" && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif-editorial text-2xl font-semibold">
                      Customer Reviews ({store.testimonials.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingReview({
                          id: `rev-${Date.now()}`,
                          customerName: "",
                          city: "",
                          occasion: "Anniversary",
                          editionTitle: "The Anniversary Edition",
                          quote: "",
                          rating: 5,
                          privateOrder: false,
                          active: true,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#5B1924] text-white px-4 py-2 text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Review
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {store.testimonials.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl bg-white border border-[#E7D9CC] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-amber-600 font-bold">
                              ★★★★★
                            </span>
                            {!rev.active && (
                              <span className="text-[10px] bg-neutral-200 px-1.5 py-0.5 rounded">
                                Hidden
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#3E2F33] italic line-clamp-3">
                            “{rev.quote}”
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#F1E6DC] flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-[#1F191B]">
                              {rev.customerName}
                            </p>
                            <p className="text-[10px] text-[#7A666A]">
                              {rev.occasion} • {rev.city}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingReview(structuredClone(rev))
                              }
                              className="rounded-lg bg-[#FAF2F4] border border-[#E5C3CA] px-2.5 py-1 text-[11px] font-bold text-[#5B1924]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = {
                                  ...store,
                                  testimonials: store.testimonials.filter(
                                    (t) => t.id !== rev.id
                                  ),
                                };
                                persistStore(next, "Review deleted.");
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {settingsTab === "database" && (
                <div className="space-y-4 max-w-4xl">
                  <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="h-10 w-10 rounded-xl bg-[#FAF1F2] text-[#5B1924] flex items-center justify-center">
                          <Database className="w-5 h-5" />
                        </span>
                        <div>
                          <h2 className="font-serif-editorial text-2xl font-semibold leading-tight">
                            Neon PostgreSQL Relational Engine
                          </h2>
                          <p className="text-xs text-[#6B5A5E]">
                            {dbHealth
                              ? `${dbHealth.engine} • Schema ${dbHealth.schemaVersion} • Ping ${dbHealth.latencyMs} ms`
                              : "Checking live database telemetry..."}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={fetchDbHealth}
                        disabled={loadingHealth}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#DFCFC1] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-bold text-[#5B1924]"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            loadingHealth ? "animate-spin" : ""
                          }`}
                        />
                        Refresh Telemetry
                      </button>
                    </div>

                    {dbHealth?.tables && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {Object.entries(dbHealth.tables).map(([tbl, count]) => (
                          <div
                            key={tbl}
                            className="rounded-xl bg-[#FAF7F3] border border-[#E7D9CC] px-3 py-2.5"
                          >
                            <p className="text-[10.5px] font-mono text-[#6B5A5E] truncate">
                              {tbl}
                            </p>
                            <p className="text-lg font-bold text-[#1F191B] mt-0.5">
                              {count}{" "}
                              <span className="text-[10px] font-normal text-[#7A666A]">
                                {count === 1 ? "row" : "rows"}
                              </span>
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-white border border-[#E7D9CC] p-4 sm:p-6 space-y-3">
                    <h3 className="font-serif-editorial text-xl font-semibold">
                      Immutable Security &amp; Admin Audit Trail
                    </h3>
                    {!dbHealth?.recentAuditLogs?.length ? (
                      <p className="text-xs text-[#6B5A5E]">
                        No audit events recorded yet. Actions such as logins,
                        price updates, order placements, and proof approvals
                        appear here automatically.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#EFE3D7] text-[10px] uppercase tracking-wider text-[#7A666A]">
                              <th className="py-2 pr-3">Time</th>
                              <th className="py-2 pr-3">Actor</th>
                              <th className="py-2 pr-3">Action</th>
                              <th className="py-2 pr-3">Target</th>
                              <th className="py-2">IP</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F4EAE0]">
                            {dbHealth.recentAuditLogs.map((log) => (
                              <tr key={log.id}>
                                <td className="py-2 pr-3 whitespace-nowrap text-[#6B5A5E]">
                                  {new Date(log.createdAt).toLocaleString(
                                    "en-IN",
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )}
                                </td>
                                <td className="py-2 pr-3 font-semibold text-[#1F191B]">
                                  <span className="uppercase text-[9px] rounded bg-[#FAF1F2] text-[#5B1924] px-1.5 py-0.5 mr-1">
                                    {log.actorType}
                                  </span>
                                  {log.actorId}
                                </td>
                                <td className="py-2 pr-3 font-mono text-[11px] text-[#5B1924]">
                                  {log.action}
                                </td>
                                <td className="py-2 pr-3 text-[#4E3E42]">
                                  {log.entityType}
                                  {log.entityId ? ` (${log.entityId})` : ""}
                                </td>
                                <td className="py-2 font-mono text-[10.5px] text-[#7A666A]">
                                  {log.ipAddress || "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* =========================================================
          MOBILE BOTTOM APP NAVIGATION DOCK (< 1024px)
         ========================================================= */}
      <nav
        aria-label="Admin navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/98 backdrop-blur-xl border-t border-[#E5D4C6] shadow-[0_-6px_24px_rgba(31,25,27,0.08)] px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 px-1 transition ${
                  active
                    ? "bg-[#5B1924] text-[#FAF3EC]"
                    : "text-[#5D4C50] active:bg-[#F5ECE2]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-bold leading-none mt-0.5">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* =========================================================
          FOCUSED MODAL 1: PRODUCT / MAGAZINE DESIGN EDITOR
         ========================================================= */}
      {editingDesign && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-[#FAF6F0] border border-[#E5D5C7] p-5 sm:p-6 shadow-2xl my-auto max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5D5C7] pb-3">
              <h3 className="font-serif-editorial text-2xl font-semibold">
                {editingDesign.title || "Edit Product"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingDesign(null)}
                className="h-8 w-8 rounded-full bg-white border border-[#DFCEC0] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean 3-Tab Product Modal Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-white border border-[#E6D7C8] p-1">
              {(
                [
                  { id: "basics", label: "1. Basics & Cover" },
                  { id: "style", label: "2. 3D Colors & SEO" },
                  {
                    id: "spreads",
                    label: `3. Spreads (${editingDesign.spreads.length})`,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDesignModalTab(t.id)}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    designModalTab === t.id
                      ? "bg-[#5B1924] text-white"
                      : "text-[#5A494D]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {designModalTab === "basics" && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                <div className="sm:col-span-4 flex flex-col items-center">
                  <div className="w-32 h-44 rounded-xl shadow-md border border-black/10 overflow-hidden bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={editingDesign.coverImage}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DCCAB9] px-3.5 py-1.5 text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#5B1924]" />
                    {uploadingCover ? "Uploading..." : "Change Cover"}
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

                <div className="sm:col-span-8 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">
                        Title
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
                      <label className="block text-[11px] font-bold mb-1">
                        Category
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
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">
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
                        className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">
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
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold mb-1">
                      Tagline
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
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold mb-1">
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
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {designModalTab === "style" && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">
                      Cover Bg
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
                      className="h-10 w-full rounded-xl border border-[#DFCFC1] bg-white p-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">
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
                      className="h-10 w-full rounded-xl border border-[#DFCFC1] bg-white p-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">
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
                      className="h-10 w-full rounded-xl border border-[#DFCFC1] bg-white p-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">
                      SEO URL Slug
                    </label>
                    <input
                      type="text"
                      value={editingDesign.seoSlug || ""}
                      onChange={(e) =>
                        setEditingDesign({
                          ...editingDesign,
                          seoSlug: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, "-"),
                        })
                      }
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">
                      Badge Label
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
                      className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#5B1924] cursor-pointer">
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
                  Edge-to-Edge Full-Bleed Cover Photo
                </label>
              </div>
            )}

            {designModalTab === "spreads" && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold">
                    Interior 3D Flipbook Spreads
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSpread: MagazineSpread = {
                        id: `sp-${Date.now()}`,
                        pageLabel: `SPREAD 0${
                          editingDesign.spreads.length + 1
                        }`,
                        heading: "New Story Spread",
                        handwrittenNote: "handwritten note ♡",
                        storyExcerpt: "Describe what goes on this spread...",
                        layoutStyle: "editorial",
                      };
                      setEditingDesign({
                        ...editingDesign,
                        spreads: [...editingDesign.spreads, nextSpread],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#DCCAB9] px-3 py-1 text-xs font-bold"
                  >
                    <Plus className="w-3 h-3" /> Add Spread
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
                  {editingDesign.spreads.map((sp, idx) => (
                    <div
                      key={sp.id}
                      className="rounded-xl bg-white border border-[#E7D8CA] p-3 space-y-2"
                    >
                      <div className="flex justify-between text-[11px] font-bold text-[#7D2938]">
                        <span>Spread #{idx + 1}</span>
                        {editingDesign.spreads.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingDesign({
                                ...editingDesign,
                                spreads: editingDesign.spreads.filter(
                                  (s) => s.id !== sp.id
                                ),
                              })
                            }
                            className="text-red-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                          placeholder="Heading"
                          className="rounded-lg border border-[#DFCFC1] px-2.5 py-1.5 text-xs"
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
                          placeholder="Handwritten Note"
                          className="rounded-lg border border-[#DFCFC1] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={sp.storyExcerpt}
                        onChange={(e) => {
                          const copy = [...editingDesign.spreads];
                          copy[idx] = { ...sp, storyExcerpt: e.target.value };
                          setEditingDesign({ ...editingDesign, spreads: copy });
                        }}
                        className="w-full rounded-lg border border-[#DFCFC1] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E5D5C7]">
              <button
                type="button"
                onClick={() => setEditingDesign(null)}
                className="rounded-full border border-[#DCCAB9] bg-white px-5 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const exists = store.designs.some(
                    (d) => d.id === editingDesign.id
                  );
                  const nextDesigns = exists
                    ? store.designs.map((d) =>
                        d.id === editingDesign.id ? editingDesign : d
                      )
                    : [editingDesign, ...store.designs];
                  await persistStore(
                    { ...store, designs: nextDesigns },
                    exists ? "Product updated!" : "New product added!"
                  );
                  setEditingDesign(null);
                }}
                className="rounded-full bg-[#5B1924] text-white px-6 py-2 text-xs font-bold uppercase tracking-wider"
              >
                Save Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FOCUSED MODAL 2: PACKAGE TIER EDITOR
         ========================================================= */}
      {editingPackage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF6F0] border border-[#E5D5C7] p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl font-semibold">
                Edit Package Tier
              </h3>
              <button
                type="button"
                onClick={() => setEditingPackage(null)}
                className="h-8 w-8 rounded-full bg-white border border-[#DFCEC0] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={editingPackage.name}
              onChange={(e) =>
                setEditingPackage({ ...editingPackage, name: e.target.value })
              }
              placeholder="Tier Name"
              className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm font-bold"
            />
            <input
              type="text"
              value={editingPackage.tagline}
              onChange={(e) =>
                setEditingPackage({
                  ...editingPackage,
                  tagline: e.target.value,
                })
              }
              placeholder="Short Tagline"
              className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
            />

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase mb-1">
                  Price (₹)
                </label>
                <input
                  type="number"
                  value={editingPackage.price}
                  onChange={(e) =>
                    setEditingPackage({
                      ...editingPackage,
                      price: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-2.5 py-2 text-sm font-bold text-[#5B1924]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase mb-1">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  value={editingPackage.originalPrice || ""}
                  onChange={(e) =>
                    setEditingPackage({
                      ...editingPackage,
                      originalPrice: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase mb-1">
                  Pages
                </label>
                <input
                  type="number"
                  value={editingPackage.pages}
                  onChange={(e) =>
                    setEditingPackage({
                      ...editingPackage,
                      pages: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">
                Features (one per line)
              </label>
              <textarea
                rows={4}
                value={editingPackage.features.join("\n")}
                onChange={(e) =>
                  setEditingPackage({
                    ...editingPackage,
                    features: e.target.value
                      .split("\n")
                      .filter((l) => l.trim() !== ""),
                  })
                }
                className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="flex items-center justify-between text-xs font-semibold">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editingPackage.active}
                  onChange={(e) =>
                    setEditingPackage({
                      ...editingPackage,
                      active: e.target.checked,
                    })
                  }
                  className="accent-[#5B1924]"
                />
                Visible
              </label>
              <label className="inline-flex items-center gap-1.5 text-[#7D2938]">
                <input
                  type="checkbox"
                  checked={editingPackage.popular}
                  onChange={(e) =>
                    setEditingPackage({
                      ...editingPackage,
                      popular: e.target.checked,
                    })
                  }
                  className="accent-[#5B1924]"
                />
                Mark as Popular ★
              </label>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#E5D5C7]">
              {store.packages.length > 1 ? (
                <button
                  type="button"
                  onClick={async () => {
                    const next = store.packages.filter(
                      (p) => p.id !== editingPackage.id
                    );
                    await persistStore(
                      { ...store, packages: next },
                      "Tier removed."
                    );
                    setEditingPackage(null);
                  }}
                  className="text-xs font-bold text-red-600"
                >
                  Delete Tier
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPackage(null)}
                  className="rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const exists = store.packages.some(
                      (p) => p.id === editingPackage.id
                    );
                    const nextPkgs = exists
                      ? store.packages.map((p) =>
                          p.id === editingPackage.id ? editingPackage : p
                        )
                      : [...store.packages, editingPackage];
                    await persistStore(
                      { ...store, packages: nextPkgs },
                      "Package tier saved!"
                    );
                    setEditingPackage(null);
                  }}
                  className="rounded-full bg-[#5B1924] text-white px-5 py-2 text-xs font-bold"
                >
                  Save Tier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FOCUSED MODAL 3: ADD-ON EDITOR
         ========================================================= */}
      {editingAddon && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#FAF6F0] border border-[#E5D5C7] p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl font-semibold">
                Edit Add-on
              </h3>
              <button
                type="button"
                onClick={() => setEditingAddon(null)}
                className="h-8 w-8 rounded-full bg-white border border-[#DFCEC0] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={editingAddon.name}
              onChange={(e) =>
                setEditingAddon({ ...editingAddon, name: e.target.value })
              }
              placeholder="Add-on Name"
              className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm font-bold"
            />
            <input
              type="text"
              value={editingAddon.description}
              onChange={(e) =>
                setEditingAddon({
                  ...editingAddon,
                  description: e.target.value,
                })
              }
              placeholder="Description"
              className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
            />
            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">
                Price in ₹ (0 for FREE)
              </label>
              <input
                type="number"
                value={editingAddon.price}
                onChange={(e) =>
                  setEditingAddon({
                    ...editingAddon,
                    price: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm font-bold"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={editingAddon.active}
                onChange={(e) =>
                  setEditingAddon({ ...editingAddon, active: e.target.checked })
                }
                className="accent-[#5B1924]"
              />
              Visible at Checkout
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5D5C7]">
              <button
                type="button"
                onClick={() => setEditingAddon(null)}
                className="rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const exists = store.addons.some(
                    (a) => a.id === editingAddon.id
                  );
                  const next = exists
                    ? store.addons.map((a) =>
                        a.id === editingAddon.id ? editingAddon : a
                      )
                    : [...store.addons, editingAddon];
                  await persistStore({ ...store, addons: next }, "Add-on saved!");
                  setEditingAddon(null);
                }}
                className="rounded-full bg-[#5B1924] text-white px-5 py-2 text-xs font-bold"
              >
                Save Add-on
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FOCUSED MODAL 4: COUPON EDITOR
         ========================================================= */}
      {editingCoupon && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#FAF6F0] border border-[#E5D5C7] p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl font-semibold">
                Coupon Code
              </h3>
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="h-8 w-8 rounded-full bg-white border border-[#DFCEC0] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">
                Code
              </label>
              <input
                type="text"
                value={editingCoupon.code}
                onChange={(e) =>
                  setEditingCoupon({
                    ...editingCoupon,
                    code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                  })
                }
                className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm font-mono font-bold uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase mb-1">
                  Type
                </label>
                <select
                  value={editingCoupon.type}
                  onChange={(e) =>
                    setEditingCoupon({
                      ...editingCoupon,
                      type: e.target.value as "percentage" | "flat",
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase mb-1">
                  Discount Value
                </label>
                <input
                  type="number"
                  value={editingCoupon.value}
                  onChange={(e) =>
                    setEditingCoupon({
                      ...editingCoupon,
                      value: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">
                Minimum Order (₹)
              </label>
              <input
                type="number"
                value={editingCoupon.minOrderAmount}
                onChange={(e) =>
                  setEditingCoupon({
                    ...editingCoupon,
                    minOrderAmount: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">
                Display Label
              </label>
              <input
                type="text"
                value={editingCoupon.label}
                onChange={(e) =>
                  setEditingCoupon({ ...editingCoupon, label: e.target.value })
                }
                className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={editingCoupon.active}
                onChange={(e) =>
                  setEditingCoupon({
                    ...editingCoupon,
                    active: e.target.checked,
                  })
                }
                className="accent-[#5B1924]"
              />
              Coupon Active
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5D5C7]">
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const exists = store.coupons.some(
                    (c) => c.id === editingCoupon.id
                  );
                  const next = exists
                    ? store.coupons.map((c) =>
                        c.id === editingCoupon.id ? editingCoupon : c
                      )
                    : [...store.coupons, editingCoupon];
                  await persistStore(
                    { ...store, coupons: next },
                    "Coupon saved!"
                  );
                  setEditingCoupon(null);
                }}
                className="rounded-full bg-[#5B1924] text-white px-5 py-2 text-xs font-bold"
              >
                Save Coupon
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          FOCUSED MODAL 5: REVIEW EDITOR
         ========================================================= */}
      {editingReview && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF6F0] border border-[#E5D5C7] p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl font-semibold">
                Customer Review
              </h3>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="h-8 w-8 rounded-full bg-white border border-[#DFCEC0] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={editingReview.customerName}
                onChange={(e) =>
                  setEditingReview({
                    ...editingReview,
                    customerName: e.target.value,
                  })
                }
                placeholder="Customer Name"
                className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                value={editingReview.city}
                onChange={(e) =>
                  setEditingReview({ ...editingReview, city: e.target.value })
                }
                placeholder="City (e.g. Mumbai)"
                className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={editingReview.occasion}
                onChange={(e) =>
                  setEditingReview({
                    ...editingReview,
                    occasion: e.target.value,
                  })
                }
                placeholder="Occasion"
                className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={editingReview.editionTitle}
                onChange={(e) =>
                  setEditingReview({
                    ...editingReview,
                    editionTitle: e.target.value,
                  })
                }
                placeholder="Edition Title"
                className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
              />
            </div>

            <textarea
              rows={3}
              value={editingReview.quote}
              onChange={(e) =>
                setEditingReview({ ...editingReview, quote: e.target.value })
              }
              placeholder="Customer's review quote..."
              className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3 py-2 text-xs"
            />

            <div className="flex items-center justify-between text-xs font-semibold">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editingReview.active}
                  onChange={(e) =>
                    setEditingReview({
                      ...editingReview,
                      active: e.target.checked,
                    })
                  }
                  className="accent-[#5B1924]"
                />
                Visible on Storefront
              </label>
              <label className="inline-flex items-center gap-1.5 text-[#7D2938]">
                <input
                  type="checkbox"
                  checked={Boolean(editingReview.privateOrder)}
                  onChange={(e) =>
                    setEditingReview({
                      ...editingReview,
                      privateOrder: e.target.checked,
                    })
                  }
                  className="accent-[#5B1924]"
                />
                Private Vault Client
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5D5C7]">
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="rounded-full border border-[#DCCAB9] bg-white px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const exists = store.testimonials.some(
                    (t) => t.id === editingReview.id
                  );
                  const next = exists
                    ? store.testimonials.map((t) =>
                        t.id === editingReview.id ? editingReview : t
                      )
                    : [editingReview, ...store.testimonials];
                  await persistStore(
                    { ...store, testimonials: next },
                    "Review saved!"
                  );
                  setEditingReview(null);
                }}
                className="rounded-full bg-[#5B1924] text-white px-5 py-2 text-xs font-bold"
              >
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
