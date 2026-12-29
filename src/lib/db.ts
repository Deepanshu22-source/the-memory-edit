import { neon, NeonQueryFunction } from "@neondatabase/serverless";
import { CustomerProfile, OrderInquiry } from "@/types/store";

let _sql: NeonQueryFunction<false, false> | null = null;
let _schemaReadyPromise: Promise<void> | null = null;

export function hasNeonDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export function getSql(): NeonQueryFunction<false, false> {
  if (!_sql) {
    const conn = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!conn) {
      throw new Error("DATABASE_URL is not configured");
    }
    _sql = neon(conn);
  }
  return _sql;
}

export function normalizePhoneDigits(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  // Normalize Indian 10-digit numbers whether entered with +91 / 0 or plain
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export async function ensureNeonSchema(): Promise<void> {
  if (!hasNeonDatabase()) return;
  if (_schemaReadyPromise) return _schemaReadyPromise;

  _schemaReadyPromise = (async () => {
    const sql = getSql();

    // Fast 1-query check: skip DDL round-trips on cold starts when tables & profile columns already exist
    const check = await sql`
      SELECT
        to_regclass('public.tme_catalog_config') AS c,
        to_regclass('public.tme_customers') AS u,
        to_regclass('public.tme_orders') AS o,
        EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'tme_customers'
            AND column_name = 'wishlist'
        ) AS has_profile_cols
    `;
    if (check[0]?.c && check[0]?.u && check[0]?.o && check[0]?.has_profile_cols) {
      return;
    }

    const runDdlSafe = async (fn: () => Promise<unknown>) => {
      try {
        await fn();
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        // Ignore harmless concurrent Postgres CREATE TABLE/INDEX IF NOT EXISTS pg_type race
        if (code !== "23505" && code !== "42P07") throw err;
      }
    };

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_catalog_config (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_customers (
          phone_digits TEXT PRIMARY KEY,
          customer_name TEXT NOT NULL,
          phone_raw TEXT NOT NULL,
          email TEXT,
          address_line1 TEXT,
          address_line2 TEXT,
          city TEXT,
          state TEXT,
          pin_code TEXT,
          total_orders INTEGER NOT NULL DEFAULT 1,
          last_order_id TEXT,
          pin_hash TEXT,
          wishlist JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );

    await runDdlSafe(
      () => sql`
        ALTER TABLE tme_customers
        ADD COLUMN IF NOT EXISTS pin_hash TEXT,
        ADD COLUMN IF NOT EXISTS wishlist JSONB NOT NULL DEFAULT '[]'::jsonb
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE INDEX IF NOT EXISTS idx_tme_customers_email
        ON tme_customers (LOWER(email))
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_orders (
          id TEXT PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          customer_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          phone_digits TEXT NOT NULL,
          email TEXT,
          address_line1 TEXT,
          address_line2 TEXT,
          city TEXT,
          state TEXT,
          pin_code TEXT,
          status TEXT NOT NULL DEFAULT 'new',
          final_total INTEGER NOT NULL DEFAULT 0,
          courier_name TEXT,
          tracking_number TEXT,
          tracking_url TEXT,
          payload JSONB NOT NULL
        )
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE INDEX IF NOT EXISTS idx_tme_orders_phone_digits
        ON tme_orders (phone_digits)
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE INDEX IF NOT EXISTS idx_tme_orders_email
        ON tme_orders (LOWER(email))
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE INDEX IF NOT EXISTS idx_tme_orders_created_at
        ON tme_orders (created_at DESC)
      `
    );
  })().catch((err) => {
    _schemaReadyPromise = null;
    throw err;
  });

  return _schemaReadyPromise;
}

export async function upsertOrderToNeon(order: OrderInquiry): Promise<void> {
  if (!hasNeonDatabase()) return;
  await ensureNeonSchema();
  const sql = getSql();

  const phoneDigits = normalizePhoneDigits(order.phone) || order.id;
  const emailClean = order.email?.trim().toLowerCase() || null;
  const createdAt = order.createdAt || new Date().toISOString();
  const payloadJson = JSON.stringify(order);

  await sql`
    INSERT INTO tme_orders (
      id,
      created_at,
      updated_at,
      customer_name,
      phone,
      phone_digits,
      email,
      address_line1,
      address_line2,
      city,
      state,
      pin_code,
      status,
      final_total,
      courier_name,
      tracking_number,
      tracking_url,
      payload
    ) VALUES (
      ${order.id},
      ${createdAt},
      NOW(),
      ${order.customerName},
      ${order.phone},
      ${phoneDigits},
      ${emailClean},
      ${order.addressLine1 || null},
      ${order.addressLine2 || null},
      ${order.city || null},
      ${order.state || null},
      ${order.pinCode || null},
      ${order.status || "new"},
      ${Math.round(order.finalTotal || 0)},
      ${order.courierName || null},
      ${order.trackingNumber || null},
      ${order.trackingUrl || null},
      ${payloadJson}::jsonb
    )
    ON CONFLICT (id) DO UPDATE SET
      updated_at = NOW(),
      customer_name = EXCLUDED.customer_name,
      phone = EXCLUDED.phone,
      phone_digits = EXCLUDED.phone_digits,
      email = COALESCE(EXCLUDED.email, tme_orders.email),
      address_line1 = COALESCE(EXCLUDED.address_line1, tme_orders.address_line1),
      address_line2 = COALESCE(EXCLUDED.address_line2, tme_orders.address_line2),
      city = COALESCE(EXCLUDED.city, tme_orders.city),
      state = COALESCE(EXCLUDED.state, tme_orders.state),
      pin_code = COALESCE(EXCLUDED.pin_code, tme_orders.pin_code),
      status = EXCLUDED.status,
      final_total = EXCLUDED.final_total,
      courier_name = EXCLUDED.courier_name,
      tracking_number = EXCLUDED.tracking_number,
      tracking_url = EXCLUDED.tracking_url,
      payload = EXCLUDED.payload
  `;

  if (normalizePhoneDigits(order.phone).length >= 7) {
    await sql`
      INSERT INTO tme_customers (
        phone_digits,
        customer_name,
        phone_raw,
        email,
        address_line1,
        address_line2,
        city,
        state,
        pin_code,
        total_orders,
        last_order_id,
        created_at,
        updated_at
      ) VALUES (
        ${phoneDigits},
        ${order.customerName},
        ${order.phone},
        ${emailClean},
        ${order.addressLine1 || null},
        ${order.addressLine2 || null},
        ${order.city || null},
        ${order.state || null},
        ${order.pinCode || null},
        1,
        ${order.id},
        NOW(),
        NOW()
      )
      ON CONFLICT (phone_digits) DO UPDATE SET
        customer_name = EXCLUDED.customer_name,
        phone_raw = EXCLUDED.phone_raw,
        email = COALESCE(EXCLUDED.email, tme_customers.email),
        address_line1 = COALESCE(EXCLUDED.address_line1, tme_customers.address_line1),
        address_line2 = COALESCE(EXCLUDED.address_line2, tme_customers.address_line2),
        city = COALESCE(EXCLUDED.city, tme_customers.city),
        state = COALESCE(EXCLUDED.state, tme_customers.state),
        pin_code = COALESCE(EXCLUDED.pin_code, tme_customers.pin_code),
        last_order_id = EXCLUDED.last_order_id,
        updated_at = NOW(),
        total_orders = (
          SELECT COUNT(*)::int FROM tme_orders WHERE phone_digits = ${phoneDigits}
        )
    `;
  }
}

export async function getOrderFromNeonById(
  orderId: string
): Promise<OrderInquiry | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT payload
    FROM tme_orders
    WHERE UPPER(id) = UPPER(${orderId.trim()})
    LIMIT 1
  `;
  if (!rows || rows.length === 0) return null;
  return rows[0].payload as OrderInquiry;
}

export async function findOrdersByMobileOrEmail(
  contactInput: string
): Promise<OrderInquiry[]> {
  if (!hasNeonDatabase()) return [];
  await ensureNeonSchema();
  const sql = getSql();

  const trimmed = contactInput.trim();
  if (!trimmed) return [];

  if (trimmed.includes("@")) {
    const emailLower = trimmed.toLowerCase();
    const rows = await sql`
      SELECT payload
      FROM tme_orders
      WHERE LOWER(email) = ${emailLower}
      ORDER BY created_at DESC
      LIMIT 20
    `;
    return rows.map((r) => r.payload as OrderInquiry);
  }

  const digits = normalizePhoneDigits(trimmed);
  if (digits.length < 10) return [];

  const rows = await sql`
    SELECT payload
    FROM tme_orders
    WHERE phone_digits = ${digits}
       OR RIGHT(phone_digits, 10) = ${digits.slice(-10)}
    ORDER BY created_at DESC
    LIMIT 20
  `;
  return rows.map((r) => r.payload as OrderInquiry);
}

export interface RawCustomerRow {
  phone_digits: string;
  customer_name: string;
  phone_raw: string;
  email: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  pin_code: string | null;
  total_orders: number;
  pin_hash: string | null;
  wishlist: string[] | null;
}

export function mapRowToCustomerProfile(row: RawCustomerRow): CustomerProfile {
  return {
    phoneDigits: row.phone_digits,
    customerName: row.customer_name,
    phone: row.phone_raw,
    email: row.email || undefined,
    addressLine1: row.address_line1 || undefined,
    addressLine2: row.address_line2 || undefined,
    city: row.city || undefined,
    state: row.state || undefined,
    pinCode: row.pin_code || undefined,
    wishlist: Array.isArray(row.wishlist) ? row.wishlist : [],
    totalOrders: row.total_orders || 0,
  };
}

export async function getCustomerRowByPhone(
  phoneInput: string
): Promise<RawCustomerRow | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();
  const digits = normalizePhoneDigits(phoneInput);
  if (digits.length < 10) return null;

  const rows = await sql`
    SELECT
      phone_digits,
      customer_name,
      phone_raw,
      email,
      address_line1,
      address_line2,
      city,
      state,
      pin_code,
      total_orders,
      pin_hash,
      wishlist
    FROM tme_customers
    WHERE phone_digits = ${digits}
    LIMIT 1
  `;
  if (!rows || rows.length === 0) return null;
  return rows[0] as unknown as RawCustomerRow;
}

export async function upsertCustomerProfileInNeon(params: {
  phoneDigits: string;
  customerName: string;
  phoneRaw: string;
  email?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  pinHash?: string;
  wishlist?: string[];
}): Promise<CustomerProfile | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();

  const wishlistJson = JSON.stringify(params.wishlist || []);
  const hasWishlistParam = Array.isArray(params.wishlist);

  const rows = await sql`
    INSERT INTO tme_customers (
      phone_digits,
      customer_name,
      phone_raw,
      email,
      address_line1,
      address_line2,
      city,
      state,
      pin_code,
      total_orders,
      pin_hash,
      wishlist,
      created_at,
      updated_at
    ) VALUES (
      ${params.phoneDigits},
      ${params.customerName},
      ${params.phoneRaw},
      ${params.email?.trim().toLowerCase() || null},
      ${params.addressLine1?.trim() || null},
      ${params.addressLine2?.trim() || null},
      ${params.city?.trim() || null},
      ${params.state?.trim() || null},
      ${params.pinCode?.trim() || null},
      (SELECT COUNT(*)::int FROM tme_orders WHERE phone_digits = ${params.phoneDigits}),
      ${params.pinHash || null},
      ${wishlistJson}::jsonb,
      NOW(),
      NOW()
    )
    ON CONFLICT (phone_digits) DO UPDATE SET
      customer_name = EXCLUDED.customer_name,
      phone_raw = EXCLUDED.phone_raw,
      email = COALESCE(EXCLUDED.email, tme_customers.email),
      address_line1 = COALESCE(EXCLUDED.address_line1, tme_customers.address_line1),
      address_line2 = COALESCE(EXCLUDED.address_line2, tme_customers.address_line2),
      city = COALESCE(EXCLUDED.city, tme_customers.city),
      state = COALESCE(EXCLUDED.state, tme_customers.state),
      pin_code = COALESCE(EXCLUDED.pin_code, tme_customers.pin_code),
      pin_hash = COALESCE(EXCLUDED.pin_hash, tme_customers.pin_hash),
      wishlist = CASE
        WHEN ${hasWishlistParam} THEN EXCLUDED.wishlist
        ELSE tme_customers.wishlist
      END,
      total_orders = (
        SELECT COUNT(*)::int FROM tme_orders WHERE phone_digits = ${params.phoneDigits}
      ),
      updated_at = NOW()
    RETURNING
      phone_digits,
      customer_name,
      phone_raw,
      email,
      address_line1,
      address_line2,
      city,
      state,
      pin_code,
      total_orders,
      pin_hash,
      wishlist
  `;

  if (!rows || rows.length === 0) return null;
  return mapRowToCustomerProfile(rows[0] as unknown as RawCustomerRow);
}
