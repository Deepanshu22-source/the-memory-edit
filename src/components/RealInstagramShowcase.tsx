"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Sparkles, X } from "lucide-react";

const REAL_SPREAD_HIGHLIGHTS = [
  {
    id: "human-medicine",
    title: "“MY HUMAN MEDICINE” Cutout Spread",
    edition: "THE US Archive • Friendship Issue",
    note: "Die-cut besties collage with hand-drawn dashed doodle arrows",
    image: "/work/friendship-4.jpg",
    igUrl: "https://www.instagram.com/p/DgNcBHjk_-t/",
  },
  {
    id: "forever-therapy",
    title: "“MY FOREVER THERAPY” Parents Cutout",
    edition: "The Anniversary Edition • Vol. 1",
    note: "25 years, one beautiful story • My forever support system",
    image: "/work/anniversary-6.jpg",
    igUrl: "https://www.instagram.com/p/DgPeXy2o0E2/",
  },
  {
    id: "birthday-times",
    title: "“THE BIRTHDAY TIMES” Newsprint Page",
    edition: "Girl of the Year Feature",
    note: "Crumpled newspaper layout + Fast Facts ('Lives In: My Heart')",
    image: "/work/birthday-times-clean.jpg",
    igUrl: "https://www.instagram.com/p/DgNcBHjk_-t/",
  },
  {
    id: "wedding-2001",
    title: "“Back to Where It All Began” (2001)",
    edition: "The Anniversary Edition • Spread 02",
    note: "Retro wedding portrait paired with 'And then came me ♡'",
    image: "/work/anniversary-3.jpg",
    igUrl: "https://www.instagram.com/p/DgPeXy2o0E2/",
  },
  {
    id: "spotify-spread",
    title: "Spotify Waveform & Hindi Lyrics Spread",
    edition: "Jab Koi Baat Bigad Jaye • Beach Memories",
    note: "Custom song player card + torn-kraft lyrics & couple portraits",
    image: "/work/anniversary-11.jpg",
    igUrl: "https://www.instagram.com/p/DgPeXy2o0E2/",
  },
  {
    id: "wax-letter",
    title: "“A Letter to You” Wax-Sealed Page",
    edition: "Dear Mumma & Papa • Signed 'Your little girl'",
    note: "Torn-parchment letter, burgundy wax seal & red roses",
    image: "/work/anniversary-8.jpg",
    igUrl: "https://www.instagram.com/p/DgPeXy2o0E2/",
  },
  {
    id: "photo-dump",
    title: "Polaroid “Photo Dump” & Daisy Stickers",
    edition: "THE US Archive • Spread 03",
    note: "6 candid polaroids, Holi memories & 'You Are Enough ♥' note",
    image: "/work/friendship-6.jpg",
    igUrl: "https://www.instagram.com/p/DgNcBHjk_-t/",
  },
  {
    id: "cupid-post",
    title: "“The Cupid Post — Forever Boy?”",
    edition: "Private Client Reel Edition",
    note: "“Magazine is so good, but customer said don't post it” 🤍",
    image: "/work/forever-boy-full.jpg",
    igUrl: "https://www.instagram.com/reel/DhBN8EqBljt/",
  },
];

function RealInstagramShowcaseInner() {
  const [activePhoto, setActivePhoto] = useState<
    (typeof REAL_SPREAD_HIGHLIGHTS)[number] | null
  >(null);

  return (
    <section
      id="real-pages"
      className="scroll-mt-24 relative z-10 py-6 sm:py-20 px-4 sm:px-8 max-w-7xl mx-auto"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-6 mb-5 sm:mb-10">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/65 border border-[#E4B8C0] px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B1924]">
            <Sparkles className="w-3.5 h-3.5" /> Inside Real Spreads
          </span>
          <h2 className="font-serif-editorial mt-2 text-2xl sm:text-5xl font-semibold tracking-tight text-[#1F191B]">
            Inside Our{" "}
            <span className="italic text-[#7D2938]">Actual Printed Pages</span>
          </h2>
          <p className="mt-1 text-xs sm:text-base text-[#5E4E52] max-w-2xl">
            Cutout collages, birthday newspapers, wax-sealed letters &amp;
            Spotify lyric spreads — swipe and tap any page to zoom in.
          </p>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <span className="sm:hidden text-[11px] font-semibold text-[#7D2938]">
            Swipe 8 real spreads →
          </span>
          <a
            href="https://www.instagram.com/the.memoryedit.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DECBC0] px-3.5 sm:px-5 py-1.5 sm:py-2.5 text-[11px] sm:text-xs font-semibold text-[#5B1924] hover:border-[#5B1924] transition shadow-sm"
          >
            @the.memoryedit.in <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Horizontal Touch-Snap Filmstrip on Mobile / 4-Column Polaroid Wall on Desktop */}
      <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pt-2 pb-3 sm:py-0 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
        {REAL_SPREAD_HIGHLIGHTS.map((item, idx) => (
          <motion.div
            key={item.id}
            onClick={() => setActivePhoto(item)}
            whileHover={{
              y: -8,
              rotateY: idx % 2 === 0 ? -6 : 6,
              rotateX: 4,
              scale: 1.02,
            }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
            className="perspective-card shrink-0 w-[212px] sm:w-auto snap-start cursor-pointer group relative rounded-2xl bg-white p-2.5 pb-3 sm:p-3 sm:pb-4 border border-[#E8D8CA] shadow-[0_10px_28px_rgba(31,25,27,0.06)] hover:shadow-[0_24px_50px_rgba(91,25,36,0.16)]"
          >
            <div className="washi-tape absolute -top-2 left-1/2 -translate-x-1/2 w-12 sm:w-16 h-3 sm:h-4 rotate-1 z-10" />
            <div className="aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#F2E9DF] border border-[#EFE5DA]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            </div>
            <div className="mt-2 sm:mt-3 px-0.5 sm:px-1">
              <p className="text-[8.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#7D2938] truncate">
                {item.edition}
              </p>
              <h3 className="font-serif-editorial text-sm sm:text-xl font-semibold text-[#1F191B] leading-snug mt-0.5 line-clamp-2">
                {item.title}
              </h3>
              <p className="font-handwritten text-xs sm:text-base text-[#5E4B4F] mt-0.5 leading-tight line-clamp-2">
                {item.note}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActivePhoto(null)}
            className="fixed inset-0 z-50 bg-[#181012]/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full rounded-3xl bg-[#FAF5EF] border border-[#E6D6C7] p-4 sm:p-5 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-white/90 border border-[#DFCEC0] flex items-center justify-center text-[#1F191B] hover:bg-[#F4D6DA]"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="max-h-[68vh] rounded-2xl overflow-hidden border border-[#E4D5C6] bg-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePhoto.image}
                  alt={activePhoto.title}
                  className="w-full h-full object-contain max-h-[68vh] mx-auto"
                />
              </div>

              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#7D2938]">
                    {activePhoto.edition}
                  </p>
                  <h4 className="font-serif-editorial text-2xl font-semibold text-[#1F191B]">
                    {activePhoto.title}
                  </h4>
                  <p className="text-xs text-[#5E4D51] mt-0.5">
                    {activePhoto.note}
                  </p>
                </div>
                <a
                  href={activePhoto.igUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#5B1924] text-[#FAF3EC] px-4 py-2 text-xs font-semibold hover:bg-[#431019]"
                >
                  Instagram <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

const RealInstagramShowcase = React.memo(RealInstagramShowcaseInner);
export default RealInstagramShowcase;
