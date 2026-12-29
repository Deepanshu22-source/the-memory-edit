"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  LayoutGrid,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { MagazineDesign } from "@/types/store";
import Magazine3DFlipbook from "./Magazine3DFlipbook";

interface Designs3DGalleryProps {
  designs: MagazineDesign[];
  onSelectForCustomize: (design: MagazineDesign) => void;
}

function Designs3DGalleryInner({
  designs,
  onSelectForCustomize,
}: Designs3DGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [viewMode, setViewMode] = useState<"coverflow" | "shelf">("coverflow");
  const [activeIndex, setActiveIndex] = useState(0);
  const [readerDesign, setReaderDesign] = useState<MagazineDesign | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(designs.map((d) => d.category)));
    return ["All", ...unique];
  }, [designs]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return designs;
    return designs.filter((d) => d.category === selectedCategory);
  }, [designs, selectedCategory]);

  const safeIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);
  const focusedDesign = filtered[safeIndex] || filtered[0];

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setActiveIndex(0);
  };

  const stepCarousel = (dir: -1 | 1) => {
    if (filtered.length <= 1) return;
    setActiveIndex(
      (prev) => (prev + dir + filtered.length) % filtered.length
    );
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 38) {
      stepCarousel(diff > 0 ? 1 : -1);
    }
    touchStartX.current = null;
  };

  if (designs.length === 0) return null;

  return (
    <section
      id="editions"
      className="scroll-mt-24 relative z-10 py-6 sm:py-20 px-4 sm:px-8 max-w-7xl mx-auto"
    >
      {/* Header + 3D View Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-6 mb-5 sm:mb-9">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
            <Sparkles className="w-3.5 h-3.5" /> Real Work • @the.memoryedit.in
          </span>
          <h2 className="font-serif-editorial mt-2 text-2xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
            Actual{" "}
            <span className="italic text-[#7D2938]">Client Editions in 3D</span>
          </h2>
          <p className="mt-1 text-xs sm:text-base text-[#5E4E52] max-w-xl">
            Swipe the 3D rack and tap any printed keepsake to flip through its
            actual photographed pages.
          </p>
        </div>

        <div className="inline-flex self-start md:self-auto rounded-full bg-white/90 border border-[#E6D7C9] p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode("coverflow")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold transition ${
              viewMode === "coverflow"
                ? "bg-[#5B1924] text-[#FAF3EC] shadow"
                : "text-[#544347] hover:text-[#1F191B]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> 3D Coverflow
          </button>
          <button
            type="button"
            onClick={() => setViewMode("shelf")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold transition ${
              viewMode === "shelf"
                ? "bg-[#5B1924] text-[#FAF3EC] shadow"
                : "text-[#544347] hover:text-[#1F191B]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> 3D Shelf
          </button>
        </div>
      </div>

      {/* Category Filter Pills (Horizontally scrollable on mobile without wrapping mess) */}
      <div className="flex items-center gap-2 mb-7 sm:mb-10 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition ${
              selectedCategory === cat
                ? "bg-[#1F191B] text-[#FAF5EF] shadow-md"
                : "bg-white/85 text-[#4F3F43] border border-[#E6D7C9] hover:border-[#C59BA4]"
            }`}
          >
            {cat === "All" ? "All Real Editions" : cat}
          </button>
        ))}
      </div>

      {/* MODE A: 3D SPATIAL COVERFLOW STAGE */}
      {viewMode === "coverflow" && focusedDesign && (
        <div className="rounded-3xl bg-gradient-to-b from-white/90 via-[#FAF2EA]/95 to-[#F3E7DB]/95 border border-[#E8D8CA] p-4 sm:p-10 shadow-[0_24px_70px_rgba(31,25,27,0.08)] backdrop-blur-md">
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="perspective-stage relative h-[315px] sm:h-[445px] flex items-center justify-center overflow-hidden"
          >
            <div className="pointer-events-none absolute bottom-4 w-[240px] sm:w-[540px] h-12 rounded-full bg-gradient-to-r from-transparent via-[#7D2938]/15 to-transparent blur-xl" />

            {filtered.map((design, idx) => {
              const offset = idx - safeIndex;
              const absOffset = Math.abs(offset);
              if (absOffset > 2) return null;

              const spreadStep = isMobile ? 115 : 220;
              const translateX = offset * spreadStep;
              const translateZ = offset === 0 ? (isMobile ? 45 : 75) : -absOffset * (isMobile ? 80 : 95);
              const rotateY = offset === 0 ? -10 : offset < 0 ? 34 : -34;
              const opacity = offset === 0 ? 1 : absOffset === 1 ? (isMobile ? 0.65 : 0.8) : 0.35;

              return (
                <motion.div
                  key={design.id}
                  onClick={() =>
                    offset === 0
                      ? setReaderDesign(design)
                      : setActiveIndex(idx)
                  }
                  animate={{
                    x: translateX,
                    z: translateZ,
                    rotateY,
                    rotateX: offset === 0 ? 4 : 2,
                    scale: offset === 0 ? 1 : isMobile ? 0.82 : 0.86,
                    opacity,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 120,
                    damping: 19,
                  }}
                  style={{
                    transformStyle: "preserve-3d",
                    zIndex: 20 - absOffset * 5,
                  }}
                  className="preserve-3d absolute w-[188px] h-[264px] sm:w-[270px] sm:h-[375px] cursor-pointer group"
                >
                  {/* 3D Left Spine */}
                  <div
                    style={{
                      width: isMobile ? "14px" : "18px",
                      backgroundColor: design.spineColor || design.coverBg,
                      transform: `translateX(${isMobile ? "-7px" : "-9px"}) rotateY(-90deg)`,
                    }}
                    className="absolute top-0 left-0 h-full origin-center rounded-l-sm border-r border-white/15"
                  />

                  {/* 3D Right Paper Block Edge */}
                  <div
                    style={{
                      width: isMobile ? "13px" : "16px",
                      transform: `translateX(${isMobile ? "6px" : "8px"}) rotateY(90deg)`,
                    }}
                    className="paper-block-edges absolute top-1 right-0 h-[calc(100%-8px)] origin-center"
                  />

                  {/* Magazine Cover Card */}
                  {design.fullBleedCover ? (
                    <div
                      style={{ backgroundColor: design.coverBg }}
                      className="relative w-full h-full rounded-r-xl rounded-l-[3px] shadow-[0_22px_48px_rgba(25,14,18,0.36)] border border-white/25 overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={design.coverImage}
                        alt={design.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                      />
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/35 via-white/20 to-transparent" />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                      {design.badge && (
                        <span className="absolute top-2.5 left-2.5 rounded-full bg-white/92 text-[#1F191B] px-2 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider shadow max-w-[85%] truncate">
                          {design.badge}
                        </span>
                      )}

                      <div className="absolute inset-x-2.5 sm:inset-x-3.5 bottom-2.5 flex items-center justify-between text-[9px] sm:text-[10px] text-white">
                        <span className="font-semibold">
                          ₹{design.startingPrice.toLocaleString("en-IN")}
                        </span>
                        <span className="rounded-full bg-white/20 backdrop-blur-md px-2 py-0.5 font-semibold">
                          {offset === 0 ? "Flip 3D →" : "Tap"}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: design.coverBg,
                        color: design.accentColor,
                      }}
                      className="relative w-full h-full rounded-r-xl rounded-l-[3px] p-3.5 sm:p-5 flex flex-col justify-between shadow-[0_22px_48px_rgba(25,14,18,0.34)] border border-white/20 overflow-hidden"
                    >
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/30 via-white/15 to-transparent" />
                      {design.badge && (
                        <span className="self-start rounded-full bg-white/90 text-[#1F191B] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider shadow-sm">
                          {design.badge}
                        </span>
                      )}
                      <div className="mt-1">
                        <p className="text-[7px] sm:text-[8px] tracking-[0.22em] uppercase opacity-75">
                          THE MEMORY EDIT
                        </p>
                        <h3 className="font-serif-editorial text-lg sm:text-2xl font-semibold uppercase leading-tight mt-0.5">
                          {design.title}
                        </h3>
                      </div>
                      <div className="relative my-1.5 flex-1 rounded-md overflow-hidden border border-current/20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={design.coverImage}
                          alt={design.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[9px] sm:text-[10px] pt-1 border-t border-current/20">
                        <span>₹{design.startingPrice.toLocaleString("en-IN")}</span>
                        <span className="font-semibold">Flip 3D →</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}

            {/* Desktop side arrows */}
            {filtered.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepCarousel(-1)}
                  className="hidden sm:flex absolute left-4 z-30 h-11 w-11 rounded-full bg-white/90 border border-[#E5D5C7] text-[#1F191B] shadow-lg items-center justify-center hover:bg-[#5B1924] hover:text-white transition"
                  aria-label="Previous edition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepCarousel(1)}
                  className="hidden sm:flex absolute right-4 z-30 h-11 w-11 rounded-full bg-white/90 border border-[#E5D5C7] text-[#1F191B] shadow-lg items-center justify-center hover:bg-[#5B1924] hover:text-white transition"
                  aria-label="Next edition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Carousel Controls Bar (Zero overlap with magazine cover!) */}
          {filtered.length > 1 && (
            <div className="flex sm:hidden items-center justify-center gap-3 mt-1 mb-3">
              <button
                type="button"
                onClick={() => stepCarousel(-1)}
                className="h-9 w-9 rounded-full bg-white border border-[#E5D5C7] text-[#1F191B] shadow-sm flex items-center justify-center active:bg-[#5B1924] active:text-white"
                aria-label="Previous edition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5">
                {filtered.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === safeIndex
                        ? "w-6 bg-[#5B1924]"
                        : "w-2 bg-[#D6C3B7]"
                    }`}
                    aria-label={`Edition ${i + 1}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => stepCarousel(1)}
                className="h-9 w-9 rounded-full bg-white border border-[#E5D5C7] text-[#1F191B] shadow-sm flex items-center justify-center active:bg-[#5B1924] active:text-white"
                aria-label="Next edition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Focused Edition Details Bar */}
          <div className="mt-3 sm:mt-6 pt-3.5 sm:pt-6 border-t border-[#E6D7C8] flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F4D6DA] px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#5B1924]">
                  {focusedDesign.category}
                </span>
                <span className="text-[11px] sm:text-xs text-[#6E5C60]">
                  {focusedDesign.recommendedPages} Pages • From{" "}
                  <strong className="text-[#1F191B]">
                    ₹{focusedDesign.startingPrice.toLocaleString("en-IN")}
                  </strong>
                </span>
                {focusedDesign.instagramUrl && (
                  <a
                    href={focusedDesign.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#7D2938] hover:underline"
                  >
                    IG Post <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <h3 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#1F191B] mt-1">
                {focusedDesign.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#58484C] mt-1 leading-relaxed line-clamp-2 sm:line-clamp-none">
                {focusedDesign.description}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setReaderDesign(focusedDesign)}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-white border border-[#D8C2B4] px-3.5 sm:px-5 py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#261C1F] hover:border-[#5B1924] transition shadow-sm"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#7D2938] shrink-0" />
                <span>Flip 3D</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectForCustomize(focusedDesign)}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#5B1924] px-3.5 sm:px-6 py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#FAF3EC] hover:bg-[#45111A] transition shadow-md"
              >
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span>Customize</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE B: 3D TILT STUDIO SHELF GRID (2-column on mobile!) */}
      {viewMode === "shelf" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-8">
          {filtered.map((design) => (
            <div
              key={design.id}
              className="perspective-card group rounded-2xl sm:rounded-3xl bg-white/90 border border-[#EADCD0] p-3 sm:p-5 flex flex-col justify-between shadow-[0_14px_38px_rgba(31,25,27,0.06)] transition-all duration-500"
            >
              <div
                onClick={() => setReaderDesign(design)}
                className="relative mx-auto my-1 sm:my-2 w-[132px] h-[184px] sm:w-[195px] sm:h-[270px] cursor-pointer preserve-3d transition-transform duration-500 group-hover:[transform:rotateY(-16deg)_rotateX(5deg)] [transform:rotateY(-8deg)_rotateX(3deg)]"
              >
                <div
                  style={{
                    width: "12px",
                    backgroundColor: design.spineColor || design.coverBg,
                    transform: "translateX(-6px) rotateY(-90deg)",
                  }}
                  className="absolute top-0 left-0 h-full origin-center rounded-l-sm"
                />
                <div
                  style={{
                    width: "11px",
                    transform: "translateX(5px) rotateY(90deg)",
                  }}
                  className="paper-block-edges absolute top-1 right-0 h-[calc(100%-8px)] origin-center"
                />
                {design.fullBleedCover ? (
                  <div className="w-full h-full rounded-r-lg shadow-xl border border-white/20 overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={design.coverImage}
                      alt={design.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/35 via-white/15 to-transparent" />
                  </div>
                ) : (
                  <div
                    style={{
                      backgroundColor: design.coverBg,
                      color: design.accentColor,
                    }}
                    className="w-full h-full rounded-r-lg p-2.5 sm:p-3.5 flex flex-col justify-between shadow-xl border border-white/15 overflow-hidden"
                  >
                    <p className="font-serif-editorial text-sm sm:text-lg font-semibold uppercase leading-tight">
                      {design.title}
                    </p>
                    <div className="my-1.5 flex-1 rounded overflow-hidden border border-current/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={design.coverImage}
                        alt={design.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-2.5 sm:mt-4">
                <div className="flex items-center justify-between text-[10px] sm:text-xs text-[#7A6468]">
                  <span className="font-semibold text-[#7D2938] truncate pr-1">
                    {design.category}
                  </span>
                  <span className="shrink-0">
                    ₹{design.startingPrice.toLocaleString("en-IN")}
                  </span>
                </div>
                <h3 className="font-serif-editorial text-lg sm:text-2xl font-semibold text-[#1F191B] mt-0.5 leading-tight line-clamp-1">
                  {design.title}
                </h3>

                <div className="mt-2.5 sm:mt-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setReaderDesign(design)}
                    className="rounded-full border border-[#DEC9BC] py-1.5 sm:py-2 text-[10px] sm:text-[11px] font-semibold text-[#2A1E21] hover:border-[#5B1924] transition"
                  >
                    Flip 3D Pages
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectForCustomize(design)}
                    className="rounded-full bg-[#5B1924] py-1.5 sm:py-2 text-[10px] sm:text-[11px] font-semibold text-[#FAF3EC] hover:bg-[#45111A] transition"
                  >
                    Customize
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FULL-SCREEN 3D FLIPBOOK READER MODAL */}
      <AnimatePresence>
        {readerDesign && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1114]/80 backdrop-blur-md p-2.5 sm:p-4 overflow-y-auto overflow-x-hidden"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              className="relative w-full max-w-4xl rounded-2xl sm:rounded-3xl bg-[#FAF5EF] border border-[#E7D6C8] p-4 sm:p-8 shadow-2xl my-auto overflow-x-hidden"
            >
              <div className="flex items-start justify-between gap-3 mb-2 sm:mb-4">
                <div className="min-w-0">
                  <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7D2938] block truncate">
                    Real Printed Spreads • {readerDesign.category}
                  </span>
                  <h3 className="font-serif-editorial text-xl sm:text-3xl font-semibold text-[#1F191B] truncate">
                    {readerDesign.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReaderDesign(null)}
                  className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-full bg-white border border-[#E2D2C4] flex items-center justify-center text-[#3A2B2E] hover:bg-[#F4D6DA] transition"
                  aria-label="Close 3D reader"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <Magazine3DFlipbook design={readerDesign} />

              <div className="mt-4 sm:mt-6 pt-3.5 sm:pt-4 border-t border-[#E6D8CB] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="text-[11px] sm:text-xs text-[#615054]">
                  Photographed from an actual printed edition — yours is
                  designed around your own photos &amp; words.
                  {readerDesign.instagramUrl && (
                    <>
                      {" "}
                      <a
                        href={readerDesign.instagramUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#5B1924] underline"
                      >
                        View on Instagram ↗
                      </a>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = readerDesign;
                    setReaderDesign(null);
                    onSelectForCustomize(chosen);
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#5B1924] px-6 py-3 sm:py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF3EC] hover:bg-[#431019] transition shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Personalize Similar Issue
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

const Designs3DGallery = React.memo(Designs3DGalleryInner);
export default Designs3DGallery;
