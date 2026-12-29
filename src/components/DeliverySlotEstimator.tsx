"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, Flame, MapPin, Sparkles, Truck } from "lucide-react";
import { BrandSettings } from "@/types/store";

const PIN_ZONE_NAMES: Record<string, { region: string; transitDays: number }> = {
  "1": { region: "Delhi NCR, Punjab & North Zone", transitDays: 2 },
  "2": { region: "Uttar Pradesh & Uttarakhand", transitDays: 3 },
  "3": { region: "Rajasthan & Gujarat", transitDays: 3 },
  "4": { region: "Mumbai, Pune, Maharashtra & MP", transitDays: 3 },
  "5": { region: "Bengaluru, Hyderabad & South Zone", transitDays: 3 },
  "6": { region: "Chennai, Kerala & Tamil Nadu", transitDays: 4 },
  "7": { region: "Kolkata, East & North-East Zone", transitDays: 4 },
  "8": { region: "Bihar & Jharkhand", transitDays: 4 },
};

function addDaysFormatted(daysToAdd: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysToAdd);
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

interface DeliverySlotEstimatorProps {
  settings: BrandSettings;
  onJumpToStudio: () => void;
}

export default function DeliverySlotEstimator({
  settings,
  onJumpToStudio,
}: DeliverySlotEstimatorProps) {
  const [pin, setPin] = useState("");
  const [expressMode, setExpressMode] = useState(false);

  const totalSlots = Math.max(1, settings.weeklySlotsTotal || 8);
  const remaining = Math.min(
    totalSlots,
    Math.max(1, settings.weeklySlotsRemaining ?? 3)
  );
  const filledPercent = Math.round(
    ((totalSlots - remaining) / totalSlots) * 100
  );

  const estimate = useMemo(() => {
    const cleanPin = pin.replace(/\D/g, "");
    const firstDigit = cleanPin[0];
    const zone = firstDigit ? PIN_ZONE_NAMES[firstDigit] : null;
    const transit = zone ? zone.transitDays : 3;

    const proofDays = expressMode
      ? 2
      : Math.max(2, settings.standardProofDays || 4);
    const minTotal = proofDays + transit;
    const maxTotal = minTotal + 2;

    return {
      isValidPin: cleanPin.length === 6 && Boolean(zone),
      regionLabel: zone?.region || "Pan-India Doorstep Courier",
      proofDate: addDaysFormatted(proofDays),
      deliveryWindow: `${addDaysFormatted(minTotal)} – ${addDaysFormatted(
        maxTotal
      )}`,
    };
  }, [pin, expressMode, settings.standardProofDays]);

  return (
    <section className="relative z-10 px-4 sm:px-8 py-4 sm:py-10 max-w-7xl mx-auto">
      <div className="rounded-3xl bg-white/92 border border-[#E7D7C8] p-4 sm:p-8 shadow-[0_18px_50px_rgba(31,25,27,0.06)] backdrop-blur-md grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-center">
        {/* Left: Weekly Custom Slot Counter */}
        <div className="lg:col-span-5 space-y-2.5 border-b lg:border-b-0 lg:border-r border-[#EDE0D4] pb-4 lg:pb-0 lg:pr-8">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF1F2] border border-[#E7C2C9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#5B1924]">
              <Flame className="w-3.5 h-3.5 text-[#8D2A32]" />{" "}
              {settings.batchLabel || "Weekly Print Batch"}
            </div>
            <span className="lg:hidden text-[11px] font-semibold text-[#7D2938]">
              {remaining} of {totalSlots} slots left
            </span>
          </div>

          <h3 className="font-serif-editorial text-xl sm:text-3xl font-semibold text-[#1F191B] leading-tight">
            Only{" "}
            <span className="italic text-[#7D2938]">
              {remaining} of {totalSlots} Custom Design Slots
            </span>{" "}
            Open This Week
          </h3>

          <div className="w-full h-2 rounded-full bg-[#F2E6DC] overflow-hidden">
            <div
              style={{ width: `${Math.max(25, filledPercent)}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#8D2A32] to-[#5B1924] transition-all duration-700"
            />
          </div>

          <p className="hidden sm:block text-xs text-[#645357] leading-relaxed">
            Because every spread is laid out by hand (no generic automated
            templates!), we take limited commissions each week.
          </p>
        </div>

        {/* Right: India PIN-Code Delivery & 3D Proof Date Estimator */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#7D2938]">
              <CalendarClock className="w-3.5 h-3.5" /> Delivery Timeline
            </div>

            <button
              type="button"
              onClick={() => setExpressMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold border transition ${
                expressMode
                  ? "bg-[#5B1924] text-white border-[#5B1924]"
                  : "bg-[#FAF5EE] text-[#5B1924] border-[#E4D3C5]"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              {expressMode ? "48h Express ON" : "Try 48h Express"}
            </button>
          </div>

          <div className="flex flex-row gap-2 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <MapPin className="w-4 h-4 text-[#8C6C72] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) =>
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="India PIN code (110001)"
                className="w-full rounded-xl border border-[#DFCFC1] bg-[#FAF7F2] pl-9 pr-3 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onJumpToStudio}
              className="rounded-xl bg-[#1F191B] text-[#FAF5EF] px-3.5 sm:px-5 py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:bg-[#5B1924] transition shrink-0 whitespace-nowrap"
            >
              Reserve →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div className="rounded-2xl bg-[#FAF4EC] border border-[#E9DCCE] p-3 sm:p-3.5">
              <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#7A6569]">
                3D Draft Proof
              </p>
              <p className="font-serif-editorial text-lg sm:text-xl font-bold text-[#1F191B] mt-0.5">
                By {estimate.proofDate}
              </p>
              <p className="text-[10px] sm:text-[11px] text-[#6B5A5E] truncate">
                Free proof tweaks
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF1F2] border border-[#E8C8CF] p-3 sm:p-3.5">
              <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1">
                <Truck className="w-3 h-3 shrink-0" /> Doorstep Arrival
              </p>
              <p className="font-serif-editorial text-lg sm:text-xl font-bold text-[#5B1924] mt-0.5">
                {estimate.deliveryWindow}
              </p>
              <p className="text-[10px] sm:text-[11px] text-[#6B5A5E] truncate">
                {estimate.isValidPin
                  ? `✓ ${estimate.regionLabel}`
                  : estimate.regionLabel}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
