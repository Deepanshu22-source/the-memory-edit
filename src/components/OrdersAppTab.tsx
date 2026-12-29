"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ExternalLink,
  Gift,
  Loader2,
  MapPin,
  Package,
  Phone,
  ShoppingBag,
  Truck,
} from "lucide-react";
import KraftEnvelope3D from "./KraftEnvelope3D";

export interface SavedAppOrder {
  id: string;
  createdAt: string;
  designTitle: string;
  packageName: string;
  totalPages: number;
  finalTotal: number;
  coverImage?: string;
  customerName: string;
}

interface DbLookupOrder {
  id: string;
  createdAt: string;
  customerFirstName: string;
  designTitle: string;
  packageName: string;
  totalPages: number;
  finalTotal: number;
  status: string;
  proofStatus: string;
  city?: string;
  state?: string;
  pinCode?: string;
  courierName?: string;
  hasTracking?: boolean;
  coverImage?: string;
}

const STATUS_LABELS: Record<string, string> = {
  new: "Order Placed",
  contacted: "Confirmed",
  designing: "Designing Spreads",
  proof_sent: "3D Proof Ready",
  printed_shipped: "Shipped via Courier",
};

interface OrdersAppTabProps {
  recentOrders: SavedAppOrder[];
  instagramHandle: string;
  defaultCoverImage?: string;
  onStartShopping: () => void;
}

function OrdersAppTabInner({
  recentOrders,
  instagramHandle,
  defaultCoverImage,
  onStartShopping,
}: OrdersAppTabProps) {
  const router = useRouter();
  const [contactQuery, setContactQuery] = useState("");
  const [searchingContact, setSearchingContact] = useState(false);
  const [lookupResults, setLookupResults] = useState<DbLookupOrder[] | null>(
    null
  );
  const [contactError, setContactError] = useState("");

  const [orderLookupInput, setOrderLookupInput] = useState("");
  const [lookupError, setLookupError] = useState("");

  const handleContactLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError("");
    const trimmed = contactQuery.trim();
    if (!trimmed) {
      setContactError("Enter your 10-digit mobile number or email ID.");
      return;
    }

    // If user typed TME-XXXX directly in this box, take them straight to /order/TME-XXXX
    if (/^#?TME-\d{4,6}$/i.test(trimmed)) {
      const cleanId = trimmed.replace(/^#/, "").toUpperCase();
      router.push(`/order/${encodeURIComponent(cleanId)}`);
      return;
    }

    setSearchingContact(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setContactError(data.error || "Could not look up orders.");
        setLookupResults(null);
      } else {
        setLookupResults(Array.isArray(data.orders) ? data.orders : []);
      }
    } catch {
      setContactError("Network error while checking database.");
    } finally {
      setSearchingContact(false);
    }
  };

  const normalizeOrderId = (raw: string) => {
    const cleaned = raw.trim().toUpperCase().replace(/^#/, "");
    if (!cleaned) return "";
    if (/^\d{4}$/.test(cleaned)) return `TME-${cleaned}`;
    return cleaned;
  };

  const handleTrackLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const id = normalizeOrderId(orderLookupInput);
    if (!id || !id.startsWith("TME-")) {
      setLookupError("Enter a valid Order ID like TME-4821");
      return;
    }
    setLookupError("");
    router.push(`/order/${encodeURIComponent(id)}`);
  };

  return (
    <div className="relative z-10 max-w-5xl mx-auto px-3.5 sm:px-8 pt-3 pb-10 space-y-5">
      {/* 1. Cross-Device Database Lookup by Mobile Number or Email */}
      <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="h-10 w-10 rounded-2xl bg-[#FAF1F2] text-[#5B1924] flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#1F191B] leading-tight">
              Find Your Orders &amp; Track Delivery
            </h1>
            <p className="text-xs text-[#6B5A5E]">
              Enter your <strong>Mobile Number</strong> or{" "}
              <strong>Email ID</strong> to pull up your orders on any device
            </p>
          </div>
        </div>

        <form
          onSubmit={handleContactLookup}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={contactQuery}
            onChange={(e) => setContactQuery(e.target.value)}
            placeholder="Mobile Number (e.g. 9876543210) or Email ID"
            className="flex-1 rounded-2xl border border-[#DFCFC1] bg-[#FAF7F3] px-4 py-3 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
          />
          <button
            type="submit"
            disabled={searchingContact}
            className="rounded-2xl bg-[#5B1924] text-[#FAF3EC] px-5 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#44111A] transition flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
          >
            {searchingContact ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking...</span>
              </>
            ) : (
              <>
                <span>Find My Orders</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {contactError && (
          <p className="text-xs font-semibold text-red-600">{contactError}</p>
        )}

        {lookupResults !== null && (
          <div className="pt-2 border-t border-[#EFE3D7] space-y-2.5">
            {lookupResults.length === 0 ? (
              <p className="text-xs text-[#6B5A5E]">
                No orders found for <strong>{contactQuery}</strong>. Double-check
                your mobile number/email or enter your Order Ref ID below.
              </p>
            ) : (
              lookupResults.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-[#FAF6F1] border border-[#E7D8CA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {ord.coverImage && (
                      <div className="h-16 w-12 rounded-lg overflow-hidden border border-[#DFCEC0] bg-white shrink-0 shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ord.coverImage}
                          alt={ord.designTitle}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-md bg-[#5B1924] text-white px-2 py-0.5 text-[10px] font-bold">
                          #{ord.id}
                        </span>
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                          {STATUS_LABELS[ord.status] || ord.status}
                        </span>
                      </div>
                      <p className="font-serif-editorial text-lg font-semibold text-[#1F191B] truncate mt-0.5">
                        {ord.designTitle}
                      </p>
                      <p className="text-[11px] text-[#615054] truncate flex items-center gap-1">
                        <span>
                          {ord.packageName} ({ord.totalPages}p) • ₹
                          {ord.finalTotal.toLocaleString("en-IN")}
                        </span>
                        {(ord.city || ord.pinCode) && (
                          <span className="inline-flex items-center gap-0.5 text-[#7D2938] font-semibold">
                            • <MapPin className="w-2.5 h-2.5" />
                            {[ord.city, ord.pinCode].filter(Boolean).join(" ")}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                    <Link
                      href={`/order/${ord.id}`}
                      className="rounded-xl bg-[#5B1924] text-[#FAF3EC] px-3.5 py-2 text-[11px] font-bold text-center hover:bg-[#44111A] transition"
                    >
                      Track &amp; 3D Proof →
                    </Link>
                    <Link
                      href={`/wish/${ord.id}`}
                      className="rounded-xl bg-white border border-[#DECBC0] text-[#5B1924] px-3 py-2 text-[11px] font-bold text-center flex items-center justify-center gap-1 hover:border-[#5B1924] transition"
                    >
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>Group Wish</span>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Direct Order ID Shortcut */}
        <form
          onSubmit={handleTrackLookup}
          className="pt-3 border-t border-[#EFE3D7] flex flex-row gap-2"
        >
          <input
            type="text"
            value={orderLookupInput}
            onChange={(e) => setOrderLookupInput(e.target.value.toUpperCase())}
            placeholder="Or jump by Order ID (e.g. TME-1001)"
            className="flex-1 rounded-xl border border-[#E3D3C5] bg-white px-3.5 py-2 text-base sm:text-xs uppercase font-semibold tracking-wider focus:border-[#5B1924] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#1F191B] text-[#FAF3EC] px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-[#5B1924] transition shrink-0"
          >
            Open →
          </button>
        </form>
        {lookupError && (
          <p className="text-xs font-semibold text-red-600">{lookupError}</p>
        )}
      </div>

      {/* 2. Recent Orders Saved on This Device */}
      <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-6 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1F191B] flex items-center gap-1.5">
            <Package className="w-4 h-4 text-[#5B1924]" />
            Saved on This Device ({recentOrders.length})
          </h2>
          <a
            href={`https://www.instagram.com/${instagramHandle}/`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7D2938] hover:underline"
          >
            Support @{instagramHandle} <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-5 text-center space-y-2.5">
            <span className="mx-auto h-10 w-10 rounded-full bg-white border border-[#E6D7C8] flex items-center justify-center text-[#7D2938]">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <p className="font-serif-editorial text-lg font-semibold text-[#1F191B]">
              No orders placed on this browser yet
            </p>
            <button
              type="button"
              onClick={onStartShopping}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-5 py-2 text-xs font-bold uppercase tracking-wider"
            >
              <span>Shop Custom Magazines</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentOrders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl bg-[#FAF6F1] border border-[#E7D8CA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {ord.coverImage && (
                    <div className="h-14 w-11 rounded-lg overflow-hidden border border-[#DFCEC0] bg-white shrink-0 shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ord.coverImage}
                        alt={ord.designTitle}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-md bg-[#5B1924] text-white px-2 py-0.5 text-[10px] font-bold">
                        #{ord.id}
                      </span>
                      <span className="text-[11px] text-[#7A666A]">
                        {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                    <p className="font-serif-editorial text-lg font-semibold text-[#1F191B] truncate mt-0.5">
                      {ord.designTitle}
                    </p>
                    <p className="text-xs text-[#615054] truncate">
                      {ord.packageName} ({ord.totalPages}p) •{" "}
                      <strong className="text-[#5B1924]">
                        ₹{ord.finalTotal.toLocaleString("en-IN")}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                  <Link
                    href={`/order/${ord.id}`}
                    className="rounded-xl bg-[#5B1924] text-[#FAF3EC] px-3.5 py-2 text-[11px] font-bold text-center hover:bg-[#44111A] transition"
                  >
                    Track &amp; 3D Proof →
                  </Link>
                  <Link
                    href={`/wish/${ord.id}`}
                    className="rounded-xl bg-white border border-[#DECBC0] text-[#5B1924] px-3 py-2 text-[11px] font-bold text-center flex items-center justify-center gap-1 hover:border-[#5B1924] transition"
                  >
                    <Gift className="w-3.5 h-3.5 shrink-0" />
                    <span>Group Wish</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Interactive 3D Kraft Packaging & 5-Step Delivery Process */}
      <KraftEnvelope3D coverImage={defaultCoverImage} />
    </div>
  );
}

const OrdersAppTab = React.memo(OrdersAppTabInner);
export default OrdersAppTab;
