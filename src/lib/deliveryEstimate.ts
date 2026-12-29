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
  standardProofDays = 3,
  expressMode = false
): DeliveryEstimateResult {
  const cleanPin = (pin || "").replace(/\D/g, "").slice(0, 6);
  const firstDigit = cleanPin[0];
  const zone =
    cleanPin.length === 6 && firstDigit ? PIN_ZONE_MAP[firstDigit] : null;
  // Official timeline: 6–8 days after receiving photos & payment
  const zoneOffset = zone ? Math.min(1, Math.max(0, zone.transitDays - 3)) : 0; // 0 or 1 day

  const proofDays = expressMode
    ? 2
    : Math.min(4, Math.max(2, standardProofDays || 3));
  const minTotal = expressMode ? 4 + zoneOffset : 6 + zoneOffset;
  const maxTotal = expressMode ? minTotal + 1 : Math.min(8, minTotal + 2);

  return {
    cleanPin,
    isValidPin: Boolean(zone),
    regionLabel: zone ? zone.region : "PAN-India Doorstep Courier",
    shortLocation: zone ? `${cleanPin} • ${zone.shortCity}` : "Select PIN",
    proofDate: formatShortDate(proofDays),
    earliestDelivery: formatShortDate(minTotal),
    deliveryWindow: `${formatShortDate(minTotal)} – ${formatShortDate(
      maxTotal
    )}`,
  };
}

export function inferIndiaAddressFromPin(pin: string): {
  city?: string;
  state?: string;
} {
  const clean = (pin || "").replace(/\D/g, "");
  if (clean.length < 2) return {};
  const p2 = Number(clean.slice(0, 2));
  const p3 = clean.length >= 3 ? Number(clean.slice(0, 3)) : 0;

  let city: string | undefined;
  if (p2 === 11) city = "New Delhi";
  else if (p3 === 122) city = "Gurugram";
  else if (p3 === 201) city = "Noida / Ghaziabad";
  else if (p3 === 160) city = "Chandigarh";
  else if (p3 === 226) city = "Lucknow";
  else if (p3 === 302) city = "Jaipur";
  else if (p3 === 380) city = "Ahmedabad";
  else if (p3 === 400) city = "Mumbai";
  else if (p3 === 411) city = "Pune";
  else if (p3 === 452) city = "Indore";
  else if (p3 === 500) city = "Hyderabad";
  else if (p3 === 560) city = "Bengaluru";
  else if (p3 === 600) city = "Chennai";
  else if (p3 === 682) city = "Kochi";
  else if (p3 === 700) city = "Kolkata";
  else if (p3 === 800) city = "Patna";

  let state: string | undefined;
  if (p2 === 11) state = "Delhi";
  else if (p2 >= 12 && p2 <= 13) state = "Haryana";
  else if (p2 >= 14 && p2 <= 16) state = "Punjab";
  else if (p2 === 17) state = "Himachal Pradesh";
  else if (p2 >= 18 && p2 <= 19) state = "Jammu & Kashmir";
  else if (p2 >= 20 && p2 <= 28)
    state = p3 === 248 || p3 === 249 || p3 === 263 ? "Uttarakhand" : "Uttar Pradesh";
  else if (p2 >= 30 && p2 <= 34) state = "Rajasthan";
  else if (p2 >= 36 && p2 <= 39) state = "Gujarat";
  else if (p2 >= 40 && p2 <= 44) state = p3 === 403 ? "Goa" : "Maharashtra";
  else if (p2 >= 45 && p2 <= 48) state = "Madhya Pradesh";
  else if (p2 === 49) state = "Chhattisgarh";
  else if (p2 === 50) state = "Telangana";
  else if (p2 >= 51 && p2 <= 53) state = "Andhra Pradesh";
  else if (p2 >= 56 && p2 <= 59) state = "Karnataka";
  else if (p2 >= 60 && p2 <= 64) state = "Tamil Nadu";
  else if (p2 >= 67 && p2 <= 69) state = "Kerala";
  else if (p2 >= 70 && p2 <= 74) state = "West Bengal";
  else if (p2 >= 75 && p2 <= 77) state = "Odisha";
  else if (p2 === 78) state = "Assam";
  else if (p2 === 79) state = "North East";
  else if (p2 >= 80 && p2 <= 85)
    state = p2 >= 81 && p2 <= 83 ? "Jharkhand" : "Bihar";

  return { city, state };
}
