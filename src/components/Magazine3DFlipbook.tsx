"use client";

import React, { useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
  Music,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MagazineDesign, MagazineSpread } from "@/types/store";
import {
  playMemoryChime,
  playPaperFlipSound,
  stopMemoryChime,
} from "@/lib/soundEffects";
import TmeSeal from "./TmeSeal";

interface Magazine3DFlipbookProps {
  design: MagazineDesign;
  customTitle?: string;
  customSubtitle?: string;
  overrideCoverBg?: string;
  pageCount?: number;
  compact?: boolean;
  showOrbitBadges?: boolean;
}

export default function Magazine3DFlipbook({
  design,
  customTitle,
  customSubtitle,
  overrideCoverBg,
  pageCount,
  compact = false,
  showOrbitBadges = false,
}: Magazine3DFlipbookProps) {
  const [currentSheet, setCurrentSheet] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [playingChime, setPlayingChime] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const spreads: MagazineSpread[] =
    design.spreads && design.spreads.length > 0
      ? design.spreads
      : [
          {
            id: "default-1",
            pageLabel: "SPREAD 01 • OPENING CHAPTER",
            heading: "Every Memory Deserves a Page",
            handwrittenNote: "designed exclusively around your photos & words ♡",
            storyExcerpt:
              "Each page is custom-laid out by hand — combining your favorite photographs, personal letters, inside jokes, and meaningful dates.",
            layoutStyle: "editorial",
            accentQuote: "A little magazine, a lifetime of memories.",
          },
        ];

  const totalSheets = spreads.length + 1;
  const isOpen = currentSheet > 0 && currentSheet < totalSheets;
  const isBackClosed = currentSheet === totalSheets;

  const effectiveBg = overrideCoverBg || design.coverBg || "#8D2A32";
  const hasCustomColorOverride =
    Boolean(overrideCoverBg) &&
    overrideCoverBg?.toLowerCase() !== design.coverBg.toLowerCase();
  const effectivePages = pageCount || design.recommendedPages || 20;
  const spineThickness = Math.min(
    28,
    Math.max(11, Math.round(effectivePages * 0.68))
  );

  // Smooth 3D cursor tilt physics
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseY, { stiffness: 130, damping: 20 });
  const springY = useSpring(mouseX, { stiffness: 130, damping: 20 });

  const rotateX = useTransform(springX, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(
    springY,
    [-0.5, 0.5],
    isOpen ? [-8, 8] : [-16, 15]
  );
  const glareX = useTransform(springY, [-0.5, 0.5], ["15%", "85%"]);
  const glareY = useTransform(springX, [-0.5, 0.5], ["10%", "90%"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const nextSheet = () => {
    if (soundEnabled) playPaperFlipSound();
    setCurrentSheet((prev) => (prev < totalSheets ? prev + 1 : 0));
  };

  const prevSheet = () => {
    if (soundEnabled) playPaperFlipSound();
    setCurrentSheet((prev) => (prev > 0 ? prev - 1 : 0));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) nextSheet();
      else if (currentSheet > 0) prevSheet();
    }
    touchStartX.current = null;
  };

  const toggleChime = () => {
    if (playingChime) {
      stopMemoryChime();
      setPlayingChime(false);
    } else {
      setPlayingChime(true);
      playMemoryChime(() => setPlayingChime(false));
    }
  };

  // Mobile-first dimensions:
  // Closed cover is bold & clear on phones (216x302 or 196x274 compact).
  // When opened into a 2-page spread on mobile (<640px), a wrapper scale-[0.74]
  // keeps the full 2-page spread (2 * 216 * 0.74 = 319px) 100% inside a 360px phone screen!
  const dimensions = compact
    ? "w-[196px] h-[274px] sm:w-[265px] sm:h-[365px]"
    : "w-[216px] h-[302px] sm:w-[325px] sm:h-[450px]";

  // Center the spine when open (translate-x-[50%]) and center the flipped stack when closed on back cover (translate-x-[100%])
  const horizontalShift = isOpen
    ? "translate-x-[50%]"
    : isBackClosed
    ? "translate-x-[100%]"
    : "translate-x-0";

  const mobileOpenScale = isOpen
    ? "scale-[0.74] sm:scale-100"
    : "scale-100";

  const renderLeftSpreadFace = (spread: MagazineSpread, pageNum: number) => {
    if (spread.leftImage) {
      return (
        <div
          style={{ transform: "rotateY(180deg)" }}
          className="backface-hidden absolute inset-0 rounded-l-xl overflow-hidden bg-[#FAF5EE] text-[#1F191B] p-2 sm:p-3 flex flex-col justify-between border border-[#E5D7C8] shadow-xl"
        >
          <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/18 via-black/5 to-transparent z-20" />
          <div className="flex items-center justify-between text-[7.5px] sm:text-[8.5px] tracking-[0.18em] uppercase text-[#7B6A6E] px-0.5">
            <span>REAL SPREAD</span>
            <span>0{pageNum}</span>
          </div>
          <div className="relative my-1 sm:my-1.5 flex-1 rounded-md sm:rounded-lg overflow-hidden border border-[#E4D7C8] bg-[#EFE7DC] shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={spread.leftImage}
              alt={spread.heading}
              className="h-full w-full object-cover"
            />
          </div>
          <p className="font-handwritten text-center text-xs sm:text-base text-[#5B1924] truncate px-1">
            {spread.handwrittenNote}
          </p>
        </div>
      );
    }

    return (
      <div
        style={{ transform: "rotateY(180deg)" }}
        className="backface-hidden absolute inset-0 rounded-l-xl overflow-hidden bg-[#FBF7F1] text-[#1F191B] p-3 sm:p-5 flex flex-col justify-between border border-[#E5D7C8] shadow-xl paper-grain"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/14 via-black/4 to-transparent z-20" />
        <div className="flex items-center justify-between text-[8px] sm:text-[9px] tracking-[0.2em] uppercase text-[#7B6A6E]">
          <span>THE MEMORY EDIT</span>
          <span>0{pageNum}</span>
        </div>

        <div className="relative mx-auto my-1.5 w-[88%] bg-white p-2 pb-6 shadow-[0_10px_24px_rgba(31,25,27,0.12)] -rotate-2 border border-[#EFE6DC]">
          <div className="washi-tape absolute -top-2 left-1/2 -translate-x-1/2 w-14 h-3.5 rotate-2" />
          <div className="aspect-square w-full overflow-hidden bg-[#F3EAE0]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={design.coverImage}
              alt={spread.heading}
              className="h-full w-full object-cover"
            />
          </div>
          <p className="font-handwritten absolute bottom-1 left-2 right-2 text-center text-xs sm:text-base text-[#5B1924] truncate">
            {spread.handwrittenNote}
          </p>
        </div>

        <div className="border-t border-[#E6DACB] pt-1.5">
          <p className="font-serif-editorial italic text-[11px] sm:text-sm text-[#4A3B3E] leading-snug line-clamp-2">
            “{spread.accentQuote || design.tagline}”
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center select-none w-full overflow-x-clip">
      {/* Mobile subtle tap pill above book */}
      {showOrbitBadges && (
        <div className="flex xl:hidden items-center gap-1.5 mb-1 rounded-full bg-white/90 border border-[#E9D8CE] px-3 py-1 text-[11px] font-medium text-[#5B1924] shadow-sm">
          <BookOpen className="w-3 h-3" />
          <span>Tap magazine cover to flip real 3D pages</span>
        </div>
      )}

      {/* 3D Interactive Stage */}
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="perspective-stage relative flex items-center justify-center py-3 sm:py-6 px-2 sm:px-10 w-full"
      >
        {/* Soft 3D Ground Studio Shadow */}
        <div
          className={`pointer-events-none absolute bottom-2 h-8 rounded-full bg-[#2B171D]/25 blur-2xl transition-all duration-700 ${
            isOpen ? "w-[280px] sm:w-[560px]" : "w-[190px] sm:w-[300px]"
          }`}
        />

        {/* Desktop Floating 3D Parallax Scrapbook Badges */}
        {showOrbitBadges && currentSheet === 0 && (
          <>
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
              className="hidden xl:flex items-center gap-2.5 absolute left-2 -top-4 z-30 rounded-2xl bg-[#FFFDF9]/95 border border-[#E9D8CE] px-3.5 py-2 shadow-[0_18px_38px_rgba(31,25,27,0.12)] backdrop-blur-md"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F4D5D9] text-[#5B1924]">
                <BookOpen className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className="text-[10px] font-semibold tracking-wide uppercase text-[#5B1924]">
                  Real Instagram Work
                </p>
                <p className="font-handwritten text-base leading-none text-[#3D2F33]">
                  Tap cover to flip pages ↻
                </p>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="hidden xl:flex items-center gap-2 absolute right-2 -bottom-2 z-30 rounded-2xl bg-[#FFFDF9]/95 border border-[#E9D8CE] px-3.5 py-2 shadow-[0_18px_38px_rgba(31,25,27,0.12)] backdrop-blur-md"
            >
              <Lock className="w-3.5 h-3.5 text-[#7D2938]" />
              <span className="text-xs font-medium text-[#2F2427]">
                Private Vault •{" "}
                <span className="font-handwritten text-base text-[#7D2938]">
                  100% Confidential
                </span>
              </span>
            </motion.div>
          </>
        )}

        {/* Responsive Scale Wrapper so open 2-page spread fits 360px phones */}
        <div
          className={`preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileOpenScale}`}
        >
          {/* Main 3D Tilted Book Object */}
          <motion.div
            style={{
              rotateX,
              rotateY,
              transformStyle: "preserve-3d",
            }}
            initial={{ rotateY: -12, rotateX: 5 }}
            className={`preserve-3d relative ${dimensions} transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${horizontalShift}`}
          >
            {/* 3D Left Spine Geometry */}
            <div
              style={{
                width: `${spineThickness}px`,
                backgroundColor: hasCustomColorOverride
                  ? effectiveBg
                  : design.spineColor || effectiveBg,
                transform: `translateX(-${spineThickness / 2}px) rotateY(-90deg)`,
              }}
              className="absolute top-0 left-0 h-full origin-center flex items-center justify-center overflow-hidden rounded-l-[3px] shadow-inner border-r border-white/10"
            >
              <span
                style={{ color: design.accentColor || "#FAF2EA" }}
                className="whitespace-nowrap text-[8px] sm:text-[9px] tracking-[0.26em] uppercase font-semibold opacity-85 -rotate-90"
              >
                THE MEMORY EDIT • {effectivePages}P
              </span>
            </div>

            {/* 3D Right Paper Block Thickness */}
            {!isOpen && !isBackClosed && (
              <div
                style={{
                  width: `${spineThickness}px`,
                  transform: `translateX(${spineThickness / 2}px) rotateY(90deg)`,
                }}
                className="paper-block-edges absolute top-[3px] right-0 h-[calc(100%-6px)] origin-center shadow-inner"
              />
            )}

            {/* Rigid Back Base Board */}
            <div
              style={{
                backgroundColor: effectiveBg,
                transform: `translateZ(-${spineThickness / 2}px)`,
              }}
              className="absolute inset-0 rounded-r-lg shadow-[0_22px_45px_rgba(31,25,27,0.28)] border border-black/15"
            />

            {/* SHEET 0: FRONT COVER -> SPREAD 1 LEFT PAGE */}
            {(() => {
              const flipped = currentSheet > 0;
              const zOffset = flipped ? 3 : (totalSheets + 1) * 2.5;
              const firstSpread = spreads[0];

              return (
                <div
                  onClick={() => (flipped ? prevSheet() : nextSheet())}
                  style={{
                    transformOrigin: "left center",
                    transform: `translateZ(${zOffset}px) rotateY(${
                      flipped ? -176 : 0
                    }deg)`,
                  }}
                  className="preserve-3d absolute inset-0 cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  {design.fullBleedCover && !hasCustomColorOverride ? (
                    <div
                      style={{ backgroundColor: effectiveBg }}
                      className="backface-hidden absolute inset-0 rounded-r-xl rounded-l-[3px] overflow-hidden shadow-[0_22px_50px_rgba(25,15,18,0.36)] border border-white/20"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={design.coverImage}
                        alt={design.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-4 sm:w-5 bg-gradient-to-r from-black/35 via-white/20 to-transparent z-20" />
                      <motion.div
                        style={{
                          background: useTransform(
                            [glareX, glareY],
                            ([gx, gy]) =>
                              `radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.05) 36%, transparent 68%)`
                          ),
                        }}
                        className="pointer-events-none absolute inset-0 z-20"
                      />

                      {(customTitle || customSubtitle) && (
                        <div className="absolute inset-x-2.5 top-2.5 z-30 rounded-xl bg-[#1F191B]/88 text-[#FAF3EC] px-2.5 py-1.5 backdrop-blur-md border border-white/15 shadow-lg">
                          <p className="text-[7px] uppercase tracking-[0.2em] text-[#F4D6DA]">
                            CUSTOM MASTHEAD
                          </p>
                          <p className="font-serif-editorial text-sm sm:text-lg font-semibold uppercase leading-tight truncate">
                            {customTitle || design.title}
                          </p>
                          {customSubtitle && (
                            <p className="text-[8px] uppercase tracking-wider opacity-85 truncate">
                              {customSubtitle}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: effectiveBg,
                        color: design.accentColor || "#FAF2EA",
                      }}
                      className="backface-hidden absolute inset-0 rounded-r-xl rounded-l-[3px] overflow-hidden flex flex-col justify-between p-4 sm:p-6 shadow-[0_22px_50px_rgba(25,15,18,0.34)] border border-white/15"
                    >
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/30 via-white/15 to-transparent z-20" />
                      <motion.div
                        style={{
                          background: useTransform(
                            [glareX, glareY],
                            ([gx, gy]) =>
                              `radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.27) 0%, rgba(255,255,255,0.06) 34%, transparent 68%)`
                          ),
                        }}
                        className="pointer-events-none absolute inset-0 z-20"
                      />

                      <div className="relative z-10">
                        <div className="flex items-center justify-between text-[8px] sm:text-[9px] tracking-[0.22em] uppercase opacity-80 border-b border-current/25 pb-1 mb-1.5">
                          <span>THE MEMORY EDIT</span>
                          <span>{effectivePages}P</span>
                        </div>
                        <h3 className="font-serif-editorial text-xl sm:text-[29px] font-semibold leading-[1.02] tracking-tight uppercase break-words">
                          {customTitle || design.title}
                        </h3>
                        <p className="mt-1 text-[8.5px] sm:text-[9.5px] tracking-[0.15em] uppercase opacity-85 leading-snug line-clamp-2">
                          {customSubtitle || design.subtitle}
                        </p>
                      </div>

                      <div className="relative z-10 my-2 flex-1 overflow-hidden rounded-md border border-current/25 shadow-inner bg-black/20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={design.coverImage}
                          alt={design.title}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="relative z-10 flex items-end justify-between pt-1">
                        <div>
                          <p className="text-[7px] sm:text-[8px] tracking-[0.2em] uppercase opacity-75">
                            EVERY MEMORY DESERVES A PAGE
                          </p>
                          <p className="text-[9px] sm:text-[10px] font-medium opacity-90">
                            @the.memoryedit.in
                          </p>
                        </div>
                        <div className="shrink-0 -mr-1 -mb-1">
                          <TmeSeal size={compact ? 36 : 44} variant="blush" />
                        </div>
                      </div>
                    </div>
                  )}

                  {renderLeftSpreadFace(firstSpread, 1)}
                </div>
              );
            })()}

            {/* INTERIOR SPREAD SHEETS */}
            {spreads.map((spread, idx) => {
              const sheetNumber = idx + 1;
              const flipped = currentSheet > sheetNumber;
              const zOffset = flipped
                ? (sheetNumber + 2) * 2.5
                : (totalSheets - sheetNumber) * 2.5;
              const nextSpread = spreads[idx + 1];

              return (
                <div
                  key={spread.id}
                  onClick={() => (flipped ? prevSheet() : nextSheet())}
                  style={{
                    transformOrigin: "left center",
                    transform: `translateZ(${zOffset}px) rotateY(${
                      flipped ? -175 : 0
                    }deg)`,
                  }}
                  className="preserve-3d absolute inset-0 cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  {spread.rightImage ? (
                    <div className="backface-hidden absolute inset-0 rounded-r-xl overflow-hidden bg-[#FDF9F3] text-[#1F191B] p-2 sm:p-3 flex flex-col justify-between border border-[#E5D7C8] shadow-xl">
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/18 via-black/5 to-transparent z-20" />
                      <div className="flex items-center justify-between text-[7.5px] sm:text-[8.5px] tracking-[0.16em] uppercase text-[#8A5A64] px-0.5">
                        <span className="truncate pr-1">{spread.pageLabel}</span>
                        <span>0{idx * 2 + 2}</span>
                      </div>

                      <div className="relative my-1 sm:my-1.5 flex-1 rounded-md sm:rounded-lg overflow-hidden border border-[#E4D7C8] bg-[#EFE7DC] shadow-inner">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={spread.rightImage}
                          alt={spread.heading}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex items-center justify-between px-0.5 pt-0.5 text-[9px] sm:text-[10px]">
                        <span className="font-serif-editorial font-semibold text-[11px] sm:text-xs text-[#23191C] truncate pr-1">
                          {spread.heading}
                        </span>
                        <span className="shrink-0 font-semibold text-[#5B1924]">
                          Flip →
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="backface-hidden absolute inset-0 rounded-r-xl overflow-hidden bg-[#FDF9F3] text-[#1F191B] p-3.5 sm:p-6 flex flex-col justify-between border border-[#E5D7C8] shadow-xl paper-grain">
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/14 via-black/4 to-transparent z-20" />
                      <div>
                        <div className="flex items-center justify-between text-[8px] sm:text-[9px] tracking-[0.2em] uppercase text-[#8A5A64] mb-1.5">
                          <span className="truncate pr-1">{spread.pageLabel}</span>
                          <span>0{idx * 2 + 2}</span>
                        </div>
                        <h4 className="font-serif-editorial text-lg sm:text-2xl font-semibold leading-tight text-[#23191C]">
                          {spread.heading}
                        </h4>
                        <p className="font-handwritten mt-0.5 text-base sm:text-xl text-[#7D2938]">
                          {spread.handwrittenNote}
                        </p>
                      </div>

                      <div className="my-1.5 space-y-2">
                        <div className="h-[1px] w-10 bg-[#C38894]" />
                        <p className="text-[11px] sm:text-[13px] leading-relaxed text-[#3A2E31] line-clamp-4">
                          {spread.storyExcerpt}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-[#E9DFD3] pt-1.5 text-[9px] sm:text-[10px] text-[#7A676B]">
                        <span className="italic truncate pr-2">
                          {spread.accentQuote || "Crafted by The Memory Edit"}
                        </span>
                        <span className="shrink-0 font-semibold text-[#5B1924]">
                          Flip →
                        </span>
                      </div>
                    </div>
                  )}

                  {nextSpread ? (
                    renderLeftSpreadFace(nextSpread, idx * 2 + 3)
                  ) : design.backCoverImage ? (
                    <div
                      style={{ transform: "rotateY(180deg)" }}
                      className="backface-hidden absolute inset-0 rounded-l-xl overflow-hidden bg-[#221A1D] shadow-2xl border border-white/20"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={design.backCoverImage}
                        alt={`${design.title} Back Cover`}
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/35 via-white/15 to-transparent" />
                    </div>
                  ) : (
                    <div
                      style={{
                        transform: "rotateY(180deg)",
                        backgroundColor: effectiveBg,
                        color: design.accentColor || "#FAF2EA",
                      }}
                      className="backface-hidden absolute inset-0 rounded-l-xl overflow-hidden p-5 flex flex-col items-center justify-between text-center shadow-2xl"
                    >
                      <p className="text-[8px] tracking-[0.26em] uppercase opacity-75">
                        BACK COVER • COLOPHON
                      </p>
                      <div className="flex flex-col items-center gap-2.5">
                        <TmeSeal size={64} variant="blush" />
                        <p className="font-serif-editorial italic text-base sm:text-lg leading-snug max-w-[180px]">
                          “A little magazine, a lifetime of memories.”
                        </p>
                        <p className="text-[9px] tracking-[0.2em] uppercase opacity-80">
                          @the.memoryedit.in
                        </p>
                      </div>
                      <p className="text-[8px] opacity-70">
                        Printed &amp; Kraft-Sealed in India
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>

      {/* Tactile 3D Flipbook Controls */}
      <div className="mt-1 sm:mt-2 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white/95 border border-[#E7D8CB] px-2.5 sm:px-3 py-1.5 shadow-[0_10px_28px_rgba(31,25,27,0.08)] backdrop-blur-md max-w-full">
        <button
          type="button"
          onClick={prevSheet}
          disabled={currentSheet === 0}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3D2C30] hover:bg-[#F5E4E7] disabled:opacity-35 transition"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={nextSheet}
          className="px-3 sm:px-3.5 py-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] text-[11px] sm:text-xs font-medium tracking-wide hover:bg-[#47121B] transition flex items-center gap-1.5 whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          {currentSheet === 0
            ? "Open Real 3D Pages"
            : currentSheet < totalSheets
            ? `Spread ${currentSheet}/${spreads.length} • Flip`
            : "Back Cover • Close"}
        </button>

        <button
          type="button"
          onClick={nextSheet}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3D2C30] hover:bg-[#F5E4E7] transition"
          aria-label="Next page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {currentSheet > 0 && (
          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playPaperFlipSound();
              setCurrentSheet(0);
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7D2938] hover:bg-[#F5E4E7] transition"
            title="Close to front cover"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
            soundEnabled
              ? "text-[#5B1924] bg-[#FAF1F2]"
              : "text-[#8B787C] hover:bg-[#F5E4E7]"
          }`}
          title={
            soundEnabled
              ? "Paper-flip sound ON (tap to mute)"
              : "Enable tactile paper-flip sound"
          }
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
        </button>

        {!compact && (
          <button
            type="button"
            onClick={toggleChime}
            className={`inline-flex h-8 px-2.5 shrink-0 items-center gap-1 rounded-full text-[10px] font-semibold transition ${
              playingChime
                ? "bg-[#5B1924] text-white"
                : "bg-[#FAF3EB] text-[#5B1924] hover:bg-[#F4D6DA]"
            }`}
            title="Play nostalgic memory soundtrack chime"
          >
            <Music className="w-3 h-3" />
            <span className="hidden sm:inline">
              {playingChime ? "Playing ♪" : "Soundtrack"}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
