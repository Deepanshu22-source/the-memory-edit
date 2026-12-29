"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, Quote, Sparkles, Star } from "lucide-react";
import { MagazineDesign, Testimonial } from "@/types/store";

interface ReviewsSectionProps {
  testimonials: Testimonial[];
  designs: MagazineDesign[];
}

function ReviewsSectionInner({
  testimonials,
  designs,
}: ReviewsSectionProps) {
  if (!testimonials || testimonials.length === 0) return null;

  return (
    <section
      id="reviews"
      className="scroll-mt-24 relative z-10 py-6 sm:py-20 px-4 sm:px-8 max-w-7xl mx-auto"
    >
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
          <Sparkles className="w-3.5 h-3.5" /> Reader Love &amp; Unboxing Notes
        </span>
        <h2 className="font-serif-editorial mt-2 text-2xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
          Stories That Made{" "}
          <span className="italic text-[#7D2938]">Happy Tears</span>
        </h2>
        <p className="mt-1 text-xs sm:text-base text-[#5C4C50]">
          Real reactions from families, best friends, and couples across India.
        </p>
      </div>

      {/* Horizontal Swipeable Cards on Mobile / 3-Col Grid on Desktop */}
      <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-7 overflow-x-auto md:overflow-visible snap-x snap-mandatory pt-3 pb-3 md:py-0 -mx-4 px-4 md:mx-0 md:px-0 no-scrollbar">
        {testimonials.map((rev, idx) => (
          <motion.div
            key={rev.id}
            whileHover={{ y: -8, rotateZ: idx % 2 === 0 ? -0.6 : 0.6 }}
            transition={{ type: "spring", stiffness: 190, damping: 18 }}
            className="relative shrink-0 w-[82vw] max-w-[310px] md:w-auto md:max-w-none snap-center rounded-3xl bg-white/92 border border-[#E8D8CA] p-5 sm:p-7 shadow-[0_14px_38px_rgba(31,25,27,0.06)] flex flex-col justify-between"
          >
            <div className="washi-tape absolute -top-2.5 left-8 w-16 h-3.5 -rotate-2" />

            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 text-[#B45309]">
                  {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]"
                    />
                  ))}
                </div>
                {rev.privateOrder && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#22191C] text-[#F4D6DA] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                    <Lock className="w-2.5 h-2.5" /> Private Vault Client
                  </span>
                )}
              </div>

              <Quote className="w-6 h-6 text-[#E4B8C0]" />

              <p className="text-xs sm:text-sm text-[#3A2D30] leading-relaxed italic">
                “{rev.quote}”
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-[#EFE3D7] flex items-end justify-between gap-3">
              <div>
                <p className="font-serif-editorial text-xl font-semibold text-[#1F191B]">
                  {rev.customerName}
                </p>
                <p className="text-[11px] text-[#7A6569]">
                  {rev.occasion} • {rev.city}
                </p>
              </div>
              <span className="font-handwritten text-base text-[#7D2938] shrink-0">
                {rev.editionTitle}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* SEO Occasion Guides Quick-Links Bar (Single scrollable row on mobile) */}
      {designs.length > 0 && (
        <div className="mt-6 sm:mt-10 pt-5 sm:pt-7 border-t border-[#E8D9CB] flex items-center sm:justify-center gap-2 overflow-x-auto sm:flex-wrap no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          <span className="shrink-0 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#7A6569] mr-1">
            Occasion Guides:
          </span>
          {designs.map((d) =>
            d.seoSlug ? (
              <Link
                key={d.id}
                href={`/editions/${d.seoSlug}`}
                className="shrink-0 rounded-full bg-white/85 border border-[#E4D3C5] px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[#4E3E42] hover:border-[#5B1924] hover:text-[#5B1924] transition"
              >
                {d.category} Edition →
              </Link>
            ) : null
          )}
        </div>
      )}
    </section>
  );
}

const ReviewsSection = React.memo(ReviewsSectionInner);
export default ReviewsSection;
