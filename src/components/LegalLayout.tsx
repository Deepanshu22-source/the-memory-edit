import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Mail,
  RefreshCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import TmeSeal from "./TmeSeal";

interface LegalLayoutProps {
  activePath:
    | "/terms"
    | "/privacy"
    | "/refund-policy"
    | "/shipping-policy"
    | "/contact";
  badge: string;
  title: string;
  lastUpdated: string;
  brandName: string;
  instagramHandle: string;
  supportEmail: string;
  children: React.ReactNode;
}

const LEGAL_TABS = [
  { href: "/terms", label: "Terms & Conditions", icon: FileText },
  { href: "/privacy", label: "Privacy Policy", icon: ShieldCheck },
  { href: "/refund-policy", label: "Refund & Cancellation", icon: RefreshCcw },
  { href: "/shipping-policy", label: "Shipping & Delivery", icon: Truck },
  { href: "/contact", label: "Contact Us", icon: Mail },
] as const;

export default function LegalLayout({
  activePath,
  badge,
  title,
  lastUpdated,
  brandName,
  instagramHandle,
  supportEmail,
  children,
}: LegalLayoutProps) {
  return (
    <div className="min-h-screen bg-[#FAF5EF] text-[#1F191B] paper-grain pb-16">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#E7D8CA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <TmeSeal size={34} variant="blush" />
            <div className="min-w-0">
              <p className="font-serif-editorial text-xl font-semibold leading-none truncate">
                {brandName}
              </p>
              <p className="text-[10px] uppercase tracking-widest text-[#7D2938] mt-0.5">
                Official Store Policies
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF2F4] border border-[#E5C2C9] px-3.5 py-1.5 text-xs font-bold text-[#5B1924] hover:bg-[#F4D6DA] transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Shop</span>
          </Link>
        </div>

        {/* Policy Navigation Strip */}
        <div className="border-t border-[#EFE3D7] bg-[#FAF4EC]/90">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {LEGAL_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activePath === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#5B1924] text-[#FAF3EC] shadow-sm"
                      : "bg-white border border-[#E5D5C7] text-[#4E3E42] hover:border-[#5B1924]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Policy Document Body */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <article className="rounded-3xl bg-white/96 border border-[#E7D7C9] p-5 sm:p-10 shadow-[0_14px_40px_rgba(31,25,27,0.05)] space-y-6">
          <div className="border-b border-[#EFE3D7] pb-5 space-y-2">
            <span className="inline-block rounded-full bg-[#FAF1F2] border border-[#E5C2C9] px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#5B1924]">
              {badge}
            </span>
            <h1 className="font-serif-editorial text-3xl sm:text-5xl font-semibold text-[#1F191B] leading-tight">
              {title}
            </h1>
            <p className="text-xs text-[#7A666A]">
              Effective &amp; Last Updated: <strong>{lastUpdated}</strong> •{" "}
              {brandName} (@{instagramHandle})
            </p>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-[#3D2E32] leading-relaxed">
            {children}
          </div>

          {/* Compliance Footer Contact Box */}
          <div className="pt-5 border-t border-[#EFE3D7] rounded-2xl bg-[#FAF6F0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-bold text-[#1F191B]">
                Questions regarding this policy?
              </p>
              <p className="text-[#615054] mt-0.5">
                Reach out to us at{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-bold text-[#5B1924] underline"
                >
                  {supportEmail}
                </a>{" "}
                or via Instagram DM at{" "}
                <a
                  href={`https://www.instagram.com/${instagramHandle}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#5B1924] underline"
                >
                  @{instagramHandle}
                </a>
                .
              </p>
            </div>

            <Link
              href="/contact"
              className="shrink-0 rounded-full bg-[#5B1924] text-[#FAF3EC] px-4 py-2 text-xs font-bold text-center"
            >
              Contact Support →
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
