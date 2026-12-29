"use client";

import React, {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Check,
  ChevronDown,
  Flame,
  Heart,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
  User,
  Wand2,
  X,
} from "lucide-react";
import {
  BrandSettings,
  CustomerProfile,
  DiscountCoupon,
  MagazineDesign,
  OrderInquiry,
  PromoBanner,
  ServiceAddon,
  ServicePackage,
  Testimonial,
} from "@/types/store";
import {
  computeDeliveryEstimate,
  QUICK_METRO_PINS,
} from "@/lib/deliveryEstimate";
import TmeSeal from "./TmeSeal";
import RealInstagramShowcase from "./RealInstagramShowcase";
import ReviewsSection from "./ReviewsSection";
import type { SavedAppOrder } from "./OrdersAppTab";
import type { ProfileSyncedOrder } from "./PersonalProfileTab";

function TabSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-8 pt-4 pb-12 space-y-4 animate-pulse">
      <div className="h-32 rounded-3xl bg-white/80 border border-[#E7D7C9]" />
      <div className="h-64 rounded-3xl bg-white/75 border border-[#E7D7C9]" />
    </div>
  );
}

const ThreeStudioBackdrop = dynamic(() => import("./ThreeStudioBackdrop"), {
  ssr: false,
});
const Designs3DGallery = dynamic(() => import("./Designs3DGallery"), {
  loading: () => <TabSkeleton />,
});
const KraftEnvelope3D = dynamic(() => import("./KraftEnvelope3D"));
const Configurator3D = dynamic(() => import("./Configurator3D"), {
  loading: () => <TabSkeleton />,
});
const AppProductDetailSheet = dynamic(() => import("./AppProductDetailSheet"), {
  loading: () => <TabSkeleton />,
});
const OrdersAppTab = dynamic(() => import("./OrdersAppTab"), {
  loading: () => <TabSkeleton />,
});
const PersonalProfileTab = dynamic(() => import("./PersonalProfileTab"), {
  loading: () => <TabSkeleton />,
});

type AppTab = "shop" | "shelf3d" | "studio" | "orders" | "profile";

const PIN_STORAGE_KEY = "tme_delivery_pin";
const ORDERS_STORAGE_KEY = "tme_my_orders";
const WISHLIST_STORAGE_KEY = "tme_wishlist";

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

  // App Navigation & Filter State (NO search bar per user instruction)
  const [activeTab, setActiveTab] = useState<AppTab>("shop");
  const [visitedTabs, setVisitedTabs] = useState<Record<AppTab, boolean>>({
    shop: true,
    shelf3d: false,
    studio: false,
    orders: false,
    profile: false,
  });
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  // Delivery App PIN State + Modal
  const [deliveryPin, setDeliveryPin] = useState<string>("");
  const [pinInputDraft, setPinInputDraft] = useState<string>("");
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false);

  // Clipped Coupon & Selected Customizer Items
  const [clippedCoupon, setClippedCoupon] = useState<string | undefined>(
    undefined
  );
  const [selectedDesignId, setSelectedDesignId] = useState<string | undefined>(
    initialDesigns[0]?.id
  );
  const [selectedPackageId, setSelectedPackageId] = useState<
    string | undefined
  >(initialPackages.find((p) => p.popular)?.id || initialPackages[0]?.id);

  // Saved Device Orders & Personal Customer Profile + Wishlist
  const [recentOrders, setRecentOrders] = useState<SavedAppOrder[]>([]);
  const [customerProfile, setCustomerProfile] =
    useState<CustomerProfile | null>(null);
  const [profileOrders, setProfileOrders] = useState<ProfileSyncedOrder[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  // Hydrate saved PIN, wishlist, local orders, active Customer Profile session + PWA SW
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    let localWishes: string[] = [];
    try {
      const savedPin = localStorage.getItem(PIN_STORAGE_KEY);
      if (savedPin) {
        setDeliveryPin(savedPin);
        setPinInputDraft(savedPin);
      }
      const rawOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (rawOrders) {
        const parsed = JSON.parse(rawOrders);
        if (Array.isArray(parsed)) setRecentOrders(parsed);
      }
      const rawWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (rawWish) {
        const parsedW = JSON.parse(rawWish);
        if (Array.isArray(parsedW)) {
          localWishes = parsedW;
          setWishlistIds(parsedW);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    // Check active Neon Postgres customer profile session cookie
    (async () => {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data.authenticated && data.profile) {
          setCustomerProfile(data.profile);
          if (Array.isArray(data.orders)) setProfileOrders(data.orders);
          if (data.profile.pinCode) {
            setDeliveryPin(data.profile.pinCode);
            setPinInputDraft(data.profile.pinCode);
          }
          const mergedWish = Array.from(
            new Set([...(data.profile.wishlist || []), ...localWishes])
          );
          setWishlistIds(mergedWish);
          try {
            localStorage.setItem(
              WISHLIST_STORAGE_KEY,
              JSON.stringify(mergedWish)
            );
          } catch {
            // Ignore
          }
        }
      } catch {
        // Ignore offline errors
      }
    })();
  }, []);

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

  // Pre-warm all lazy tab JS chunks + staggered idle pre-mount so even the FIRST tab tap is <2ms
  useEffect(() => {
    const preloadChunks = () => {
      import("./Designs3DGallery").catch(() => {});
      import("./KraftEnvelope3D").catch(() => {});
      import("./Configurator3D").catch(() => {});
      import("./OrdersAppTab").catch(() => {});
      import("./PersonalProfileTab").catch(() => {});
      import("./AppProductDetailSheet").catch(() => {});
    };

    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(preloadChunks, 250));

    // Staggered non-blocking background mount during idle frames so first tap has 0ms mount lag
    const backgroundTabs: AppTab[] = ["profile", "orders", "shelf3d", "studio"];
    backgroundTabs.forEach((tab, idx) => {
      timers.push(
        setTimeout(() => {
          startTransition(() => {
            setVisitedTabs((prev) =>
              prev[tab] ? prev : { ...prev, [tab]: true }
            );
          });
        }, 900 + idx * 450)
      );
    });

    return () => {
      timers.forEach(clearTimeout);
    };
  }, []);

  // Support deep hashes (#studio, #editions, #orders, #profile)
  useEffect(() => {
    const activateHashTab = (tab: AppTab) => {
      setActiveProductId(null);
      setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
      setActiveTab(tab);
    };
    const applyHash = () => {
      const h = window.location.hash.toLowerCase();
      if (h === "#studio") {
        activateHashTab("studio");
      } else if (h === "#editions") {
        activateHashTab("shelf3d");
      } else if (h === "#orders" || h === "#how-it-works") {
        activateHashTab("orders");
      } else if (h === "#profile") {
        activateHashTab("profile");
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  const deliveryInfo = useMemo(
    () => computeDeliveryEstimate(deliveryPin, settings.standardProofDays),
    [deliveryPin, settings.standardProofDays]
  );

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of designs) {
      if (!map.has(d.category)) {
        map.set(d.category, d.coverImage);
      }
    }
    return Array.from(map.entries()).map(([name, image]) => ({ name, image }));
  }, [designs]);

  const filteredDesigns = useMemo(() => {
    if (selectedCategory === "All") return designs;
    return designs.filter((d) => d.category === selectedCategory);
  }, [designs, selectedCategory]);

  const activeProduct = useMemo(
    () =>
      activeProductId
        ? designs.find((d) => d.id === activeProductId) || null
        : null,
    [designs, activeProductId]
  );

  const heroDesign = designs.find((d) => d.featured) || designs[0];
  const defaultPopularPkg =
    packages.find((p) => p.popular) || packages[0] || undefined;

  const remainingSlots = Math.min(
    Math.max(1, settings.weeklySlotsTotal || 8),
    Math.max(1, settings.weeklySlotsRemaining ?? 3)
  );
  const totalSlots = Math.max(1, settings.weeklySlotsTotal || 8);

  const switchTab = useCallback((tab: AppTab) => {
    setActiveProductId(null);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, []);

  const openProductDetail = useCallback((designId: string) => {
    setActiveProductId(designId);
    setActiveTab("shop");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, []);

  const saveDeliveryPin = useCallback((nextPin: string) => {
    const clean = nextPin.replace(/\D/g, "").slice(0, 6);
    setDeliveryPin(clean);
    setPinInputDraft(clean);
    try {
      if (clean) localStorage.setItem(PIN_STORAGE_KEY, clean);
      else localStorage.removeItem(PIN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    if (clean.length === 6 || clean.length === 0) {
      setPinModalOpen(false);
    }
  }, []);

  const hasCustomerSession = Boolean(customerProfile);

  const toggleWishlist = useCallback(
    (designId: string) => {
      setWishlistIds((prev) => {
        const next = prev.includes(designId)
          ? prev.filter((id) => id !== designId)
          : [...prev, designId];
        try {
          localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        if (hasCustomerSession) {
          fetch("/api/profile", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ wishlist: next }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [hasCustomerSession]
  );

  const handleOrderCreated = useCallback(
    (order: OrderInquiry, coverImage?: string) => {
      const summary: SavedAppOrder = {
        id: order.id,
        createdAt: order.createdAt,
        designTitle: order.designTitle,
        packageName: order.packageName,
        totalPages: order.totalPages,
        finalTotal: order.finalTotal,
        coverImage,
        customerName: order.customerName,
      };
      setRecentOrders((prev) => {
        const next = [summary, ...prev.filter((o) => o.id !== summary.id)].slice(
          0,
          12
        );
        try {
          localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    []
  );

  const handleSelectForCustomize = useCallback(
    (design: MagazineDesign) => {
      setSelectedDesignId(design.id);
      switchTab("studio");
    },
    [switchTab]
  );

  const handleStartShopping = useCallback(() => {
    switchTab("shop");
  }, [switchTab]);

  const handleCustomizeProductId = useCallback(
    (id: string) => {
      setSelectedDesignId(id);
      switchTab("studio");
    },
    [switchTab]
  );

  const handleProfileAuthenticated = useCallback(
    (nextProf: CustomerProfile, ords: ProfileSyncedOrder[]) => {
      setCustomerProfile(nextProf);
      setProfileOrders(ords);
      if (nextProf.pinCode) saveDeliveryPin(nextProf.pinCode);
      if (Array.isArray(nextProf.wishlist)) {
        setWishlistIds((prev) =>
          Array.from(new Set([...(nextProf.wishlist || []), ...prev]))
        );
      }
    },
    [saveDeliveryPin]
  );

  const handleProfileUpdated = useCallback(
    (nextProf: CustomerProfile) => {
      setCustomerProfile(nextProf);
      if (nextProf.pinCode) saveDeliveryPin(nextProf.pinCode);
    },
    [saveDeliveryPin]
  );

  const handleProfileSignedOut = useCallback(() => {
    setCustomerProfile(null);
    setProfileOrders([]);
  }, []);

  const activePromoCode = promoBanner.couponCode
    ? promoBanner.couponCode.trim()
    : undefined;
  const isPromoClipped =
    Boolean(activePromoCode) &&
    clippedCoupon?.toUpperCase() === activePromoCode?.toUpperCase();

  return (
    <div className="relative min-h-screen overflow-x-clip paper-grain pb-20 md:pb-8">
      {/* Subtle 3D Studio Backdrop */}
      <ThreeStudioBackdrop />

      {/* =====================================================================
          NATIVE PRODUCT & DELIVERY APP STICKY TOP HEADER (NO SEARCH BAR!)
          ===================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#E7D8CA] shadow-[0_4px_20px_rgba(31,25,27,0.05)]">
        {/* Row 1: Brand + Desktop App Tabs + Customize Bag Button */}
        <div className="max-w-7xl mx-auto px-3.5 sm:px-8 h-13 sm:h-15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => switchTab("shop")}
            className="flex items-center gap-2 min-w-0 text-left"
          >
            <div className="shrink-0">
              <TmeSeal size={33} variant="blush" />
            </div>
            <div className="min-w-0">
              <p className="font-serif-editorial text-lg sm:text-2xl font-semibold leading-none tracking-tight text-[#1F191B] truncate">
                {settings.brandName}
              </p>
              <p className="text-[9px] uppercase tracking-[0.16em] text-[#7D2938] truncate mt-0.5">
                Custom Magazine App
              </p>
            </div>
          </button>

          {/* Desktop App View Switcher (No Search Section!) */}
          <nav className="hidden md:flex items-center gap-1 rounded-full bg-[#FAF4EC] border border-[#E7D7C8] p-1">
            {(
              [
                { id: "shop", label: "Shop", icon: Store },
                { id: "shelf3d", label: "3D Showcase", icon: BookOpen },
                { id: "studio", label: "Customize", icon: ShoppingBag },
                {
                  id: "orders",
                  label:
                    recentOrders.length > 0
                      ? `Orders (${recentOrders.length})`
                      : "Orders",
                  icon: Package,
                },
                {
                  id: "profile",
                  label: customerProfile
                    ? customerProfile.customerName.split(" ")[0]
                    : "Profile",
                  icon: User,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`touch-manipulation inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors duration-150 ${
                    active
                      ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                      : "text-[#4E3E42] hover:text-[#1F191B]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Quick Profile Avatar + Customize Bag Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => switchTab("profile")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                customerProfile
                  ? "bg-[#FAF1F2] border-[#E5C2C9] text-[#5B1924]"
                  : "bg-white border-[#E5D5C7] text-[#3E2F33] hover:border-[#5B1924]"
              }`}
              title="Your Personal Profile & Saved Address"
            >
              <User className="w-3.5 h-3.5 text-[#5B1924]" />
              <span className="max-w-[72px] truncate">
                {customerProfile
                  ? customerProfile.customerName.split(" ")[0]
                  : "Profile"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchTab("studio")}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold tracking-wide hover:bg-[#44111A] transition shadow-sm"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Customize</span>
              {clippedCoupon && (
                <span className="h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#5B1924]" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Amazon / Blinkit-Style Live Delivery Location Bar */}
        <div className="bg-[#FAF2EA]/95 border-t border-[#EDE0D3]">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-8 py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="flex items-center gap-1.5 text-[#1F191B] font-semibold min-w-0 text-left hover:text-[#5B1924] transition"
            >
              <MapPin className="w-3.5 h-3.5 text-[#7D2938] shrink-0" />
                  <span className="truncate">
                    {deliveryInfo.isValidPin ? (
                      <>
                        Deliver to{" "}
                        <strong className="text-[#5B1924]">
                          {deliveryInfo.shortLocation}
                        </strong>{" "}
                        • 10–15 Days (₹{settings.shippingCharge ?? 79} PAN-India)
                      </>
                    ) : (
                      <>
                        Deliver to{" "}
                        <strong className="text-[#5B1924] underline underline-offset-2">
                          Select India PIN
                        </strong>{" "}
                        • ₹{settings.shippingCharge ?? 79} Shipping (Free on bulk!)
                      </>
                    )}
                  </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#7D2938] shrink-0" />
            </button>

            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#E6D4C5] px-2 py-0.5 text-[10px] font-bold text-[#7D2938]">
              <Flame className="w-3 h-3 text-[#8D2A32]" />
              {remainingSlots}/{totalSlots} slots left
            </span>
          </div>
        </div>
      </header>

      {/* =====================================================================
          DELIVERY PIN SELECTOR SHEET / MODAL (LIKE AMAZON / BLINKIT)
          ===================================================================== */}
      <AnimatePresence>
        {pinModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPinModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#1A1114]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FAF6F0] border border-[#E6D5C6] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#5B1924]" />
                  <h3 className="font-serif-editorial text-xl font-semibold text-[#1F191B]">
                    Choose Delivery Location
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="h-8 w-8 rounded-full bg-white border border-[#E3D3C5] flex items-center justify-center text-[#3D2E31]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#615054]">
                Enter a 6-digit India PIN code to see exact 3D draft proof &amp;
                kraft-sealed doorstep delivery dates on every magazine.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveDeliveryPin(pinInputDraft);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInputDraft}
                  onChange={(e) =>
                    setPinInputDraft(
                      e.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  placeholder="Enter 6-digit PIN (e.g. 110001)"
                  className="flex-1 rounded-xl border border-[#DCCBBF] bg-white px-3.5 py-2.5 text-base sm:text-sm font-semibold focus:border-[#5B1924] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#5B1924] text-[#FAF3EC] px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  Apply
                </button>
              </form>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A666A] mb-2">
                  Quick Select Metro Zone
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_METRO_PINS.map((city) => (
                    <button
                      key={city.pin}
                      type="button"
                      onClick={() => saveDeliveryPin(city.pin)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                        deliveryPin === city.pin
                          ? "bg-[#5B1924] text-white border-[#5B1924]"
                          : "bg-white text-[#3E2F33] border-[#E4D4C6] hover:border-[#5B1924]"
                      }`}
                    >
                      {city.label} ({city.pin})
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          APP TAB 1: SHOP (KEEP-ALIVE MOUNTED FOR INSTANT 0MS RETURN SWITCHING)
          ===================================================================== */}
      <div className={activeTab === "shop" ? "block" : "hidden"}>
        {activeProduct ? (
          <AppProductDetailSheet
            design={activeProduct}
            packages={packages}
            coupons={coupons}
            settings={settings}
            testimonials={testimonials}
            deliveryPin={deliveryPin}
            onOpenPinPicker={() => setPinModalOpen(true)}
            clippedCouponCode={clippedCoupon}
            onClipCoupon={(code) =>
              setClippedCoupon(code ? code.toUpperCase() : "")
            }
            isWishlisted={wishlistIds.includes(activeProduct.id)}
            onToggleWishlist={() => toggleWishlist(activeProduct.id)}
            onBack={() => setActiveProductId(null)}
            onProceedToCustomize={({ designId, packageId, couponCode }) => {
              setSelectedDesignId(designId);
              if (packageId) setSelectedPackageId(packageId);
              if (couponCode !== undefined) setClippedCoupon(couponCode);
              setActiveProductId(null);
              switchTab("studio");
            }}
          />
        ) : (
          <main className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-8 pt-3 space-y-5 sm:space-y-8">
              {/* 1. CIRCULAR APP CATEGORY ICONS STRIP (Like Nykaa / Blinkit / Amazon — Zero Search Bar!) */}
              <div className="flex items-start gap-3.5 sm:gap-5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="shrink-0 flex flex-col items-center gap-1 group"
                >
                  <div
                    className={`h-14 w-14 sm:h-16 sm:w-16 rounded-full p-0.5 transition ${
                      selectedCategory === "All"
                        ? "ring-2 ring-[#5B1924] bg-[#FAF1F2]"
                        : "ring-1 ring-[#E4D3C5] bg-white"
                    } flex items-center justify-center shadow-sm`}
                  >
                    <TmeSeal size={46} variant="blush" />
                  </div>
                  <span
                    className={`text-[11px] font-bold leading-tight ${
                      selectedCategory === "All"
                        ? "text-[#5B1924]"
                        : "text-[#4D3D41]"
                    }`}
                  >
                    All
                  </span>
                </button>

                {categories.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setSelectedCategory(cat.name)}
                      className="shrink-0 flex flex-col items-center gap-1 group"
                    >
                      <div
                        className={`h-14 w-14 sm:h-16 sm:w-16 rounded-full p-0.5 overflow-hidden transition shadow-sm ${
                          active
                            ? "ring-2 ring-[#5B1924] bg-[#5B1924]"
                            : "ring-1 ring-[#E4D3C5] bg-white"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-full object-cover rounded-full"
                        />
                      </div>
                      <span
                        className={`text-[11px] font-semibold leading-tight max-w-[70px] truncate ${
                          active
                            ? "text-[#5B1924] font-bold"
                            : "text-[#4D3D41]"
                        }`}
                      >
                        {cat.name}
                      </span>
                    </button>
                  );
                })}

                {/* Quick 3D Unboxing & Orders App Shortcut Circles */}
                <button
                  type="button"
                  onClick={() => switchTab("shelf3d")}
                  className="shrink-0 flex flex-col items-center gap-1"
                >
                  <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-[#FAF1F2] ring-1 ring-[#E4B8C0] flex items-center justify-center text-[#5B1924] shadow-sm">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#5B1924]">
                    3D Rack
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab("orders")}
                  className="shrink-0 flex flex-col items-center gap-1"
                >
                  <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-[#F5ECE1] ring-1 ring-[#DFCBB8] flex items-center justify-center text-[#5B1924] shadow-sm">
                    <Truck className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#4D3D41]">
                    Track
                  </span>
                </button>
              </div>

              {/* 2. COMPACT APP PROMO & MINI 3D HERO BANNER CARD */}
              <div className="rounded-3xl bg-gradient-to-r from-[#5B1924] via-[#4A141E] to-[#2B1117] text-[#FAF3EC] p-4 sm:p-6 shadow-[0_16px_40px_rgba(91,25,36,0.22)] flex items-center justify-between gap-3 overflow-hidden relative">
                <div className="space-y-2 max-w-[66%] sm:max-w-lg z-10">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA] text-[#5B1924] px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest">
                    <Sparkles className="w-3 h-3" />
                    {promoBanner.enabled ? promoBanner.badge : "HANDCRAFTED 3D"}
                  </div>

                  <h1 className="font-serif-editorial text-xl sm:text-3xl font-semibold leading-tight">
                    {promoBanner.enabled
                      ? promoBanner.message
                      : "Personalized Keepsake Magazines — Sealed in Kraft"}
                  </h1>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {activePromoCode && (
                      <button
                        type="button"
                        onClick={() =>
                          setClippedCoupon(
                            isPromoClipped ? "" : activePromoCode
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                          isPromoClipped
                            ? "bg-emerald-500 text-white shadow"
                            : "bg-white text-[#5B1924] hover:bg-[#F4D6DA]"
                        }`}
                      >
                        {isPromoClipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> {activePromoCode}{" "}
                            Clipped
                          </>
                        ) : (
                          <>
                            <Tag className="w-3.5 h-3.5" /> Clip{" "}
                            {activePromoCode}
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        heroDesign
                          ? openProductDetail(heroDesign.id)
                          : switchTab("shelf3d")
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25 transition"
                    >
                      <BookOpen className="w-3 h-3" /> Flip 3D Sample
                    </button>
                  </div>
                </div>

                {/* Mini Tilted 3D Physical Magazine Visual inside Banner */}
                {heroDesign && (
                  <div
                    onClick={() => openProductDetail(heroDesign.id)}
                    className="perspective-card shrink-0 cursor-pointer pr-1 sm:pr-4 z-10"
                  >
                    <div className="relative w-[84px] h-[116px] sm:w-[116px] sm:h-[160px] preserve-3d [transform:rotateY(-16deg)_rotateX(5deg)] hover:[transform:rotateY(-8deg)_rotateX(2deg)] transition-transform duration-500">
                      <div
                        style={{
                          width: "9px",
                          backgroundColor:
                            heroDesign.spineColor || heroDesign.coverBg,
                          transform: "translateX(-4.5px) rotateY(-90deg)",
                        }}
                        className="absolute top-0 left-0 h-full origin-center rounded-l-sm"
                      />
                      <div
                        style={{
                          width: "8px",
                          transform: "translateX(4px) rotateY(90deg)",
                        }}
                        className="paper-block-edges absolute top-1 right-0 h-[calc(100%-6px)] origin-center"
                      />
                      <div className="w-full h-full rounded-r-lg overflow-hidden border border-white/30 shadow-2xl">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={heroDesign.coverImage}
                          alt={heroDesign.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. AMAZON / NYKAA / BLINKIT-STYLE 2-COLUMN PRODUCT GRID */}
              <section aria-label="Custom Magazine Products">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="font-serif-editorial text-xl sm:text-3xl font-semibold text-[#1F191B]">
                      {selectedCategory === "All"
                        ? "Bestselling Custom Magazines"
                        : `${selectedCategory} Editions`}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#6B5A5E]">
                      Tap any magazine to flip real 3D pages &amp; select size
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#7D2938]">
                    {filteredDesigns.length}{" "}
                    {filteredDesigns.length === 1 ? "Edition" : "Editions"}
                  </span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                  {filteredDesigns.map((design, idx) => {
                    const lowestPkgPrice =
                      packages.length > 0
                        ? Math.min(...packages.map((p) => p.price))
                        : design.startingPrice;
                    const basePrice = Math.min(
                      design.startingPrice,
                      lowestPkgPrice
                    );
                    const mrp = Math.round(basePrice / 0.85);
                    const matchedCoupon = clippedCoupon
                      ? coupons.find(
                          (c) =>
                            c.code.toUpperCase() === clippedCoupon.toUpperCase()
                        )
                      : undefined;
                    const couponOff =
                      matchedCoupon &&
                      basePrice >= (matchedCoupon.minOrderAmount || 0)
                        ? matchedCoupon.type === "percentage"
                          ? Math.round((basePrice * matchedCoupon.value) / 100)
                          : matchedCoupon.value
                        : 0;
                    const effectivePrice = Math.max(0, basePrice - couponOff);
                    const discountPct = Math.round(
                      ((mrp - effectivePrice) / mrp) * 100
                    );

                    return (
                      <div
                        key={design.id}
                        onClick={() => openProductDetail(design.id)}
                        className="group cursor-pointer rounded-2xl sm:rounded-3xl bg-white/96 border border-[#E7D7C9] overflow-hidden shadow-[0_8px_24px_rgba(31,25,27,0.05)] hover:shadow-[0_18px_42px_rgba(91,25,36,0.13)] transition flex flex-col justify-between"
                      >
                        {/* Product Visual Tile with 3D Book Geometry + Rating Chip */}
                        <div className="relative bg-gradient-to-b from-[#FAF3EB] to-[#F2E5D7] pt-3.5 pb-3 px-3 flex items-center justify-center">
                          {/* Top-Left App Tag */}
                          <span className="absolute top-2 left-2 z-10 rounded-md bg-[#1F191B]/88 text-[#FAF3EC] px-1.5 py-0.5 text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-wider">
                            {idx === 0 ? "Bestseller" : design.category}
                          </span>

                          {/* Top-Right Wishlist Heart + 3D Indicator */}
                          <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                            <span className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-white/95 border border-[#E4D3C5] px-1.5 py-0.5 text-[9px] font-bold text-[#5B1924] shadow-sm">
                              <BookOpen className="w-2.5 h-2.5" /> 3D
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleWishlist(design.id);
                              }}
                              aria-label="Save to wishlist"
                              className="h-7 w-7 rounded-full bg-white/95 border border-[#E4D3C5] flex items-center justify-center shadow-sm active:scale-95 transition"
                            >
                              <Heart
                                className={`w-3.5 h-3.5 ${
                                  wishlistIds.includes(design.id)
                                    ? "fill-[#8D2A32] text-[#8D2A32]"
                                    : "text-[#6E5C60]"
                                }`}
                              />
                            </button>
                          </div>

                          {/* 3D Tilted Physical Book Thumbnail */}
                          <div className="perspective-card py-1">
                            <div className="relative w-[104px] h-[144px] sm:w-[144px] sm:h-[200px] preserve-3d [transform:rotateY(-11deg)_rotateX(3deg)] group-hover:[transform:rotateY(-18deg)_rotateX(5deg)_scale(1.03)] transition-transform duration-500">
                              <div
                                style={{
                                  width: "10px",
                                  backgroundColor:
                                    design.spineColor || design.coverBg,
                                  transform:
                                    "translateX(-5px) rotateY(-90deg)",
                                }}
                                className="absolute top-0 left-0 h-full origin-center rounded-l-sm"
                              />
                              <div
                                style={{
                                  width: "9px",
                                  transform: "translateX(4.5px) rotateY(90deg)",
                                }}
                                className="paper-block-edges absolute top-1 right-0 h-[calc(100%-6px)] origin-center"
                              />
                              <div
                                style={{ backgroundColor: design.coverBg }}
                                className="w-full h-full rounded-r-lg overflow-hidden border border-white/30 shadow-[0_14px_28px_rgba(25,14,18,0.28)]"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={design.coverImage}
                                  alt={design.title}
                                  decoding="async"
                                  loading={idx < 4 ? "eager" : "lazy"}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Bottom-Left Verified Rating Pill (Just like Myntra / Nykaa / Swiggy!) */}
                          <div className="absolute bottom-2 left-2 z-10 inline-flex items-center gap-0.5 rounded-md bg-white/95 border border-[#E5D5C7] px-1.5 py-0.5 text-[9.5px] font-bold text-[#1F191B] shadow-sm">
                            <span>4.9</span>
                            <Star className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" />
                            <span className="text-[8.5px] font-normal text-[#6F5D61] ml-0.5">
                              ({18 + idx * 11})
                            </span>
                          </div>
                        </div>

                        {/* Product Info, Pricing, Delivery Promise & ADD/CUSTOMIZE CTA */}
                        <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between space-y-2">
                          <div>
                            <h3 className="font-serif-editorial text-base sm:text-xl font-semibold text-[#1F191B] leading-snug line-clamp-1">
                              {design.title}
                            </h3>
                            <p className="text-[10px] sm:text-xs text-[#6B5A5E] truncate mt-0.5">
                              4–16 Pages (8–32 Sides) • 40–60 Photos
                            </p>

                            {/* Price + MRP + 15% OFF */}
                            <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-[10px] font-semibold text-[#6B5A5E]">
                                From
                              </span>
                              <span className="text-sm sm:text-lg font-bold text-[#1F191B]">
                                ₹{effectivePrice.toLocaleString("en-IN")}
                              </span>
                              <span className="text-[10px] sm:text-xs line-through text-[#8D7A7E]">
                                ₹{mrp.toLocaleString("en-IN")}
                              </span>
                              <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700">
                                {discountPct}% OFF
                              </span>
                            </div>

                            {couponOff > 0 && matchedCoupon && (
                              <p className="text-[9.5px] font-bold text-emerald-700 truncate">
                                ✓ {matchedCoupon.code} applied
                              </p>
                            )}

                            {/* Official Shipping & 10-15 Day Delivery Line */}
                            <p className="mt-1 text-[10px] sm:text-[11px] text-[#554448] flex items-center gap-1 truncate">
                              <Truck className="w-3 h-3 text-[#7D2938] shrink-0" />
                              <span className="truncate">
                                ₹{settings.shippingCharge ?? 79} Shipping •{" "}
                                <strong className="text-[#1F191B]">
                                  10–15 Days
                                </strong>
                              </span>
                            </p>
                          </div>

                          {/* Dual Action: Card click opens PDP; Button jumps to Customize */}
                          <div className="pt-1 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openProductDetail(design.id);
                              }}
                              className="flex-1 rounded-xl border border-[#DFCEC0] bg-[#FAF6F0] py-1.5 sm:py-2 text-[10px] sm:text-[11px] font-bold text-[#3D2E31] hover:border-[#5B1924] transition"
                            >
                              3D View
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDesignId(design.id);
                                if (defaultPopularPkg) {
                                  setSelectedPackageId(defaultPopularPkg.id);
                                }
                                switchTab("studio");
                              }}
                              className="flex-1 rounded-xl bg-[#5B1924] text-[#FAF3EC] py-1.5 sm:py-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-wide hover:bg-[#44111A] transition shadow-sm"
                            >
                              Customize
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 4. PICK YOUR PACKAGE (ALL 5 OFFICIAL PACKAGES AFTER 15% DISCOUNT) */}
              <section aria-label="Pick Your Package">
                <div className="flex items-center justify-between mb-2.5">
                  <div>
                    <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
                      Pick Your Package (15% OFF Applied)
                    </h2>
                    <p className="text-[11px] text-[#6B5A5E]">
                      100% Customizable • Add 40–60 photos, memories, inside
                      jokes &amp; song lyrics
                    </p>
                  </div>
                  <span className="hidden sm:inline text-[11px] text-[#7D2938] font-semibold">
                    ₹{settings.shippingCharge ?? 79} PAN-India Shipping (Free on
                    bulk!)
                  </span>
                </div>

                <div className="flex lg:grid lg:grid-cols-5 gap-2.5 sm:gap-3 overflow-x-auto lg:overflow-visible pb-1 no-scrollbar">
                  {packages.map((pkg) => {
                    const sides = pkg.sides || pkg.pages * 2;
                    const mrp =
                      pkg.originalPrice && pkg.originalPrice > pkg.price
                        ? pkg.originalPrice
                        : Math.round(pkg.price / 0.85);
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => {
                          setSelectedPackageId(pkg.id);
                          switchTab("studio");
                        }}
                        className={`shrink-0 w-[195px] lg:w-auto text-left rounded-2xl p-3.5 border transition flex flex-col justify-between ${
                          pkg.popular
                            ? "bg-[#22191C] text-[#FAF3EC] border-[#5B1924] shadow-md"
                            : "bg-white/95 text-[#1F191B] border-[#E7D7C9] shadow-sm hover:border-[#5B1924]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${
                                pkg.popular
                                  ? "bg-[#F4D6DA] text-[#5B1924]"
                                  : "bg-[#FAF1F2] text-[#7D2938]"
                              }`}
                            >
                              {pkg.pages}P • {sides} Sides
                            </span>
                            {pkg.popular ? (
                              <span className="text-[9.5px] font-bold text-[#F4D6DA]">
                                ★ Popular
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-bold text-emerald-700">
                                15% OFF
                              </span>
                            )}
                          </div>
                          <p className="font-serif-editorial text-lg font-semibold mt-1.5">
                            {pkg.pages} Pages ({sides} Sides)
                          </p>
                          <p
                            className={`text-[11px] line-clamp-2 mt-0.5 ${
                              pkg.popular ? "text-[#DEC9CE]" : "text-[#6B5A5E]"
                            }`}
                          >
                            {pkg.tagline}
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-current/15 flex items-center justify-between">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base sm:text-lg font-bold">
                              ₹{pkg.price.toLocaleString("en-IN")}
                            </span>
                            <span className="text-[11px] line-through opacity-55">
                              ₹{mrp.toLocaleString("en-IN")}
                            </span>
                          </div>
                          <span
                            className={`text-[11px] font-bold ${
                              pkg.popular ? "text-[#F4D6DA]" : "text-[#5B1924]"
                            }`}
                          >
                            Pick →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 5. INSIDE ACTUAL PRINTED PAGES (Horizontal App Filmstrip) */}
              <RealInstagramShowcase />

              {/* 6. VERIFIED BUYER REVIEWS STRIP */}
              <ReviewsSection testimonials={testimonials} designs={designs} />

              {/* 7. COMPACT APP TRUST, PRIVACY & LEGAL POLICIES FOOTER BAR */}
              <footer className="rounded-2xl bg-white/95 border border-[#E7D7C9] p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                  <div className="flex items-center gap-2.5">
                    <span className="h-9 w-9 rounded-full bg-[#FAF1F2] text-[#5B1924] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#1F191B] flex items-center justify-center sm:justify-start gap-1">
                        <Lock className="w-3 h-3 text-[#7D2938]" /> 100% Private
                        Vault Guarantee
                      </p>
                      <p className="text-[11px] text-[#665559]">
                        “Your memories are yours to share, not ours 🤍” — enable
                        Private Vault at checkout for zero social media posting.
                      </p>
                    </div>
                  </div>

                  <a
                    href={`https://www.instagram.com/${settings.instagramHandle}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-4 py-1.5 text-xs font-bold text-[#5B1924] hover:bg-[#F4D6DA] transition"
                  >
                    @{settings.instagramHandle}
                  </a>
                </div>

                {/* Clean Policy & Support Links Row (Required for Cashfree / Payment Gateway KYC) */}
                <div className="pt-3 border-t border-[#EFE3D7] flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-1.5 text-[11px] font-semibold text-[#5E4D51]">
                  <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1">
                    <Link
                      href="/terms"
                      className="hover:text-[#5B1924] hover:underline"
                    >
                      Terms &amp; Conditions
                    </Link>
                    <Link
                      href="/privacy"
                      className="hover:text-[#5B1924] hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    <Link
                      href="/refund-policy"
                      className="hover:text-[#5B1924] hover:underline"
                    >
                      Refund &amp; Cancellation
                    </Link>
                    <Link
                      href="/shipping-policy"
                      className="hover:text-[#5B1924] hover:underline"
                    >
                      Shipping &amp; Delivery
                    </Link>
                    <Link
                      href="/contact"
                      className="hover:text-[#5B1924] hover:underline"
                    >
                      Contact Us
                    </Link>
                  </div>
                  <span className="text-[10px] text-[#8B787C]">
                    © {new Date().getFullYear()} {settings.brandName}
                  </span>
                </div>
              </footer>
            </main>
          )}
      </div>

      {/* =====================================================================
          APP TAB 2: 3D SHELF & KRAFT UNBOXING SHOWCASE (KEEP-ALIVE ONCE VISITED)
          ===================================================================== */}
      {visitedTabs.shelf3d && (
        <div
          className={
            activeTab === "shelf3d" ? "relative z-10 block" : "hidden"
          }
        >
          <Designs3DGallery
            designs={designs}
            onSelectForCustomize={handleSelectForCustomize}
          />
          <KraftEnvelope3D coverImage={heroDesign?.coverImage} />
        </div>
      )}

      {/* =====================================================================
          APP TAB 3: CUSTOMIZE & CHECKOUT BAG (LAZY ON LOAD, KEEP-ALIVE PRESERVES UPLOADS)
          ===================================================================== */}
      {visitedTabs.studio && (
        <div className={activeTab === "studio" ? "block" : "hidden"}>
          <Configurator3D
            designs={designs}
            packages={packages}
            addons={addons}
            coupons={coupons}
            settings={settings}
            selectedDesignId={selectedDesignId}
            selectedPackageId={selectedPackageId}
            externalCoupon={clippedCoupon}
            defaultPinCode={deliveryPin}
            customerProfile={customerProfile}
            onOrderCreated={handleOrderCreated}
          />
        </div>
      )}

      {/* =====================================================================
          APP TAB 4: MY ORDERS, LIVE TRACKER & GROUP-GIFT WISHES (KEEP-ALIVE)
          ===================================================================== */}
      {visitedTabs.orders && (
        <div className={activeTab === "orders" ? "block" : "hidden"}>
          <OrdersAppTab
            recentOrders={recentOrders}
            instagramHandle={settings.instagramHandle}
            defaultCoverImage={heroDesign?.coverImage}
            onStartShopping={handleStartShopping}
          />
        </div>
      )}

      {/* =====================================================================
          APP TAB 5: PERSONAL CUSTOMER PROFILE, ADDRESS BOOK & WISHLIST (KEEP-ALIVE)
          ===================================================================== */}
      {visitedTabs.profile && (
        <div className={activeTab === "profile" ? "block" : "hidden"}>
          <PersonalProfileTab
            profile={customerProfile}
            profileOrders={profileOrders}
            designs={designs}
            wishlistIds={wishlistIds}
            instagramHandle={settings.instagramHandle}
            onToggleWishlist={toggleWishlist}
            onOpenProduct={openProductDetail}
            onCustomizeProduct={handleCustomizeProductId}
            onProfileAuthenticated={handleProfileAuthenticated}
            onProfileUpdated={handleProfileUpdated}
            onProfileSignedOut={handleProfileSignedOut}
          />
        </div>
      )}

      {/* =====================================================================
          NATIVE PRODUCT / DELIVERY APP 5-TAB BOTTOM NAVIGATION BAR (MOBILE)
          ===================================================================== */}
      <nav
        aria-label="App navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/98 backdrop-blur-xl border-t border-[#E5D4C6] shadow-[0_-6px_24px_rgba(31,25,27,0.08)] px-1.5 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {(
            [
              { id: "shop", label: "Shop", icon: Store, badge: 0 },
              { id: "shelf3d", label: "3D Rack", icon: BookOpen, badge: 0 },
              {
                id: "studio",
                label: "Customize",
                icon: Wand2,
                badge: clippedCoupon ? 1 : 0,
              },
              {
                id: "orders",
                label: "Orders",
                icon: Package,
                badge: recentOrders.length || profileOrders.length,
              },
              {
                id: "profile",
                label: customerProfile ? "You" : "Profile",
                icon: User,
                badge: customerProfile ? 1 : wishlistIds.length,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`touch-manipulation relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 px-0.5 transition-colors duration-150 ${
                  active
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#5D4C50] active:bg-[#F5ECE2]"
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {tab.badge > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full text-[8.5px] font-bold flex items-center justify-center ${
                        active
                          ? "bg-[#F4D6DA] text-[#5B1924]"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {tab.id === "studio" ||
                      (tab.id === "profile" && customerProfile)
                        ? "✓"
                        : tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[9.5px] font-bold tracking-wide leading-none mt-0.5 truncate max-w-full">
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
