import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { del, list, put } from "@vercel/blob";
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_STORE_DATA } from "@/lib/defaultData";
import { StoreData } from "@/types/store";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_STORE_FILE = path.join(LOCAL_DATA_DIR, "store.json");
const TMP_STORE_FILE = path.join("/tmp", "the-memory-edit-store.json");

function getBlobStatePrefix(): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET || "tme-studio-secret-key-2026";
  const hash = crypto
    .createHmac("sha256", secret)
    .update("tme-blob-store-v1")
    .digest("hex")
    .slice(0, 20);
  return `tme-state-${hash}/store-`;
}

function hasVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

function mergeWithDefaults(partial: Partial<StoreData>): StoreData {
  // Backfill seoSlug on existing cloud designs if missing
  const mergedDesigns = (
    Array.isArray(partial.designs)
      ? partial.designs
      : DEFAULT_STORE_DATA.designs
  ).map((d) => {
    if (d.seoSlug) return d;
    const match = DEFAULT_STORE_DATA.designs.find((def) => def.id === d.id);
    return {
      ...d,
      seoSlug:
        match?.seoSlug ||
        `${d.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")}-custom-magazine-india`,
    };
  });

  return {
    settings: { ...DEFAULT_STORE_DATA.settings, ...(partial.settings || {}) },
    promoBanner: {
      ...DEFAULT_STORE_DATA.promoBanner,
      ...(partial.promoBanner || {}),
    },
    designs: mergedDesigns,
    packages: Array.isArray(partial.packages)
      ? partial.packages
      : DEFAULT_STORE_DATA.packages,
    addons: Array.isArray(partial.addons)
      ? partial.addons
      : DEFAULT_STORE_DATA.addons,
    coupons: Array.isArray(partial.coupons)
      ? partial.coupons
      : DEFAULT_STORE_DATA.coupons,
    testimonials: Array.isArray(partial.testimonials)
      ? partial.testimonials
      : DEFAULT_STORE_DATA.testimonials,
    orders: (Array.isArray(partial.orders)
      ? partial.orders
      : DEFAULT_STORE_DATA.orders
    ).map((ord) => {
      if (ord.id === "TME-1001" && (!ord.proofPages || ord.proofPages.length === 0)) {
        const demoOrder = DEFAULT_STORE_DATA.orders[0];
        return {
          ...demoOrder,
          ...ord,
          status: ord.status === "designing" ? "proof_sent" : ord.status,
          proofStatus: ord.proofStatus || demoOrder.proofStatus,
          proofPages: demoOrder.proofPages,
          proofFeedback: ord.proofFeedback?.length
            ? ord.proofFeedback
            : demoOrder.proofFeedback,
          friendWishes: ord.friendWishes?.length
            ? ord.friendWishes
            : demoOrder.friendWishes,
        };
      }
      return ord;
    }),
  };
}

export async function readStore(): Promise<StoreData> {
  // 1. Primary Cloud Persistence: Vercel Blob (zero-staleness versioned blobs)
  if (hasVercelBlob()) {
    try {
      const prefix = getBlobStatePrefix();
      const { blobs } = await list({ prefix, limit: 20 });
      if (blobs.length > 0) {
        // Sort newest first by pathname timestamp / uploadedAt
        const sorted = [...blobs].sort((a, b) =>
          b.pathname.localeCompare(a.pathname)
        );
        const latest = sorted[0];
        const res = await fetch(latest.url, { cache: "no-store" });
        if (res.ok) {
          const parsed = (await res.json()) as Partial<StoreData>;
          return mergeWithDefaults(parsed);
        }
      } else {
        // Seed initial default state into Vercel Blob
        await writeStore(DEFAULT_STORE_DATA);
        return structuredClone(DEFAULT_STORE_DATA);
      }
    } catch (err) {
      console.error("Vercel Blob read fallback:", err);
    }
  }

  // 2. Optional Cloud Persistence: Supabase PostgreSQL
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("tme_store_state")
        .select("payload")
        .eq("id", "primary")
        .maybeSingle();

      if (!error && data?.payload) {
        return mergeWithDefaults(data.payload as Partial<StoreData>);
      }
      if (!error && !data) {
        await supabase.from("tme_store_state").upsert({
          id: "primary",
          payload: DEFAULT_STORE_DATA,
          updated_at: new Date().toISOString(),
        });
        return structuredClone(DEFAULT_STORE_DATA);
      }
    } catch {
      // Fallback to file storage
    }
  }

  // 3. Local Dev JSON Persistence
  for (const candidate of [LOCAL_STORE_FILE, TMP_STORE_FILE]) {
    try {
      const raw = await fs.readFile(/*turbopackIgnore: true*/ candidate, "utf-8");
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      return mergeWithDefaults(parsed);
    } catch {
      // File doesn't exist yet
    }
  }

  await writeStore(DEFAULT_STORE_DATA);
  return structuredClone(DEFAULT_STORE_DATA);
}

export async function writeStore(nextData: StoreData): Promise<StoreData> {
  const normalized = mergeWithDefaults(nextData);

  // 1. Primary Cloud Persistence: Vercel Blob
  if (hasVercelBlob()) {
    try {
      const prefix = getBlobStatePrefix();
      const stamp = String(Date.now()).padStart(15, "0");
      const key = `${prefix}${stamp}.json`;

      await put(key, JSON.stringify(normalized), {
        access: "public",
        addRandomSuffix: true,
        contentType: "application/json",
        cacheControlMaxAge: 0,
      });

      // Prune older snapshots so only the latest 2 remain
      try {
        const { blobs } = await list({ prefix, limit: 25 });
        const sorted = [...blobs].sort((a, b) =>
          b.pathname.localeCompare(a.pathname)
        );
        if (sorted.length > 2) {
          const staleUrls = sorted.slice(2).map((b) => b.url);
          await del(staleUrls);
        }
      } catch {
        // Non-blocking cleanup
      }

      return normalized;
    } catch (err) {
      console.error("Vercel Blob write fallback:", err);
    }
  }

  // 2. Optional Supabase Persistence
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { error } = await supabase.from("tme_store_state").upsert({
        id: "primary",
        payload: normalized,
        updated_at: new Date().toISOString(),
      });
      if (!error) return normalized;
    } catch {
      // Fallback to local JSON store
    }
  }

  // 3. Local Dev JSON Persistence
  try {
    await fs.mkdir(/*turbopackIgnore: true*/ LOCAL_DATA_DIR, { recursive: true });
    await fs.writeFile(
      /*turbopackIgnore: true*/ LOCAL_STORE_FILE,
      JSON.stringify(normalized, null, 2),
      "utf-8"
    );
  } catch {
    await fs.writeFile(
      /*turbopackIgnore: true*/ TMP_STORE_FILE,
      JSON.stringify(normalized, null, 2),
      "utf-8"
    );
  }

  return normalized;
}
