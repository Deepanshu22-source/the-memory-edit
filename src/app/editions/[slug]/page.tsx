import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Sparkles,
  Truck,
  Wand2,
} from "lucide-react";
import { readStore } from "@/lib/store";
import TmeSeal from "@/components/TmeSeal";
import Magazine3DFlipbook from "@/components/Magazine3DFlipbook";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await readStore({ includeOrders: false });
  const design = store.designs.find(
    (d) => d.active && (d.seoSlug === slug || d.id === slug)
  );

  if (!design) {
    return { title: "Custom Keepsake Edition" };
  }

  const pageTitle = `${design.title} — Custom ${design.category} Magazine Gift in India`;
  return {
    title: pageTitle,
    description: `${design.description} Starts at ₹${design.startingPrice}. Interactive 3D digital proof before printing & kraft-sealed pan-India doorstep delivery.`,
    alternates: {
      canonical: `https://the-memory-edit.vercel.app/editions/${
        design.seoSlug || design.id
      }`,
    },
    openGraph: {
      title: pageTitle,
      description: design.description,
      images: [{ url: design.coverImage }],
    },
  };
}

export default async function EditionSeoLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await readStore({ includeOrders: false });
  const design = store.designs.find(
    (d) => d.active && (d.seoSlug === slug || d.id === slug)
  );

  if (!design) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${design.title} — Personalized ${design.category} Printed Magazine`,
    description: design.description,
    image: `https://the-memory-edit.vercel.app${design.coverImage}`,
    brand: {
      "@type": "Brand",
      name: store.settings.brandName,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: design.startingPrice,
      availability: "https://schema.org/InStock",
      url: `https://the-memory-edit.vercel.app/editions/${
        design.seoSlug || design.id
      }`,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "5.0",
      reviewCount: String(Math.max(3, store.testimonials.length)),
    },
  };

  return (
    <div className="min-h-screen bg-[#FAF5EF] text-[#1F191B] pb-20 paper-grain">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-40 bg-white/88 backdrop-blur-xl border-b border-[#E7D8CA] px-4 sm:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <TmeSeal size={38} variant="blush" />
            <div>
              <p className="font-serif-editorial text-xl font-semibold leading-none">
                {store.settings.brandName}
              </p>
              <p className="text-[10px] text-[#7D2938] font-semibold">
                {design.category} Keepsake Guide
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DECBC0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4B3B3E]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Editions
            </Link>
            <Link
              href="/#studio"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-white px-4 py-1.5 text-xs font-semibold uppercase tracking-wider"
            >
              Customize Yours
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-10 space-y-16">
        {/* Hero Split with Live 3D Flipbook */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/75 border border-[#E4B8C0] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
              <Sparkles className="w-3.5 h-3.5" /> Custom {design.category}{" "}
              Printed Gift • Pan-India
            </span>

            <h1 className="font-serif-editorial text-4xl sm:text-5xl font-semibold leading-tight">
              {design.title}
            </h1>

            <p className="font-handwritten text-2xl text-[#7D2938]">
              “{design.tagline}”
            </p>

            <p className="text-sm sm:text-base text-[#56464A] leading-relaxed">
              {design.description}
            </p>

            <div className="rounded-2xl bg-white/90 border border-[#E7D8CA] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#5E4D51]">
                  Starting Package Price
                </span>
                <span className="font-serif-editorial text-2xl font-bold text-[#5B1924]">
                  ₹{design.startingPrice.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 pt-2 border-t border-[#EFE3D7] text-[#4E3E42]">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#7D2938]" />{" "}
                  {design.recommendedPages}+ Custom Pages
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-[#7D2938]" /> Free Private
                  Vault Option
                </span>
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-[#7D2938]" /> Kraft-Sealed
                  Delivery
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/#studio"
                className="inline-flex items-center gap-2 rounded-full bg-[#5B1924] text-[#FAF3EC] px-7 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider hover:bg-[#431019] shadow-lg"
              >
                <Wand2 className="w-4 h-4" /> Customize in 3D Studio{" "}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col items-center">
            <Magazine3DFlipbook design={design} showOrbitBadges />
          </div>
        </div>

        {/* Inside Spread Breakdown for SEO & Clarity */}
        <section className="space-y-6">
          <h2 className="font-serif-editorial text-3xl font-semibold">
            What We Craft Inside Your{" "}
            <span className="italic text-[#7D2938]">{design.title}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {design.spreads.map((sp) => (
              <div
                key={sp.id}
                className="rounded-3xl bg-white border border-[#E7D8CA] p-5 flex gap-4 items-start shadow-sm"
              >
                {sp.rightImage || sp.leftImage ? (
                  <div className="w-24 h-32 rounded-xl overflow-hidden shrink-0 border border-[#E5D6C7]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sp.rightImage || sp.leftImage}
                      alt={sp.heading}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : null}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#7D2938]">
                    {sp.pageLabel}
                  </p>
                  <h3 className="font-serif-editorial text-xl font-semibold mt-0.5">
                    {sp.heading}
                  </h3>
                  <p className="font-handwritten text-base text-[#7D2938]">
                    {sp.handwrittenNote}
                  </p>
                  <p className="text-xs text-[#5E4D51] mt-1 leading-relaxed">
                    {sp.storyExcerpt}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="rounded-3xl bg-white border border-[#E7D8CA] p-6 sm:p-9 space-y-5">
          <h2 className="font-serif-editorial text-3xl font-semibold">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm">
            <div>
              <h3 className="font-semibold text-[#1F191B] mb-1">
                How do I share my photos &amp; letters?
              </h3>
              <p className="text-[#5E4D51] leading-relaxed">
                Upload photos directly from your phone gallery in our 3D Studio
                (no Google Drive required!), plus share a secret group-wish link
                with friends &amp; family.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#1F191B] mb-1">
                Can I preview my magazine before it’s printed?
              </h3>
              <p className="text-[#5E4D51] leading-relaxed">
                Yes! Every order includes an interactive 3D digital proof link
                where you can flip through your draft and request font, photo,
                or text tweaks before printing.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#1F191B] mb-1">
                Will my personal photos stay confidential?
              </h3>
              <p className="text-[#5E4D51] leading-relaxed">
                100%. Enable our free <strong>Private Vault</strong> pledge on
                any order and we will never share a single spread or reel on
                social media.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
