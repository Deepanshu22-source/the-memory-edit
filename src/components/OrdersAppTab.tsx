"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ExternalLink,
  Gift,
  Package,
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

interface OrdersAppTabProps {
  recentOrders: SavedAppOrder[];
  instagramHandle: string;
  defaultCoverImage?: string;
  onStartShopping: () => void;
}

export default function OrdersAppTab({
  recentOrders,
  instagramHandle,
  defaultCoverImage,
  onStartShopping,
}: OrdersAppTabProps) {
  const router = useRouter();
  const [orderLookupInput, setOrderLookupInput] = useState("");
  const [lookupError, setLookupError] = useState("");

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
      {/* App Orders Header + Instant Order ID Tracker */}
      <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-10 w-10 rounded-2xl bg-[#FAF1F2] text-[#5B1924] flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#1F191B] leading-tight">
                Orders &amp; Delivery Tracker
              </h1>
              <p className="text-xs text-[#6B5A5E]">
                Track live 5-stage status, unlock your 3D draft proof &amp;
                collect group wishes
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleTrackLookup}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={orderLookupInput}
            onChange={(e) => setOrderLookupInput(e.target.value.toUpperCase())}
            placeholder="Enter Order Ref ID (e.g. TME-4821)"
            className="flex-1 rounded-2xl border border-[#DFCFC1] bg-[#FAF7F3] px-4 py-3 text-base sm:text-sm uppercase font-semibold tracking-wider focus:border-[#5B1924] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-2xl bg-[#5B1924] text-[#FAF3EC] px-5 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#44111A] transition flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Track Order &amp; 3D Proof</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
        {lookupError && (
          <p className="text-xs font-semibold text-red-600">{lookupError}</p>
        )}
      </div>

      {/* Recent Orders Placed on This Device (Like Amazon / Swiggy "Your Orders") */}
      <div className="rounded-3xl bg-white/95 border border-[#E7D7C9] p-4 sm:p-6 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1F191B] flex items-center gap-1.5">
            <Package className="w-4 h-4 text-[#5B1924]" />
            Your Orders on This Device ({recentOrders.length})
          </h2>
          <a
            href={`https://www.instagram.com/${instagramHandle}/`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7D2938] hover:underline"
          >
            Need Help? DM @{instagramHandle} <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-6 text-center space-y-3">
            <span className="mx-auto h-11 w-11 rounded-full bg-white border border-[#E6D7C8] flex items-center justify-center text-[#7D2938]">
              <ShoppingBag className="w-5 h-5" />
            </span>
            <div>
              <p className="font-serif-editorial text-xl font-semibold text-[#1F191B]">
                No orders saved on this device yet
              </p>
              <p className="text-xs text-[#6B5A5E] mt-0.5 max-w-md mx-auto">
                Pick any custom magazine edition from the Shop tab to customize
                your cover, upload photos, and start your order.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartShopping}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
            >
              <span>Browse Custom Magazines</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((ord) => (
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

      {/* Interactive 3D Kraft Packaging & 5-Step Delivery Process */}
      <KraftEnvelope3D coverImage={defaultCoverImage} />
    </div>
  );
}
