import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { del, list, put } from "@vercel/blob";
import { DEFAULT_STORE_DATA } from "@/lib/defaultData";
import {
  createNewOrderInNeon,
  ensureNeonSchema,
  findOrdersByMobileOrEmail,
  getOrderFromNeonById,
  getSql,
  hasNeonDatabase,
  normalizePhoneDigits,
  readCatalogFromNeon,
  syncCatalogToNeon,
  upsertOrderToNeon,
} from "@/lib/db";
import { OrderInquiry, StoreData } from "@/types/store";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_STORE_FILE = path.join(LOCAL_DATA_DIR, "store.json");
const TMP_STORE_FILE = path.join("/tmp", "the-memory-edit-store.json");

function getBlobStatePrefix(): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET || "local-dev-blob-prefix-secret";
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

function mergeWithDefaults(partial: Partial<StoreData>): StoreData {
  const mergedDesigns = (
    Array.isArray(partial.designs) && partial.designs.length > 0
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
    packages:
      Array.isArray(partial.packages) && partial.packages.length > 0
        ? partial.packages
        : DEFAULT_STORE_DATA.packages,
    addons:
      Array.isArray(partial.addons) && partial.addons.length > 0
        ? partial.addons
        : DEFAULT_STORE_DATA.addons,
    coupons: Array.isArray(partial.coupons)
      ? partial.coupons
      : DEFAULT_STORE_DATA.coupons,
    testimonials:
      Array.isArray(partial.testimonials) && partial.testimonials.length > 0
        ? partial.testimonials
        : DEFAULT_STORE_DATA.testimonials,
    orders: (Array.isArray(partial.orders)
      ? partial.orders
      : DEFAULT_STORE_DATA.orders
    ).map((ord) => {
      if (
        ord.id === "TME-1001" &&
        (!ord.proofPages || ord.proofPages.length === 0)
      ) {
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

async function readLegacyBlobOrLocalStore(): Promise<StoreData> {
  if (hasVercelBlob()) {
    try {
      const prefix = getBlobStatePrefix();
      const { blobs } = await list({ prefix, limit: 20 });
      if (blobs.length > 0) {
        const sorted = [...blobs].sort((a, b) =>
          b.pathname.localeCompare(a.pathname)
        );
        const res = await fetch(sorted[0].url, { cache: "no-store" });
        if (res.ok) {
          const parsed = (await res.json()) as Partial<StoreData>;
          return mergeWithDefaults(parsed);
        }
      }
    } catch (err) {
      console.error("Blob legacy read fallback:", err);
    }
  }

  for (const candidate of [LOCAL_STORE_FILE, TMP_STORE_FILE]) {
    try {
      const raw = await fs.readFile(
        /*turbopackIgnore: true*/ candidate,
        "utf-8"
      );
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      return mergeWithDefaults(parsed);
    } catch {
      // Ignore missing local file
    }
  }

  return structuredClone(DEFAULT_STORE_DATA);
}

/**
 * Reads the normalized catalog (`tme_store_settings`, `tme_products`, `tme_packages`,
 * `tme_addons`, `tme_coupons`, `tme_testimonials`) + `tme_orders` from Neon PostgreSQL.
 */
export async function readStore(options?: {
  includeOrders?: boolean;
}): Promise<StoreData> {
  const includeOrders = options?.includeOrders ?? true;

  if (hasNeonDatabase()) {
    try {
      await ensureNeonSchema();
      const sql = getSql();

      const [catalogPayload, orderRows] = await Promise.all([
        readCatalogFromNeon(),
        includeOrders
          ? sql`SELECT payload FROM tme_orders ORDER BY created_at DESC`
          : Promise.resolve([]),
      ]);

      if (!catalogPayload) {
        // Seed normalized tables on first boot
        const seed = await readLegacyBlobOrLocalStore();
        await writeStore(seed);
        return seed;
      }

      const orders = includeOrders
        ? orderRows.map((r) => r.payload as OrderInquiry)
        : [];

      return mergeWithDefaults({
        ...catalogPayload,
        orders,
      });
    } catch (err) {
      console.error("Neon PostgreSQL read fallback:", err);
    }
  }

  return readLegacyBlobOrLocalStore();
}

/**
 * Writes normalized catalog tables + orders cleanly into Neon PostgreSQL.
 */
export async function writeStore(
  nextData: StoreData,
  options?: { pruneDeletedOrders?: boolean; skipOrders?: boolean }
): Promise<StoreData> {
  const normalized = mergeWithDefaults(nextData);

  if (hasNeonDatabase()) {
    try {
      await ensureNeonSchema();
      const sql = getSql();

      await syncCatalogToNeon({
        settings: normalized.settings,
        promoBanner: normalized.promoBanner,
        designs: normalized.designs,
        packages: normalized.packages,
        addons: normalized.addons,
        coupons: normalized.coupons,
        testimonials: normalized.testimonials,
      });

      if (!options?.skipOrders) {
        for (const ord of normalized.orders) {
          await upsertOrderToNeon(ord);
        }

        if (options?.pruneDeletedOrders && normalized.orders.length > 0) {
          const keepIds = normalized.orders.map((o) => o.id);
          await sql`
            DELETE FROM tme_orders
            WHERE NOT (id = ANY(${keepIds}))
          `;
        }
      }

      return normalized;
    } catch (err) {
      console.error("Neon PostgreSQL write fallback:", err);
    }
  }

  // Fallback Cloud Persistence: Vercel Blob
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

      try {
        const { blobs } = await list({ prefix, limit: 25 });
        const sorted = [...blobs].sort((a, b) =>
          b.pathname.localeCompare(a.pathname)
        );
        if (sorted.length > 2) {
          await del(sorted.slice(2).map((b) => b.url));
        }
      } catch {
        // Non-blocking cleanup
      }

      return normalized;
    } catch (err) {
      console.error("Vercel Blob write fallback:", err);
    }
  }

  // Local Dev JSON Persistence
  try {
    await fs.mkdir(/*turbopackIgnore: true*/ LOCAL_DATA_DIR, {
      recursive: true,
    });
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

/**
 * Strictly creates a NEW customer order (collision-safe & idempotent; never overwrites an existing order).
 */
export async function createSingleOrder(
  order: OrderInquiry,
  idempotencyKey?: string
): Promise<{ order: OrderInquiry; deduplicated: boolean }> {
  if (hasNeonDatabase()) {
    return createNewOrderInNeon(order, idempotencyKey);
  }

  const store = await readStore();
  let finalOrder = structuredClone(order);
  if (store.orders.some((o) => o.id.toUpperCase() === finalOrder.id.toUpperCase())) {
    finalOrder = {
      ...finalOrder,
      id: `TME-${1001 + store.orders.length + 1}`,
    };
  }
  store.orders = [finalOrder, ...store.orders];
  await writeStore(store);
  return { order: finalOrder, deduplicated: false };
}

/**
 * Updates an already-authenticated / existing customer order in Neon PostgreSQL.
 */
export async function saveSingleOrder(order: OrderInquiry): Promise<void> {
  if (hasNeonDatabase()) {
    await upsertOrderToNeon(order);
    return;
  }

  const store = await readStore();
  store.orders = [order, ...store.orders.filter((o) => o.id !== order.id)];
  await writeStore(store);
}

/**
 * Fetches a single order by ID directly via indexed SQL query on Neon.
 */
export async function getSingleOrder(
  orderId: string
): Promise<OrderInquiry | null> {
  if (hasNeonDatabase()) {
    const found = await getOrderFromNeonById(orderId);
    if (found) return found;
  }

  const store = await readStore();
  return (
    store.orders.find((o) => o.id.toUpperCase() === orderId.toUpperCase()) ||
    null
  );
}

/**
 * Looks up orders across devices by 10-digit Mobile Number or Email ID.
 */
export async function lookupOrdersByContact(
  contactInput: string
): Promise<OrderInquiry[]> {
  if (hasNeonDatabase()) {
    return findOrdersByMobileOrEmail(contactInput);
  }

  const store = await readStore();
  const trimmed = contactInput.trim();
  if (!trimmed) return [];
  if (trimmed.includes("@")) {
    return store.orders.filter(
      (o) => o.email?.toLowerCase() === trimmed.toLowerCase()
    );
  }
  const targetDigits = normalizePhoneDigits(trimmed);
  if (targetDigits.length < 10) return [];
  return store.orders.filter(
    (o) => normalizePhoneDigits(o.phone).slice(-10) === targetDigits.slice(-10)
  );
}
