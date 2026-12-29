"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  FolderUp,
  MessageCircleHeart,
  PackageCheck,
  Sparkles,
  WalletCards,
} from "lucide-react";
import TmeSeal from "./TmeSeal";

const ORDER_STEPS = [
  {
    step: "Step 01",
    title: "Pick Your Edition & Share the Occasion",
    desc: "Choose from our real edition styles or customize your cover & page count in our 3D Studio.",
    icon: MessageCircleHeart,
  },
  {
    step: "Step 02",
    title: "Let’s Make It Official",
    desc: "Lock in your customization & pricing with confirmation payment (confirmed orders are non-cancellable as each book is custom-made).",
    icon: WalletCards,
  },
  {
    step: "Step 03",
    title: "Share HD Photos, Letters & Song Lyrics",
    desc: "Send your pictures, handwritten letters, inside jokes & favorite songs via document files or a Google Drive link.",
    icon: FolderUp,
  },
  {
    step: "Step 04",
    title: "Approve & Confirm Your Draft",
    desc: "Review every spread before printing — request font tweaks, photo swaps, or text adjustments until you love it.",
    icon: CheckCircle2,
  },
  {
    step: "Step 05",
    title: "Sealed With Our Pink TME Sticker & Shipped",
    desc: "Printed, hand-packed into our brown kraft envelope sealed with the blush TME emblem, and delivered to your doorstep.",
    icon: PackageCheck,
  },
];

interface KraftEnvelope3DProps {
  coverImage?: string;
}

function KraftEnvelope3DInner({
  coverImage = "/work/anniversary-cover-clean.jpg",
}: KraftEnvelope3DProps) {
  const [unsealed, setUnsealed] = useState(false);
  const [showStepsMobile, setShowStepsMobile] = useState(false);

  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 relative z-10 py-6 sm:py-20 px-4 sm:px-8 max-w-7xl mx-auto overflow-x-clip"
    >
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
          <Sparkles className="w-3.5 h-3.5" /> Kraft Packaging &amp; Process
        </span>
        <h2 className="font-serif-editorial mt-2 text-2xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
          Sealed in Kraft.{" "}
          <span className="italic text-[#7D2938]">Unfolded for a Lifetime.</span>
        </h2>
        <p className="mt-1.5 text-xs sm:text-base text-[#5C4C50]">
          Tap the 3D brown kraft envelope sealed with our blush{" "}
          <strong>TME</strong> sticker to unbox a real edition.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-center">
        {/* Left: Interactive 3D Kraft Envelope Stage + Real Packaging Snapshots */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center space-y-6 sm:space-y-8">
          <div
            className={`perspective-stage relative w-full flex flex-col items-center pb-3 transition-all duration-500 ${
              unsealed ? "pt-28 sm:pt-32" : "pt-12 sm:pt-24"
            }`}
          >
            <motion.div
              onClick={() => setUnsealed((v) => !v)}
              whileHover={{ rotateY: 7, rotateX: 5 }}
              animate={{
                rotateX: unsealed ? 7 : 10,
                rotateY: unsealed ? -5 : -9,
              }}
              transition={{ type: "spring", stiffness: 110, damping: 18 }}
              className="preserve-3d relative w-[256px] h-[190px] sm:w-[355px] sm:h-[255px] cursor-pointer"
            >
              <div className="pointer-events-none absolute -bottom-6 inset-x-4 h-8 rounded-full bg-[#3A2210]/25 blur-2xl" />

              {/* Back Kraft Envelope Body */}
              <div className="kraft-texture absolute inset-0 rounded-xl border border-[#9E7B54] shadow-[0_22px_48px_rgba(48,30,15,0.28)]" />

              {/* Inner Envelope Pocket */}
              <div
                style={{ transform: "translateZ(4px)" }}
                className="absolute inset-2 rounded-lg bg-[#7A5A3A]/75 shadow-inner"
              />

              {/* ACTUAL PRINTED MAGAZINE SLIDING OUT IN 3D */}
              <motion.div
                animate={{
                  y: unsealed ? -105 : -6,
                  z: unsealed ? 30 : 12,
                  rotateZ: unsealed ? -3 : 0,
                }}
                transition={{
                  type: "spring",
                  stiffness: 95,
                  damping: 16,
                  delay: unsealed ? 0.14 : 0,
                }}
                style={{ transformStyle: "preserve-3d" }}
                className="absolute left-6 right-6 sm:left-8 sm:right-8 top-2 h-[182px] sm:h-[250px] rounded-lg bg-[#6D1E27] shadow-[0_18px_38px_rgba(25,12,16,0.42)] border border-white/25 overflow-hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverImage}
                  alt="Unboxed Real Keepsake Magazine"
                  className="w-full h-full object-cover"
                />
              </motion.div>

              {/* Front Kraft Pocket Seam Layer */}
              <div
                style={{ transform: "translateZ(22px)" }}
                className="kraft-texture absolute inset-x-0 bottom-0 h-[76%] rounded-b-xl border-t border-x border-b border-[#9C7952] overflow-hidden flex flex-col items-center justify-end pb-3 sm:pb-4 px-2 text-center shadow-[0_-6px_16px_rgba(52,32,14,0.14)]"
              >
                <div className="pointer-events-none absolute inset-0 border-t border-[#DFC4A2]/35" />
                <p className="text-[7.5px] sm:text-[9px] tracking-[0.22em] uppercase font-semibold text-[#4D341C]/85">
                  HAND-SEALED KRAFT SLEEVE • @THE.MEMORYEDIT.IN
                </p>
                <p className="font-handwritten text-base sm:text-lg text-[#5B1924] mt-0.5">
                  Made with love, designed just for you 🎀
                </p>
              </div>

              {/* 3D Top Triangular Hinged Kraft Flap (Folds behind rising magazine when unsealed!) */}
              <motion.div
                animate={{
                  rotateX: unsealed ? 174 : 0,
                  z: unsealed ? 6 : 26,
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: "top center",
                  transformStyle: "preserve-3d",
                }}
                className="absolute inset-x-0 top-0 h-[56%] pointer-events-none"
              >
                <div
                  style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
                  className="kraft-texture w-full h-full rounded-t-xl border-t border-[#A98760] shadow-md"
                />
              </motion.div>

              {/* 3D Blush TME Sticker Seal Locking the Flap (Stays cleanly inside phone screen bounds!) */}
              <motion.div
                animate={{
                  y: unsealed ? -42 : 42,
                  x: unsealed ? 68 : 0,
                  z: unsealed ? 52 : 34,
                  rotateZ: unsealed ? 16 : 0,
                  scale: unsealed ? 0.88 : 1,
                }}
                transition={{ type: "spring", stiffness: 120, damping: 15 }}
                className="absolute left-1/2 top-7 sm:top-10 -translate-x-1/2 z-30"
              >
                <TmeSeal size={70} variant="blush" />
              </motion.div>
            </motion.div>

            <button
              type="button"
              onClick={() => setUnsealed((v) => !v)}
              className="mt-7 sm:mt-9 inline-flex items-center gap-2 rounded-full bg-[#1F191B] text-[#FAF5EF] px-5 sm:px-6 py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#5B1924] transition shadow-lg"
            >
              {unsealed
                ? "Seal Back Into Kraft Sleeve"
                : "Break the TME Seal & Unbox in 3D"}
            </button>
          </div>

          {/* Actual Packaging Photos From @the.memoryedit.in */}
          <div className="grid grid-cols-2 gap-3 w-full max-w-md">
            <div className="rounded-2xl bg-white p-2 border border-[#E7D7C8] shadow-md -rotate-1">
              <div className="aspect-[5/4] rounded-xl overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/work/kraft-sealing.jpg"
                  alt="Hands sealing kraft envelope with pink TME sticker"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-handwritten text-center text-xs sm:text-sm text-[#5B1924] mt-1 leading-tight">
                Hand-sealing with our TME sticker 🎀
              </p>
            </div>
            <div className="rounded-2xl bg-white p-2 border border-[#E7D7C8] shadow-md rotate-1">
              <div className="aspect-[5/4] rounded-xl overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/work/kraft-envelopes.jpg"
                  alt="Finished sealed kraft envelopes on grass"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-handwritten text-center text-xs sm:text-sm text-[#5B1924] mt-1 leading-tight">
                Doorstep delivery across India ✉️
              </p>
            </div>
          </div>
        </div>

        {/* Right: 5-Step Journey (Collapsible Accordion on Mobile, Always Open on Desktop) */}
        <div className="lg:col-span-6 space-y-3">
          <button
            type="button"
            onClick={() => setShowStepsMobile((v) => !v)}
            className="lg:hidden w-full flex items-center justify-between rounded-2xl bg-white/95 border border-[#EADCD0] px-4 py-3.5 text-left shadow-sm"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#7D2938]">
                How Ordering Works
              </p>
              <p className="font-serif-editorial text-lg font-semibold text-[#1F191B]">
                5 Simple Steps from Photos to Doorstep
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#5B1924] transition-transform ${
                showStepsMobile ? "rotate-180" : ""
              }`}
            />
          </button>

          <div
            className={`${
              showStepsMobile ? "block" : "hidden"
            } lg:block space-y-2.5 sm:space-y-3`}
          >
            {ORDER_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  className="group flex items-start gap-3 sm:gap-4 rounded-2xl bg-white/90 border border-[#EADCD0] p-3 sm:p-5 shadow-[0_10px_28px_rgba(31,25,27,0.05)] backdrop-blur-md transition"
                >
                  <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4D6DA]/70 text-[#5B1924] group-hover:bg-[#5B1924] group-hover:text-[#FAF3EC] transition">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-handwritten text-base sm:text-lg text-[#8A3041]">
                        {item.step}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-[#C9A99A]" />
                      <h3 className="font-serif-editorial text-base sm:text-xl font-semibold text-[#1F191B] leading-tight">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs sm:text-sm text-[#5E4E52] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const KraftEnvelope3D = React.memo(KraftEnvelope3DInner);
export default KraftEnvelope3D;
