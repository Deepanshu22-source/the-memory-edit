"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  ExternalLink,
  FileText,
  Gift,
  Heart,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  RefreshCcw,
  ShieldCheck,
  Trash2,
  Truck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { CustomerProfile, MagazineDesign } from "@/types/store";
import { inferIndiaAddressFromPin } from "@/lib/deliveryEstimate";

export interface ProfileSyncedOrder {
  id: string;
  createdAt: string;
  designTitle: string;
  packageName: string;
  totalPages: number;
  finalTotal: number;
  status: string;
  proofStatus: string;
  city?: string;
  pinCode?: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  coverImage?: string;
}

const STATUS_LABELS: Record<string, string> = {
  new: "Order Placed",
  contacted: "Confirmed",
  designing: "Designing Spreads",
  proof_sent: "3D Proof Ready",
  printed_shipped: "Shipped via Courier",
};

interface PersonalProfileTabProps {
  profile: CustomerProfile | null;
  profileOrders: ProfileSyncedOrder[];
  designs: MagazineDesign[];
  wishlistIds: string[];
  instagramHandle: string;
  onToggleWishlist: (designId: string) => void;
  onOpenProduct: (designId: string) => void;
  onCustomizeProduct: (designId: string) => void;
  onProfileAuthenticated: (
    nextProfile: CustomerProfile,
    orders: ProfileSyncedOrder[]
  ) => void;
  onProfileUpdated: (nextProfile: CustomerProfile) => void;
  onProfileSignedOut: () => void;
}

function PersonalProfileTabInner({
  profile,
  profileOrders,
  designs,
  wishlistIds,
  instagramHandle,
  onToggleWishlist,
  onOpenProduct,
  onCustomizeProduct,
  onProfileAuthenticated,
  onProfileUpdated,
  onProfileSignedOut,
}: PersonalProfileTabProps) {
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  // Create / Sign-in fields
  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [addr1Input, setAddr1Input] = useState("");
  const [addr2Input, setAddr2Input] = useState("");
  const [pinCodeInput, setPinCodeInput] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [stateInput, setStateInput] = useState("");

  // Edit mode for signed-in users
  const [editing, setEditing] = useState(false);
  const [newPinOptional, setNewPinOptional] = useState("");

  useEffect(() => {
    if (profile) {
      setNameInput(profile.customerName || "");
      setPhoneInput(profile.phone || "");
      setEmailInput(profile.email || "");
      setAddr1Input(profile.addressLine1 || "");
      setAddr2Input(profile.addressLine2 || "");
      setPinCodeInput(profile.pinCode || "");
      setCityInput(profile.city || "");
      setStateInput(profile.state || "");
    }
  }, [profile]);

  const handlePinCodeTyping = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 6);
    setPinCodeInput(clean);
    if (clean.length >= 3) {
      const inferred = inferIndiaAddressFromPin(clean);
      if (inferred.city && !cityInput) setCityInput(inferred.city);
      if (inferred.state) setStateInput(inferred.state);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authMode,
          customerName: nameInput,
          phone: phoneInput,
          pin: pinInput,
          email: emailInput,
          addressLine1: addr1Input,
          addressLine2: addr2Input,
          pinCode: pinCodeInput,
          city: cityInput,
          state: stateInput,
          wishlist: wishlistIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not sign in right now.");
        return;
      }
      if (data.profile) {
        onProfileAuthenticated(data.profile, data.orders || []);
        setPinInput("");
      }
    } catch {
      setErrorMsg("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfileEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: nameInput,
          email: emailInput,
          addressLine1: addr1Input,
          addressLine2: addr2Input,
          pinCode: pinCodeInput,
          city: cityInput,
          state: stateInput,
          newPin: newPinOptional || undefined,
          wishlist: wishlistIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to update profile.");
        return;
      }
      if (data.profile) {
        onProfileUpdated(data.profile);
        setEditing(false);
        setNewPinOptional("");
        setSavedNotice("Profile & delivery address saved!");
        setTimeout(() => setSavedNotice(""), 3000);
      }
    } catch {
      setErrorMsg("Network error while saving profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/profile", { method: "DELETE" });
    onProfileSignedOut();
  };

  const wishlistedDesigns = designs.filter((d) => wishlistIds.includes(d.id));

  const initials = profile?.customerName
    ? profile.customerName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : "ME";

  return (
    <div className="relative z-10 max-w-4xl mx-auto px-3.5 sm:px-8 pt-3 pb-10 space-y-5">
      {/* =================================================================
          1. PERSONAL ACCOUNT CARD (CREATE / SIGN IN OR VERIFIED PROFILE)
         ================================================================= */}
      {!profile ? (
        <div className="rounded-3xl bg-white/96 border border-[#E7D7C9] p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5B1924]">
                <Lock className="w-3 h-3" /> Personal Profile &amp; Address Book
              </span>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#1F191B] mt-1.5">
                {authMode === "register"
                  ? "Create Your Personal Profile"
                  : "Sign In to Your Profile"}
              </h1>
              <p className="text-xs text-[#6B5A5E] mt-0.5">
                Save your delivery address, wishlist &amp; orders across devices
                — auto-fills checkout in 1 tap!
              </p>
            </div>

            {/* Clean Toggle: Create Profile vs Sign In */}
            <div className="inline-flex self-start rounded-2xl bg-[#FAF4EC] border border-[#E7D7C8] p-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setErrorMsg("");
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  authMode === "register"
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#5A494D]"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Create Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setErrorMsg("");
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  authMode === "login"
                    ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                    : "text-[#5A494D]"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Sign In
              </button>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === "register" ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your Full Name *"
                    className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Email ID (for receipts & tracking)"
                    className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="10-Digit Mobile / WhatsApp No. *"
                    className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={pinInput}
                    onChange={(e) =>
                      setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="Set 4-Digit Security PIN *"
                    className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                </div>

                {/* Default Doorstep Shipping Address */}
                <div className="rounded-2xl bg-[#FAF5EE] border border-[#E8D9CB] p-3.5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Default Delivery Address
                    (Optional — Auto-Fills Checkout)
                  </p>
                  <input
                    type="text"
                    value={addr1Input}
                    onChange={(e) => setAddr1Input(e.target.value)}
                    placeholder="Flat / House No., Floor, Building Name"
                    className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={addr2Input}
                    onChange={(e) => setAddr2Input(e.target.value)}
                    placeholder="Street, Area, Colony, Landmark"
                    className="w-full rounded-xl border border-[#DFCFC1] bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinCodeInput}
                      onChange={(e) => handlePinCodeTyping(e.target.value)}
                      placeholder="6-Digit PIN"
                      className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2.5 text-base sm:text-sm font-semibold focus:border-[#5B1924] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      placeholder="City"
                      className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={stateInput}
                      onChange={(e) => setStateInput(e.target.value)}
                      placeholder="State"
                      className="rounded-xl border border-[#DFCFC1] bg-white px-3 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="10-Digit Mobile Number *"
                    className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-3 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={pinInput}
                    onChange={(e) =>
                      setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="4-Digit Profile PIN *"
                    className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-3 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-[#6E5C60]">
                  Tip: Placed a guest order before setting a PIN? Enter the{" "}
                  <strong>last 4 digits of your phone number</strong> as your
                  initial PIN!
                </p>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs font-semibold text-red-600">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto rounded-full bg-[#5B1924] text-[#FAF3EC] px-7 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#44111A] transition shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Syncing Profile...</span>
                </>
              ) : (
                <span>
                  {authMode === "register"
                    ? "Save My Profile & Address"
                    : "Sign In to My Profile"}
                </span>
              )}
            </button>
          </form>
        </div>
      ) : (
        /* SIGNED-IN CUSTOMER PERSONAL PROFILE HEADER + SAVED ADDRESS CARD */
        <div className="rounded-3xl bg-white/96 border border-[#E7D7C9] p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-[#5B1924] to-[#8D2A32] text-[#FAF3EC] flex items-center justify-center font-serif-editorial text-2xl font-bold shadow-md shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#1F191B] leading-none">
                    {profile.customerName}
                  </h1>
                  <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                    ✓ Synced
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#6B5A5E] mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#7D2938]" /> {profile.phone}
                  </span>
                  {profile.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3 h-3 text-[#7D2938]" />{" "}
                      {profile.email}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF2F4] border border-[#E5C2C9] px-4 py-2 text-xs font-bold text-[#5B1924] hover:bg-[#F4D6DA] transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editing ? "Cancel" : "Edit Profile"}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2D2C4] px-3.5 py-2 text-xs font-semibold text-[#5E4D51] hover:border-[#5B1924] transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <Check className="w-4 h-4" /> {savedNotice}
            </div>
          )}

          {editing ? (
            <form
              onSubmit={handleSaveProfileEdits}
              className="pt-3 border-t border-[#EFE3D7] space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Full Name *"
                  className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm"
                />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Email ID"
                  className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm"
                />
              </div>

              <input
                type="text"
                value={addr1Input}
                onChange={(e) => setAddr1Input(e.target.value)}
                placeholder="Flat / House No., Floor, Building Name"
                className="w-full rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm"
              />
              <input
                type="text"
                value={addr2Input}
                onChange={(e) => setAddr2Input(e.target.value)}
                placeholder="Street, Area, Landmark"
                className="w-full rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm"
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCodeInput}
                  onChange={(e) => handlePinCodeTyping(e.target.value)}
                  placeholder="6-Digit PIN"
                  className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3 py-2.5 text-base sm:text-sm font-semibold"
                />
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3 py-2.5 text-base sm:text-sm"
                />
                <input
                  type="text"
                  value={stateInput}
                  onChange={(e) => setStateInput(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPinOptional}
                onChange={(e) =>
                  setNewPinOptional(
                    e.target.value.replace(/\D/g, "").slice(0, 4)
                  )
                }
                placeholder="Change 4-Digit Security PIN (leave blank to keep current)"
                className="w-full sm:w-80 rounded-xl border border-[#DFCFC1] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-xs"
              />

              {errorMsg && (
                <p className="text-xs font-semibold text-red-600">{errorMsg}</p>
              )}

              <div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  {submitting ? "Saving..." : "Save Profile & Address"}
                </button>
              </div>
            </form>
          ) : (
            /* Saved Delivery Address Display Box */
            <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Saved Delivery Address
                  </span>
                  <span className="rounded-md bg-white border border-[#E5D5C7] px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    Auto-fills Checkout
                  </span>
                </div>
                {profile.addressLine1 || profile.pinCode ? (
                  <p className="text-xs sm:text-sm font-semibold text-[#1F191B]">
                    {[
                      profile.addressLine1,
                      profile.addressLine2,
                      profile.city,
                      profile.state,
                      profile.pinCode ? `- ${profile.pinCode}` : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                ) : (
                  <p className="text-xs text-[#6B5A5E]">
                    No delivery address saved yet — tap{" "}
                    <strong>Edit Profile</strong> to save your doorstep address.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setEditing(true)}
                className="self-start sm:self-center shrink-0 text-xs font-bold text-[#5B1924] underline"
              >
                {profile.addressLine1 ? "Update Address" : "+ Add Address"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
          2. SAVED WISHLIST MAGAZINES (❤️ FAVORITES)
         ================================================================= */}
      <div className="rounded-3xl bg-white/96 border border-[#E7D7C9] p-5 sm:p-6 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1F191B] flex items-center gap-1.5">
            <Heart className="w-4 h-4 fill-[#8D2A32] text-[#8D2A32]" />
            Saved Wishlist ({wishlistedDesigns.length})
          </h2>
          <span className="text-[11px] text-[#6E5C60]">
            Tap ♡ on any magazine to save
          </span>
        </div>

        {wishlistedDesigns.length === 0 ? (
          <p className="text-xs text-[#6B5A5E] bg-[#FAF6F0] rounded-2xl p-4 border border-[#EAE0D4]">
            Your wishlist is empty — tap the heart icon on any magazine in the{" "}
            <strong>Shop</strong> tab to save your favorite editions here!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {wishlistedDesigns.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl bg-[#FAF6F1] border border-[#E7D8CA] p-3 flex items-center justify-between gap-3"
              >
                <div
                  onClick={() => onOpenProduct(d.id)}
                  className="flex items-center gap-3 min-w-0 cursor-pointer"
                >
                  <div className="h-16 w-12 rounded-lg overflow-hidden border border-black/10 shrink-0 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={d.coverImage}
                      alt={d.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase text-[#7D2938]">
                      {d.category}
                    </span>
                    <p className="font-serif-editorial text-lg font-semibold text-[#1F191B] truncate">
                      {d.title}
                    </p>
                    <p className="text-xs font-bold text-[#5B1924]">
                      From ₹{d.startingPrice.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCustomizeProduct(d.id)}
                    className="rounded-xl bg-[#5B1924] text-[#FAF3EC] px-3 py-1.5 text-[11px] font-bold"
                  >
                    Customize
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(d.id)}
                    className="p-1.5 rounded-xl bg-white border border-[#E2D2C4] text-[#7D2938] hover:bg-red-50"
                    title="Remove from wishlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =================================================================
          3. YOUR SYNCED ACCOUNT ORDERS (WHEN SIGNED IN)
         ================================================================= */}
      {profile && (
        <div className="rounded-3xl bg-white/96 border border-[#E7D7C9] p-5 sm:p-6 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F191B] flex items-center gap-1.5">
              <Package className="w-4 h-4 text-[#5B1924]" />
              Your Orders ({profileOrders.length})
            </h2>
          </div>

          {profileOrders.length === 0 ? (
            <p className="text-xs text-[#6B5A5E] bg-[#FAF6F0] rounded-2xl p-4 border border-[#EAE0D4]">
              No orders linked to <strong>{profile.phone}</strong> yet. When you
              place an order, your live 3D draft proof and courier tracking will
              appear right here!
            </p>
          ) : (
            <div className="space-y-2.5">
              {profileOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-[#FAF6F1] border border-[#E7D8CA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {ord.coverImage && (
                      <div className="h-14 w-11 rounded-lg overflow-hidden border border-[#DFCEC0] bg-white shrink-0">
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
                      <p className="text-xs text-[#615054] truncate">
                        {ord.packageName} • ₹
                        {ord.finalTotal.toLocaleString("en-IN")}
                        {ord.courierName && ord.trackingNumber
                          ? ` • ${ord.courierName}: ${ord.trackingNumber}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                    <Link
                      href={`/order/${ord.id}`}
                      className="rounded-xl bg-[#5B1924] text-[#FAF3EC] px-3.5 py-2 text-[11px] font-bold text-center"
                    >
                      Track &amp; 3D Proof →
                    </Link>
                    <Link
                      href={`/wish/${ord.id}`}
                      className="rounded-xl bg-white border border-[#DECBC0] text-[#5B1924] px-3 py-2 text-[11px] font-bold text-center flex items-center justify-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Group Wish</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =================================================================
          4. APP HELP, CUSTOMER SUPPORT & OFFICIAL POLICIES MENU
         ================================================================= */}
      <div className="rounded-3xl bg-white/96 border border-[#E7D7C9] overflow-hidden shadow-sm divide-y divide-[#EFE4D8]">
        <div className="px-5 py-3.5 bg-[#FAF6F0]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D2938]">
            Support &amp; Official Policies
          </p>
        </div>

        {[
          {
            href: "/contact",
            label: "Customer Support & Contact Us",
            sub: "Email desk, working hours & studio dispatch info",
            icon: Mail,
          },
          {
            href: "/shipping-policy",
            label: "Shipping & Delivery Policy",
            sub: "₹79 PAN-India shipping (Free on bulk) • 10–15 days delivery",
            icon: Truck,
          },
          {
            href: "/refund-policy",
            label: "Refund & Cancellation Policy",
            sub: "Custom keepsake cancellation, transit damage & 5–7 day refunds",
            icon: RefreshCcw,
          },
          {
            href: "/privacy",
            label: "Privacy Policy",
            sub: "100% Private Vault pledge & personal photo protection",
            icon: ShieldCheck,
          },
          {
            href: "/terms",
            label: "Terms & Conditions",
            sub: "Bespoke magazine proofing & ordering agreement",
            icon: FileText,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAF6F1] transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 rounded-xl bg-[#FAF1F2] text-[#5B1924] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#1F191B] truncate">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#6E5C60] truncate">
                    {item.sub}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8B787C] shrink-0" />
            </Link>
          );
        })}

        <a
          href={`https://www.instagram.com/${instagramHandle}/`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAF6F1] transition"
        >
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-xl bg-[#5B1924] text-white flex items-center justify-center shrink-0 text-xs font-bold">
              IG
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#1F191B]">
                Chat on Instagram (@{instagramHandle})
              </p>
              <p className="text-[11px] text-[#6E5C60]">
                Direct message our design studio
              </p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-[#5B1924] shrink-0" />
        </a>
      </div>
    </div>
  );
}

const PersonalProfileTab = React.memo(PersonalProfileTabInner);
export default PersonalProfileTab;
