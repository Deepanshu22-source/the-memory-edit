"use client";

import React from "react";

interface TmeSealProps {
  size?: number;
  className?: string;
  spinSlow?: boolean;
  variant?: "blush" | "cream" | "crimson";
}

export default function TmeSeal({
  size = 96,
  className = "",
  spinSlow = false,
  variant = "blush",
}: TmeSealProps) {
  const palette = {
    blush: {
      bg: "#F4D5D9",
      ring: "#241B1E",
      text: "#1F171A",
      accent: "#7D2938",
    },
    cream: {
      bg: "#FAF3EA",
      ring: "#5B1924",
      text: "#3C1018",
      accent: "#A44A5B",
    },
    crimson: {
      bg: "#5B1924",
      ring: "#F6E5D7",
      text: "#FAF2EA",
      accent: "#F3CBD1",
    },
  }[variant];

  if (variant === "blush") {
    return (
      <div
        style={{ width: size, height: size }}
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden select-none shadow-[0_8px_20px_rgba(31,25,27,0.14)] ${
          spinSlow ? "animate-[spin_28s_linear_infinite]" : ""
        } ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/icon-512.png?v=2"
          alt="The Memory Edit — Original TME Emblem"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center rounded-full select-none shadow-[0_10px_25px_rgba(31,25,27,0.18),inset_0_2px_4px_rgba(255,255,255,0.65)] ${className}`}
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full overflow-visible"
        aria-label="The Memory Edit — Every Memory Deserves a Page"
      >
        <defs>
          <path
            id="tmeSealCirclePath"
            d="M 100, 100 m -74, 0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0"
          />
          <radialGradient id={`sealSheen-${variant}`} cx="32%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="60%" stopColor={palette.bg} stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
          </radialGradient>
        </defs>

        {/* Base Wax/Sticker Disc */}
        <circle cx="100" cy="100" r="96" fill={palette.bg} />
        <circle cx="100" cy="100" r="96" fill={`url(#sealSheen-${variant})`} />

        {/* Double Editorial Border Rings */}
        <circle
          cx="100"
          cy="100"
          r="90"
          fill="none"
          stroke={palette.ring}
          strokeWidth="1.4"
          strokeOpacity="0.45"
        />
        <circle
          cx="100"
          cy="100"
          r="56"
          fill="none"
          stroke={palette.ring}
          strokeWidth="1"
          strokeOpacity="0.28"
          strokeDasharray="3 3"
        />

        {/* Circular Motto Text */}
        <g
          className={
            spinSlow ? "origin-center animate-[spin_28s_linear_infinite]" : ""
          }
        >
          <text
            fill={palette.text}
            fontSize="10.9"
            fontWeight="600"
            letterSpacing="2.45"
            style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
          >
            <textPath href="#tmeSealCirclePath" startOffset="0%">
              THE MEMORY EDIT • EVERY MEMORY DESERVES A PAGE •
            </textPath>
          </text>
        </g>

        {/* Center Monogram "TME" */}
        <text
          x="100"
          y="103"
          textAnchor="middle"
          fill={palette.text}
          fontSize="38"
          fontWeight="600"
          letterSpacing="-1"
          style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
        >
          TME
        </text>

        {/* Delicate Floral Line-Art Sprig Beneath Monogram */}
        <g
          stroke={palette.accent}
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M74 123 Q100 115 126 123" />
          <path
            d="M92 119 C89 112, 82 113, 85 120"
            fill={palette.accent}
            fillOpacity="0.22"
          />
          <path
            d="M108 119 C111 112, 118 113, 115 120"
            fill={palette.accent}
            fillOpacity="0.22"
          />
          <circle cx="100" cy="117" r="2.6" fill={palette.accent} />
        </g>
      </svg>
    </div>
  );
}
