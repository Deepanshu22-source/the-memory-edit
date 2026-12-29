export const PIN_ZONE_MAP: Record<
  string,
  { region: string; shortCity: string; transitDays: number }
> = {
  "1": {
    region: "Delhi NCR, Punjab & North",
    shortCity: "North / NCR",
    transitDays: 2,
  },
  "2": {
    region: "UP & Uttarakhand",
    shortCity: "UP / UK",
    transitDays: 3,
  },
  "3": {
    region: "Rajasthan & Gujarat",
    shortCity: "West Zone",
    transitDays: 3,
  },
  "4": {
    region: "Mumbai, Pune & Maharashtra",
    shortCity: "Maharashtra",
    transitDays: 3,
  },
  "5": {
    region: "Bengaluru, Hyderabad & South",
    shortCity: "South Zone",
    transitDays: 3,
  },
  "6": {
    region: "Chennai, Kerala & TN",
    shortCity: "TN / Kerala",
    transitDays: 4,
  },
  "7": {
    region: "Kolkata & East Zone",
    shortCity: "East Zone",
    transitDays: 4,
  },
  "8": {
    region: "Bihar & Jharkhand",
    shortCity: "East Central",
    transitDays: 4,
  },
};

export const QUICK_METRO_PINS = [
  { label: "Delhi NCR", pin: "110001" },
  { label: "Mumbai", pin: "400001" },
  { label: "Bengaluru", pin: "560001" },
  { label: "Hyderabad", pin: "500001" },
  { label: "Pune", pin: "411001" },
  { label: "Kolkata", pin: "700001" },
];

export function formatShortDate(daysToAdd: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysToAdd);
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export interface DeliveryEstimateResult {
  cleanPin: string;
  isValidPin: boolean;
  regionLabel: string;
  shortLocation: string;
  proofDate: string;
  earliestDelivery: string;
  deliveryWindow: string;
}

export function computeDeliveryEstimate(
  pin: string,
  standardProofDays = 4,
  expressMode = false
): DeliveryEstimateResult {
  const cleanPin = (pin || "").replace(/\D/g, "").slice(0, 6);
  const firstDigit = cleanPin[0];
  const zone =
    cleanPin.length === 6 && firstDigit ? PIN_ZONE_MAP[firstDigit] : null;
  const transit = zone ? zone.transitDays : 3;

  const proofDays = expressMode ? 2 : Math.max(2, standardProofDays || 4);
  const minTotal = proofDays + transit;
  const maxTotal = minTotal + 2;

  return {
    cleanPin,
    isValidPin: Boolean(zone),
    regionLabel: zone ? zone.region : "Pan-India Doorstep Courier",
    shortLocation: zone ? `${cleanPin} • ${zone.shortCity}` : "Select PIN",
    proofDate: formatShortDate(proofDays),
    earliestDelivery: formatShortDate(minTotal),
    deliveryWindow: `${formatShortDate(minTotal)} – ${formatShortDate(
      maxTotal
    )}`,
  };
}
