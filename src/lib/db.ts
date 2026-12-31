import { neon, NeonQueryFunction } from "@neondatabase/serverless";
import {
  BrandSettings,
  CustomerProfile,
  DiscountCoupon,
  FriendWishItem,
  MagazineDesign,
  OrderInquiry,
  PromoBanner,
  ProofFeedbackItem,
  ServiceAddon,
  ServicePackage,
  StoreData,
  Testimonial,
} from "@/types/store";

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
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

function derivePaymentStatus(order: OrderInquiry): string {
  if (order.paymentVerified) return "verified";
  if (
    order.paymentOption === "slot_advance" &&
    (order.paymentUtr || order.paymentScreenshotUrl)
  ) {
    return "advance_submitted";
  }
  if (
    order.paymentOption === "full_upi" &&
    (order.paymentUtr || order.paymentScreenshotUrl)
  ) {
    return "paid_unverified";
  }
  return "pending";
}

function extractOrderNumber(orderId: string): number | null {
  const m = orderId.match(/^TME-(\d+)$/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

export async function ensureNeonSchema(): Promise<void> {
  if (!hasNeonDatabase()) return;
  if (_schemaReadyPromise) return _schemaReadyPromise;

  _schemaReadyPromise = (async () => {
    const sql = getSql();

    // Fast single-query check on cold start when all 13 enterprise tables already exist
    const check = await sql`
      SELECT
        to_regclass('public.tme_store_settings') AS s,
        to_regclass('public.tme_products') AS pr,
        to_regclass('public.tme_packages') AS pk,
        to_regclass('public.tme_addons') AS ad,
        to_regclass('public.tme_coupons') AS cp,
        to_regclass('public.tme_testimonials') AS ts,
        to_regclass('public.tme_customers') AS cu,
        to_regclass('public.tme_orders') AS o,
        to_regclass('public.tme_order_media') AS om,
        to_regclass('public.tme_order_wishes') AS ow,
        to_regclass('public.tme_payment_transactions') AS pt,
        to_regclass('public.tme_audit_logs') AS al,
        to_regclass('public.tme_rate_limits') AS rl,
        EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'tme_orders'
            AND column_name = 'idempotency_key'
        ) AS has_v2_order_cols
    `;

    const row = check[0];
    if (
      row?.s &&
      row?.pr &&
      row?.pk &&
      row?.ad &&
      row?.cp &&
      row?.ts &&
      row?.cu &&
      row?.o &&
      row?.om &&
      row?.ow &&
      row?.pt &&
      row?.al &&
      row?.rl &&
      row?.has_v2_order_cols
    ) {
      return;
    }

    const runDdlSafe = async (fn: () => Promise<unknown>) => {
      try {
        await fn();
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code !== "23505" && code !== "42P07" && code !== "42710") {
          throw err;
        }
      }
    };

    await runDdlSafe(
      () =>
        sql`CREATE SEQUENCE IF NOT EXISTS tme_order_seq START WITH 1002 INCREMENT BY 1`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_store_settings (
          id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
          brand_name TEXT NOT NULL,
          tagline TEXT NOT NULL,
          sub_tagline TEXT NOT NULL,
          instagram_handle TEXT NOT NULL,
          whatsapp_number TEXT NOT NULL DEFAULT '',
          support_email TEXT NOT NULL DEFAULT 'thememoryedit.in@gmail.com',
          business_address TEXT NOT NULL DEFAULT 'India (PAN-India Studio Dispatch)',
          extra_spread_price INTEGER NOT NULL DEFAULT 120 CHECK (extra_spread_price >= 0),
          shipping_charge INTEGER NOT NULL DEFAULT 79 CHECK (shipping_charge >= 0),
          free_shipping_bulk_qty INTEGER NOT NULL DEFAULT 3 CHECK (free_shipping_bulk_qty >= 1),
          shipping_note TEXT NOT NULL,
          privacy_promise TEXT NOT NULL,
          weekly_slots_total INTEGER NOT NULL DEFAULT 8 CHECK (weekly_slots_total >= 1),
          weekly_slots_remaining INTEGER NOT NULL DEFAULT 3 CHECK (weekly_slots_remaining >= 0),
          batch_label TEXT NOT NULL,
          standard_proof_days INTEGER NOT NULL DEFAULT 3 CHECK (standard_proof_days >= 1),
          standard_delivery_days INTEGER NOT NULL DEFAULT 7 CHECK (standard_delivery_days >= 1),
          upi_id TEXT NOT NULL DEFAULT '',
          upi_payee_name TEXT NOT NULL DEFAULT 'The Memory Edit',
          slot_advance_amount INTEGER NOT NULL DEFAULT 299 CHECK (slot_advance_amount >= 0),
          notification_webhook_url TEXT NOT NULL DEFAULT '',
          telegram_bot_token TEXT NOT NULL DEFAULT '',
          telegram_chat_id TEXT NOT NULL DEFAULT '',
          promo_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          promo_badge TEXT NOT NULL DEFAULT '',
          promo_message TEXT NOT NULL DEFAULT '',
          promo_coupon_code TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_products (
          id TEXT PRIMARY KEY,
          seo_slug TEXT UNIQUE,
          title TEXT NOT NULL,
          subtitle TEXT NOT NULL,
          category TEXT NOT NULL,
          tagline TEXT NOT NULL,
          description TEXT NOT NULL,
          cover_image TEXT NOT NULL,
          back_cover_image TEXT,
          full_bleed_cover BOOLEAN NOT NULL DEFAULT FALSE,
          instagram_url TEXT,
          cover_bg TEXT NOT NULL,
          accent_color TEXT NOT NULL,
          spine_color TEXT NOT NULL,
          badge TEXT,
          starting_price INTEGER NOT NULL CHECK (starting_price >= 0),
          recommended_pages INTEGER NOT NULL CHECK (recommended_pages > 0),
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          spreads JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_products_active_sort ON tme_products (is_active, sort_order)`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_products_category ON tme_products (category)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_packages (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          tagline TEXT NOT NULL,
          pages INTEGER NOT NULL CHECK (pages > 0),
          sides INTEGER NOT NULL CHECK (sides > 0),
          price INTEGER NOT NULL CHECK (price >= 0),
          original_price INTEGER CHECK (original_price IS NULL OR original_price >= 0),
          delivery_days TEXT NOT NULL,
          features JSONB NOT NULL DEFAULT '[]'::jsonb,
          is_popular BOOLEAN NOT NULL DEFAULT FALSE,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_packages_active_sort ON tme_packages (is_active, sort_order, price)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_addons (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT NOT NULL,
          price INTEGER NOT NULL CHECK (price >= 0),
          badge TEXT,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_coupons (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'flat')),
          discount_value INTEGER NOT NULL CHECK (discount_value >= 0),
          min_order_amount INTEGER NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
          max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
          used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
          label TEXT NOT NULL,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          expires_at TIMESTAMPTZ,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_coupons_upper_code ON tme_coupons (UPPER(code))`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_testimonials (
          id TEXT PRIMARY KEY,
          customer_name TEXT NOT NULL,
          city TEXT NOT NULL,
          occasion TEXT NOT NULL,
          edition_title TEXT NOT NULL,
          quote TEXT NOT NULL,
          rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
          private_order BOOLEAN NOT NULL DEFAULT FALSE,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
          total_orders INTEGER NOT NULL DEFAULT 0,
          lifetime_spend INTEGER NOT NULL DEFAULT 0,
          last_order_id TEXT,
          pin_hash TEXT,
          wishlist JSONB NOT NULL DEFAULT '[]'::jsonb,
          last_login_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () => sql`
        ALTER TABLE tme_customers
        ADD COLUMN IF NOT EXISTS pin_hash TEXT,
        ADD COLUMN IF NOT EXISTS wishlist JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS lifetime_spend INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_customers_email ON tme_customers (LOWER(email))`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_orders (
          id TEXT PRIMARY KEY,
          order_number INTEGER,
          idempotency_key TEXT UNIQUE,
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
          occasion TEXT,
          occasion_date TEXT,
          product_id TEXT,
          design_title TEXT,
          package_id TEXT,
          package_name TEXT,
          total_pages INTEGER,
          extra_pages INTEGER NOT NULL DEFAULT 0,
          copies INTEGER NOT NULL DEFAULT 1,
          keep_private BOOLEAN NOT NULL DEFAULT FALSE,
          coupon_code TEXT,
          subtotal INTEGER NOT NULL DEFAULT 0,
          shipping_cost INTEGER NOT NULL DEFAULT 0,
          discount_amount INTEGER NOT NULL DEFAULT 0,
          final_total INTEGER NOT NULL DEFAULT 0,
          payment_option TEXT NOT NULL DEFAULT 'pay_after_dm',
          payment_status TEXT NOT NULL DEFAULT 'pending',
          payment_utr TEXT,
          status TEXT NOT NULL DEFAULT 'new',
          proof_status TEXT NOT NULL DEFAULT 'not_uploaded',
          courier_name TEXT,
          tracking_number TEXT,
          tracking_url TEXT,
          payload JSONB NOT NULL
        )
      `
    );

    await runDdlSafe(
      () => sql`
        ALTER TABLE tme_orders
        ADD COLUMN IF NOT EXISTS order_number INTEGER,
        ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
        ADD COLUMN IF NOT EXISTS occasion TEXT,
        ADD COLUMN IF NOT EXISTS occasion_date TEXT,
        ADD COLUMN IF NOT EXISTS product_id TEXT,
        ADD COLUMN IF NOT EXISTS design_title TEXT,
        ADD COLUMN IF NOT EXISTS package_id TEXT,
        ADD COLUMN IF NOT EXISTS package_name TEXT,
        ADD COLUMN IF NOT EXISTS total_pages INTEGER,
        ADD COLUMN IF NOT EXISTS extra_pages INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS copies INTEGER NOT NULL DEFAULT 1,
        ADD COLUMN IF NOT EXISTS keep_private BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS coupon_code TEXT,
        ADD COLUMN IF NOT EXISTS subtotal INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS shipping_cost INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS discount_amount INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS payment_option TEXT NOT NULL DEFAULT 'pay_after_dm',
        ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending',
        ADD COLUMN IF NOT EXISTS payment_utr TEXT,
        ADD COLUMN IF NOT EXISTS proof_status TEXT NOT NULL DEFAULT 'not_uploaded'
      `
    );

    await runDdlSafe(
      () =>
        sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_tme_orders_idempotency_key ON tme_orders (idempotency_key) WHERE idempotency_key IS NOT NULL`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_orders_phone_digits ON tme_orders (phone_digits)`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_orders_phone_created ON tme_orders (phone_digits, created_at DESC)`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_orders_status_created ON tme_orders (status, created_at DESC)`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_orders_email ON tme_orders (LOWER(email))`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_orders_created_at ON tme_orders (created_at DESC)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_order_media (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES tme_orders(id) ON DELETE CASCADE,
          media_kind TEXT NOT NULL CHECK (media_kind IN ('customer_photo', 'payment_screenshot', 'proof_page')),
          file_url TEXT NOT NULL,
          file_name TEXT,
          caption TEXT,
          page_number INTEGER,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_order_media_order ON tme_order_media (order_id, media_kind)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_order_wishes (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES tme_orders(id) ON DELETE CASCADE,
          entry_type TEXT NOT NULL CHECK (entry_type IN ('friend_wish', 'proof_feedback')),
          author_name TEXT NOT NULL,
          relation_or_role TEXT,
          page_number INTEGER,
          message TEXT NOT NULL,
          photo_url TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_order_wishes_order ON tme_order_wishes (order_id, entry_type, created_at)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_payment_transactions (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES tme_orders(id) ON DELETE CASCADE,
          gateway TEXT NOT NULL CHECK (gateway IN ('upi_manual', 'cashfree', 'pay_after_dm')),
          gateway_order_id TEXT UNIQUE,
          gateway_payment_id TEXT UNIQUE,
          utr_reference TEXT,
          amount_inr INTEGER NOT NULL DEFAULT 0 CHECK (amount_inr >= 0),
          currency TEXT NOT NULL DEFAULT 'INR',
          status TEXT NOT NULL CHECK (status IN ('initiated', 'submitted', 'captured', 'failed', 'refunded')),
          screenshot_url TEXT,
          raw_webhook JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_payments_order ON tme_payment_transactions (order_id, created_at DESC)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_audit_logs (
          id BIGSERIAL PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'customer', 'system')),
          actor_id TEXT NOT NULL,
          action TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT,
          ip_address TEXT,
          metadata JSONB NOT NULL DEFAULT '{}'::jsonb
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_audit_created ON tme_audit_logs (created_at DESC)`
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_audit_entity ON tme_audit_logs (entity_type, entity_id)`
    );

    await runDdlSafe(
      () => sql`
        CREATE TABLE IF NOT EXISTS tme_rate_limits (
          key TEXT PRIMARY KEY,
          hit_count INTEGER NOT NULL DEFAULT 1,
          window_reset_at TIMESTAMPTZ NOT NULL
        )
      `
    );
    await runDdlSafe(
      () =>
        sql`CREATE INDEX IF NOT EXISTS idx_tme_rate_limits_expiry ON tme_rate_limits (window_reset_at)`
    );
  })().catch((err) => {
    _schemaReadyPromise = null;
    throw err;
  });

  return _schemaReadyPromise;
}

// ============================================================================
// NORMALIZED CATALOG READ & WRITE (SINGLE SQL ROUND-TRIP)
// ============================================================================

export async function readCatalogFromNeon(): Promise<Omit<
  StoreData,
  "orders"
> | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT
      (SELECT row_to_json(s) FROM tme_store_settings s WHERE s.id = 'default') AS settings_row,
      COALESCE(
        (SELECT json_agg(p ORDER BY p.sort_order ASC, p.created_at ASC) FROM tme_products p),
        '[]'::json
      ) AS products,
      COALESCE(
        (SELECT json_agg(pkg ORDER BY pkg.sort_order ASC, pkg.price ASC) FROM tme_packages pkg),
        '[]'::json
      ) AS packages,
      COALESCE(
        (SELECT json_agg(a ORDER BY a.sort_order ASC, a.price ASC) FROM tme_addons a),
        '[]'::json
      ) AS addons,
      COALESCE(
        (SELECT json_agg(c ORDER BY c.code ASC) FROM tme_coupons c),
        '[]'::json
      ) AS coupons,
      COALESCE(
        (SELECT json_agg(t ORDER BY t.sort_order ASC, t.created_at ASC) FROM tme_testimonials t),
        '[]'::json
      ) AS testimonials
  `;

  const res = rows?.[0];
  if (!res || !res.settings_row) {
    // Check legacy tme_catalog_config if relational tables haven't been seeded yet
    const legacyCheck = await sql`
      SELECT to_regclass('public.tme_catalog_config') AS has_legacy
    `;
    if (legacyCheck[0]?.has_legacy) {
      const legacy = await sql`
        SELECT payload FROM tme_catalog_config WHERE id = 'primary' LIMIT 1
      `;
      if (legacy.length > 0 && legacy[0].payload) {
        return legacy[0].payload as Omit<StoreData, "orders">;
      }
    }
    return null;
  }

  const s = res.settings_row as Record<string, unknown>;
  const settings: BrandSettings = {
    brandName: String(s.brand_name || "The Memory Edit"),
    tagline: String(s.tagline || ""),
    subTagline: String(s.sub_tagline || ""),
    instagramHandle: String(s.instagram_handle || "the.memoryedit.in"),
    whatsappNumber: String(s.whatsapp_number || ""),
    supportEmail: String(s.support_email || "thememoryedit.in@gmail.com"),
    businessAddress: String(
      s.business_address || "India (PAN-India Studio Dispatch)"
    ),
    extraSpreadPrice: Number(s.extra_spread_price ?? 120),
    shippingCharge: Number(s.shipping_charge ?? 79),
    freeShippingBulkQty: Number(s.free_shipping_bulk_qty ?? 3),
    shippingNote: String(s.shipping_note || ""),
    privacyPromise: String(s.privacy_promise || ""),
    weeklySlotsTotal: Number(s.weekly_slots_total ?? 8),
    weeklySlotsRemaining: Number(s.weekly_slots_remaining ?? 3),
    batchLabel: String(s.batch_label || ""),
    standardProofDays: Number(s.standard_proof_days ?? 3),
    standardDeliveryDays: Number(s.standard_delivery_days ?? 7),
    upiId: String(s.upi_id || ""),
    upiPayeeName: String(s.upi_payee_name || "The Memory Edit"),
    slotAdvanceAmount: Number(s.slot_advance_amount ?? 299),
    notificationWebhookUrl: String(s.notification_webhook_url || ""),
    telegramBotToken: String(s.telegram_bot_token || ""),
    telegramChatId: String(s.telegram_chat_id || ""),
  };

  const promoBanner: PromoBanner = {
    enabled: Boolean(s.promo_enabled),
    badge: String(s.promo_badge || ""),
    message: String(s.promo_message || ""),
    couponCode: String(s.promo_coupon_code || ""),
  };

  const designs: MagazineDesign[] = (
    (res.products as Record<string, unknown>[]) || []
  ).map((p) => ({
    id: String(p.id),
    seoSlug: p.seo_slug ? String(p.seo_slug) : undefined,
    title: String(p.title),
    subtitle: String(p.subtitle),
    category: String(p.category),
    tagline: String(p.tagline),
    description: String(p.description),
    coverImage: String(p.cover_image),
    backCoverImage: p.back_cover_image ? String(p.back_cover_image) : undefined,
    fullBleedCover: Boolean(p.full_bleed_cover),
    instagramUrl: p.instagram_url ? String(p.instagram_url) : undefined,
    coverBg: String(p.cover_bg),
    accentColor: String(p.accent_color),
    spineColor: String(p.spine_color),
    badge: p.badge ? String(p.badge) : undefined,
    startingPrice: Number(p.starting_price ?? 499),
    recommendedPages: Number(p.recommended_pages ?? 8),
    active: Boolean(p.is_active),
    featured: Boolean(p.is_featured),
    spreads: Array.isArray(p.spreads) ? (p.spreads as MagazineDesign["spreads"]) : [],
  }));

  const packages: ServicePackage[] = (
    (res.packages as Record<string, unknown>[]) || []
  ).map((pkg) => ({
    id: String(pkg.id),
    name: String(pkg.name),
    tagline: String(pkg.tagline),
    pages: Number(pkg.pages),
    sides: Number(pkg.sides || Number(pkg.pages) * 2),
    price: Number(pkg.price),
    originalPrice:
      pkg.original_price !== null && pkg.original_price !== undefined
        ? Number(pkg.original_price)
        : undefined,
    deliveryDays: String(pkg.delivery_days),
    features: Array.isArray(pkg.features) ? pkg.features.map(String) : [],
    popular: Boolean(pkg.is_popular),
    active: Boolean(pkg.is_active),
  }));

  const addons: ServiceAddon[] = (
    (res.addons as Record<string, unknown>[]) || []
  ).map((a) => ({
    id: String(a.id),
    name: String(a.name),
    description: String(a.description),
    price: Number(a.price),
    badge: a.badge ? String(a.badge) : undefined,
    active: Boolean(a.is_active),
  }));

  const coupons: DiscountCoupon[] = (
    (res.coupons as Record<string, unknown>[]) || []
  ).map((c) => ({
    id: String(c.id),
    code: String(c.code),
    type: c.discount_type === "flat" ? "flat" : "percentage",
    value: Number(c.discount_value),
    minOrderAmount: Number(c.min_order_amount ?? 0),
    label: String(c.label),
    active: Boolean(c.is_active),
  }));

  const testimonials: Testimonial[] = (
    (res.testimonials as Record<string, unknown>[]) || []
  ).map((t) => ({
    id: String(t.id),
    customerName: String(t.customer_name),
    city: String(t.city),
    occasion: String(t.occasion),
    editionTitle: String(t.edition_title),
    quote: String(t.quote),
    rating: Number(t.rating ?? 5),
    privateOrder: Boolean(t.private_order),
    active: Boolean(t.is_active),
  }));

  return {
    settings,
    promoBanner,
    designs,
    packages,
    addons,
    coupons,
    testimonials,
  };
}

export async function syncCatalogToNeon(
  catalog: Omit<StoreData, "orders">
): Promise<void> {
  if (!hasNeonDatabase()) return;
  await ensureNeonSchema();
  const sql = getSql();
  const s = catalog.settings;
  const pb = catalog.promoBanner;

  await sql`
    INSERT INTO tme_store_settings (
      id,
      brand_name,
      tagline,
      sub_tagline,
      instagram_handle,
      whatsapp_number,
      support_email,
      business_address,
      extra_spread_price,
      shipping_charge,
      free_shipping_bulk_qty,
      shipping_note,
      privacy_promise,
      weekly_slots_total,
      weekly_slots_remaining,
      batch_label,
      standard_proof_days,
      standard_delivery_days,
      upi_id,
      upi_payee_name,
      slot_advance_amount,
      notification_webhook_url,
      telegram_bot_token,
      telegram_chat_id,
      promo_enabled,
      promo_badge,
      promo_message,
      promo_coupon_code,
      updated_at
    ) VALUES (
      'default',
      ${s.brandName},
      ${s.tagline},
      ${s.subTagline},
      ${s.instagramHandle},
      ${s.whatsappNumber || ""},
      ${s.supportEmail || "thememoryedit.in@gmail.com"},
      ${s.businessAddress || "India (PAN-India Studio Dispatch)"},
      ${Math.max(0, Math.round(s.extraSpreadPrice || 0))},
      ${Math.max(0, Math.round(s.shippingCharge ?? 79))},
      ${Math.max(1, Math.round(s.freeShippingBulkQty ?? 3))},
      ${s.shippingNote},
      ${s.privacyPromise},
      ${Math.max(1, Math.round(s.weeklySlotsTotal || 8))},
      ${Math.max(0, Math.round(s.weeklySlotsRemaining ?? 3))},
      ${s.batchLabel},
      ${Math.max(1, Math.round(s.standardProofDays || 3))},
      ${Math.max(1, Math.round(s.standardDeliveryDays || 7))},
      ${s.upiId || ""},
      ${s.upiPayeeName || "The Memory Edit"},
      ${Math.max(0, Math.round(s.slotAdvanceAmount || 0))},
      ${s.notificationWebhookUrl || ""},
      ${s.telegramBotToken || ""},
      ${s.telegramChatId || ""},
      ${Boolean(pb.enabled)},
      ${pb.badge || ""},
      ${pb.message || ""},
      ${pb.couponCode || ""},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      brand_name = EXCLUDED.brand_name,
      tagline = EXCLUDED.tagline,
      sub_tagline = EXCLUDED.sub_tagline,
      instagram_handle = EXCLUDED.instagram_handle,
      whatsapp_number = EXCLUDED.whatsapp_number,
      support_email = EXCLUDED.support_email,
      business_address = EXCLUDED.business_address,
      extra_spread_price = EXCLUDED.extra_spread_price,
      shipping_charge = EXCLUDED.shipping_charge,
      free_shipping_bulk_qty = EXCLUDED.free_shipping_bulk_qty,
      shipping_note = EXCLUDED.shipping_note,
      privacy_promise = EXCLUDED.privacy_promise,
      weekly_slots_total = EXCLUDED.weekly_slots_total,
      weekly_slots_remaining = EXCLUDED.weekly_slots_remaining,
      batch_label = EXCLUDED.batch_label,
      standard_proof_days = EXCLUDED.standard_proof_days,
      standard_delivery_days = EXCLUDED.standard_delivery_days,
      upi_id = EXCLUDED.upi_id,
      upi_payee_name = EXCLUDED.upi_payee_name,
      slot_advance_amount = EXCLUDED.slot_advance_amount,
      notification_webhook_url = EXCLUDED.notification_webhook_url,
      telegram_bot_token = EXCLUDED.telegram_bot_token,
      telegram_chat_id = EXCLUDED.telegram_chat_id,
      promo_enabled = EXCLUDED.promo_enabled,
      promo_badge = EXCLUDED.promo_badge,
      promo_message = EXCLUDED.promo_message,
      promo_coupon_code = EXCLUDED.promo_coupon_code,
      updated_at = NOW()
  `;

  // Sync Products
  for (let i = 0; i < catalog.designs.length; i++) {
    const d = catalog.designs[i];
    const spreadsJson = JSON.stringify(d.spreads || []);
    await sql`
      INSERT INTO tme_products (
        id,
        seo_slug,
        title,
        subtitle,
        category,
        tagline,
        description,
        cover_image,
        back_cover_image,
        full_bleed_cover,
        instagram_url,
        cover_bg,
        accent_color,
        spine_color,
        badge,
        starting_price,
        recommended_pages,
        is_active,
        is_featured,
        sort_order,
        spreads,
        updated_at
      ) VALUES (
        ${d.id},
        ${d.seoSlug || null},
        ${d.title},
        ${d.subtitle},
        ${d.category},
        ${d.tagline},
        ${d.description},
        ${d.coverImage},
        ${d.backCoverImage || null},
        ${Boolean(d.fullBleedCover)},
        ${d.instagramUrl || null},
        ${d.coverBg},
        ${d.accentColor},
        ${d.spineColor},
        ${d.badge || null},
        ${Math.max(0, Math.round(d.startingPrice || 499))},
        ${Math.max(1, Math.round(d.recommendedPages || 8))},
        ${Boolean(d.active)},
        ${Boolean(d.featured)},
        ${i},
        ${spreadsJson}::jsonb,
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        seo_slug = EXCLUDED.seo_slug,
        title = EXCLUDED.title,
        subtitle = EXCLUDED.subtitle,
        category = EXCLUDED.category,
        tagline = EXCLUDED.tagline,
        description = EXCLUDED.description,
        cover_image = EXCLUDED.cover_image,
        back_cover_image = EXCLUDED.back_cover_image,
        full_bleed_cover = EXCLUDED.full_bleed_cover,
        instagram_url = EXCLUDED.instagram_url,
        cover_bg = EXCLUDED.cover_bg,
        accent_color = EXCLUDED.accent_color,
        spine_color = EXCLUDED.spine_color,
        badge = EXCLUDED.badge,
        starting_price = EXCLUDED.starting_price,
        recommended_pages = EXCLUDED.recommended_pages,
        is_active = EXCLUDED.is_active,
        is_featured = EXCLUDED.is_featured,
        sort_order = EXCLUDED.sort_order,
        spreads = EXCLUDED.spreads,
        updated_at = NOW()
    `;
  }
  if (catalog.designs.length > 0) {
    const ids = catalog.designs.map((d) => d.id);
    await sql`DELETE FROM tme_products WHERE NOT (id = ANY(${ids}))`;
  }

  // Sync Packages
  for (let i = 0; i < catalog.packages.length; i++) {
    const pkg = catalog.packages[i];
    const pages = Math.max(1, Math.round(pkg.pages || 4));
    const sides = Math.max(1, Math.round(pkg.sides || pages * 2));
    const featuresJson = JSON.stringify(pkg.features || []);
    await sql`
      INSERT INTO tme_packages (
        id,
        name,
        tagline,
        pages,
        sides,
        price,
        original_price,
        delivery_days,
        features,
        is_popular,
        is_active,
        sort_order,
        updated_at
      ) VALUES (
        ${pkg.id},
        ${pkg.name},
        ${pkg.tagline},
        ${pages},
        ${sides},
        ${Math.max(0, Math.round(pkg.price || 0))},
        ${
          pkg.originalPrice !== undefined
            ? Math.max(0, Math.round(pkg.originalPrice))
            : null
        },
        ${pkg.deliveryDays},
        ${featuresJson}::jsonb,
        ${Boolean(pkg.popular)},
        ${Boolean(pkg.active)},
        ${i},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        tagline = EXCLUDED.tagline,
        pages = EXCLUDED.pages,
        sides = EXCLUDED.sides,
        price = EXCLUDED.price,
        original_price = EXCLUDED.original_price,
        delivery_days = EXCLUDED.delivery_days,
        features = EXCLUDED.features,
        is_popular = EXCLUDED.is_popular,
        is_active = EXCLUDED.is_active,
        sort_order = EXCLUDED.sort_order,
        updated_at = NOW()
    `;
  }
  if (catalog.packages.length > 0) {
    const ids = catalog.packages.map((p) => p.id);
    await sql`DELETE FROM tme_packages WHERE NOT (id = ANY(${ids}))`;
  }

  // Sync Add-Ons
  for (let i = 0; i < catalog.addons.length; i++) {
    const a = catalog.addons[i];
    await sql`
      INSERT INTO tme_addons (
        id,
        name,
        description,
        price,
        badge,
        is_active,
        sort_order,
        updated_at
      ) VALUES (
        ${a.id},
        ${a.name},
        ${a.description},
        ${Math.max(0, Math.round(a.price || 0))},
        ${a.badge || null},
        ${Boolean(a.active)},
        ${i},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        price = EXCLUDED.price,
        badge = EXCLUDED.badge,
        is_active = EXCLUDED.is_active,
        sort_order = EXCLUDED.sort_order,
        updated_at = NOW()
    `;
  }
  if (catalog.addons.length > 0) {
    const ids = catalog.addons.map((a) => a.id);
    await sql`DELETE FROM tme_addons WHERE NOT (id = ANY(${ids}))`;
  }

  // Sync Coupons (preserving atomic used_count)
  for (const c of catalog.coupons) {
    const cleanCode = c.code.trim().toUpperCase();
    await sql`
      INSERT INTO tme_coupons (
        id,
        code,
        discount_type,
        discount_value,
        min_order_amount,
        label,
        is_active,
        updated_at
      ) VALUES (
        ${c.id},
        ${cleanCode},
        ${c.type === "flat" ? "flat" : "percentage"},
        ${Math.max(0, Math.round(c.value || 0))},
        ${Math.max(0, Math.round(c.minOrderAmount || 0))},
        ${c.label},
        ${Boolean(c.active)},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        code = EXCLUDED.code,
        discount_type = EXCLUDED.discount_type,
        discount_value = EXCLUDED.discount_value,
        min_order_amount = EXCLUDED.min_order_amount,
        label = EXCLUDED.label,
        is_active = EXCLUDED.is_active,
        updated_at = NOW()
    `;
  }
  if (catalog.coupons.length > 0) {
    const ids = catalog.coupons.map((c) => c.id);
    await sql`DELETE FROM tme_coupons WHERE NOT (id = ANY(${ids}))`;
  } else {
    await sql`DELETE FROM tme_coupons`;
  }

  // Sync Testimonials
  for (let i = 0; i < catalog.testimonials.length; i++) {
    const t = catalog.testimonials[i];
    await sql`
      INSERT INTO tme_testimonials (
        id,
        customer_name,
        city,
        occasion,
        edition_title,
        quote,
        rating,
        private_order,
        is_active,
        sort_order
      ) VALUES (
        ${t.id},
        ${t.customerName},
        ${t.city},
        ${t.occasion},
        ${t.editionTitle},
        ${t.quote},
        ${Math.min(5, Math.max(1, Math.round(t.rating || 5)))},
        ${Boolean(t.privateOrder)},
        ${Boolean(t.active)},
        ${i}
      )
      ON CONFLICT (id) DO UPDATE SET
        customer_name = EXCLUDED.customer_name,
        city = EXCLUDED.city,
        occasion = EXCLUDED.occasion,
        edition_title = EXCLUDED.edition_title,
        quote = EXCLUDED.quote,
        rating = EXCLUDED.rating,
        private_order = EXCLUDED.private_order,
        is_active = EXCLUDED.is_active,
        sort_order = EXCLUDED.sort_order
    `;
  }
  if (catalog.testimonials.length > 0) {
    const ids = catalog.testimonials.map((t) => t.id);
    await sql`DELETE FROM tme_testimonials WHERE NOT (id = ANY(${ids}))`;
  }
}

// ============================================================================
// RELATIONAL ORDER, CUSTOMER, MEDIA, WISHES & PAYMENT LEDGER OPERATIONS
// ============================================================================

async function ensureCustomerForOrder(
  order: OrderInquiry,
  phoneDigits: string,
  emailClean: string | null
): Promise<void> {
  const sql = getSql();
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
      lifetime_spend,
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
      ${Math.max(0, Math.round(order.finalTotal || 0))},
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
      updated_at = NOW()
  `;
}

async function refreshCustomerAggregates(phoneDigits: string): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE tme_customers
    SET
      total_orders = (
        SELECT COUNT(*)::int FROM tme_orders WHERE phone_digits = ${phoneDigits}
      ),
      lifetime_spend = COALESCE(
        (SELECT SUM(final_total)::int FROM tme_orders WHERE phone_digits = ${phoneDigits}),
        0
      ),
      updated_at = NOW()
    WHERE phone_digits = ${phoneDigits}
  `;
}

export async function syncOrderChildrenInNeon(
  order: OrderInquiry
): Promise<void> {
  const sql = getSql();

  // 1. Sync Media Rows (customer photos, payment screenshot, 3D proof spreads)
  const keepMediaIds: string[] = [];

  if (Array.isArray(order.uploadedPhotos)) {
    for (let i = 0; i < order.uploadedPhotos.length; i++) {
      const ph = order.uploadedPhotos[i];
      if (!ph?.url) continue;
      const mediaId = `${order.id}:photo:${ph.id || i}`;
      keepMediaIds.push(mediaId);
      await sql`
        INSERT INTO tme_order_media (
          id,
          order_id,
          media_kind,
          file_url,
          file_name,
          caption,
          created_at
        ) VALUES (
          ${mediaId},
          ${order.id},
          'customer_photo',
          ${ph.url},
          ${ph.name || null},
          ${ph.caption || null},
          ${ph.uploadedAt || new Date().toISOString()}
        )
        ON CONFLICT (id) DO UPDATE SET
          file_url = EXCLUDED.file_url,
          file_name = EXCLUDED.file_name,
          caption = EXCLUDED.caption
      `;
    }
  }

  if (order.paymentScreenshotUrl) {
    const payMediaId = `${order.id}:payment_screenshot`;
    keepMediaIds.push(payMediaId);
    await sql`
      INSERT INTO tme_order_media (
        id,
        order_id,
        media_kind,
        file_url,
        file_name
      ) VALUES (
        ${payMediaId},
        ${order.id},
        'payment_screenshot',
        ${order.paymentScreenshotUrl},
        'payment-proof'
      )
      ON CONFLICT (id) DO UPDATE SET
        file_url = EXCLUDED.file_url
    `;
  }

  if (Array.isArray(order.proofPages)) {
    for (let i = 0; i < order.proofPages.length; i++) {
      const pp = order.proofPages[i];
      if (!pp?.imageUrl) continue;
      const proofId = `${order.id}:proof:${pp.id || pp.pageNumber || i}`;
      keepMediaIds.push(proofId);
      await sql`
        INSERT INTO tme_order_media (
          id,
          order_id,
          media_kind,
          file_url,
          file_name,
          page_number
        ) VALUES (
          ${proofId},
          ${order.id},
          'proof_page',
          ${pp.imageUrl},
          ${pp.label || `Page ${pp.pageNumber}`},
          ${pp.pageNumber || i + 1}
        )
        ON CONFLICT (id) DO UPDATE SET
          file_url = EXCLUDED.file_url,
          file_name = EXCLUDED.file_name,
          page_number = EXCLUDED.page_number
      `;
    }
  }

  if (keepMediaIds.length > 0) {
    await sql`
      DELETE FROM tme_order_media
      WHERE order_id = ${order.id} AND NOT (id = ANY(${keepMediaIds}))
    `;
  }

  // 2. Sync Friend Wishes & 3D Proof Feedback Rows
  if (Array.isArray(order.friendWishes)) {
    for (let i = 0; i < order.friendWishes.length; i++) {
      const fw = order.friendWishes[i];
      const wishId = `${order.id}:wish:${fw.id || i}`;
      await sql`
        INSERT INTO tme_order_wishes (
          id,
          order_id,
          entry_type,
          author_name,
          relation_or_role,
          message,
          photo_url,
          created_at
        ) VALUES (
          ${wishId},
          ${order.id},
          'friend_wish',
          ${fw.senderName},
          ${fw.relation || "Loved One"},
          ${fw.message},
          ${fw.photoUrl || null},
          ${fw.createdAt || new Date().toISOString()}
        )
        ON CONFLICT (id) DO UPDATE SET
          message = EXCLUDED.message,
          photo_url = EXCLUDED.photo_url
      `;
    }
  }

  if (Array.isArray(order.proofFeedback)) {
    for (let i = 0; i < order.proofFeedback.length; i++) {
      const fb = order.proofFeedback[i];
      const fbId = `${order.id}:feedback:${fb.id || i}`;
      await sql`
        INSERT INTO tme_order_wishes (
          id,
          order_id,
          entry_type,
          author_name,
          relation_or_role,
          page_number,
          message,
          created_at
        ) VALUES (
          ${fbId},
          ${order.id},
          'proof_feedback',
          ${fb.author === "studio" ? "The Memory Edit Studio" : order.customerName},
          ${fb.author},
          ${fb.pageNumber || null},
          ${fb.comment},
          ${fb.createdAt || new Date().toISOString()}
        )
        ON CONFLICT (id) DO UPDATE SET
          message = EXCLUDED.message
      `;
    }
  }

  // 3. Sync Payment Ledger Transaction Row
  const payMode = order.paymentOption || "pay_after_dm";
  const gateway = payMode === "pay_after_dm" ? "pay_after_dm" : "upi_manual";
  const txStatus = order.paymentVerified
    ? "captured"
    : order.paymentUtr || order.paymentScreenshotUrl
    ? "submitted"
    : "initiated";
  const txAmount =
    payMode === "pay_after_dm"
      ? Math.max(0, Math.round(order.finalTotal || 0))
      : Math.max(
          0,
          Math.round(order.paymentDeclaredAmount || order.finalTotal || 0)
        );
  const txId = `${order.id}:tx:primary`;

  await sql`
    INSERT INTO tme_payment_transactions (
      id,
      order_id,
      gateway,
      utr_reference,
      amount_inr,
      currency,
      status,
      screenshot_url,
      created_at,
      updated_at
    ) VALUES (
      ${txId},
      ${order.id},
      ${gateway},
      ${order.paymentUtr || null},
      ${txAmount},
      'INR',
      ${txStatus},
      ${order.paymentScreenshotUrl || null},
      ${order.createdAt || new Date().toISOString()},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      gateway = EXCLUDED.gateway,
      utr_reference = COALESCE(EXCLUDED.utr_reference, tme_payment_transactions.utr_reference),
      amount_inr = EXCLUDED.amount_inr,
      status = EXCLUDED.status,
      screenshot_url = COALESCE(EXCLUDED.screenshot_url, tme_payment_transactions.screenshot_url),
      updated_at = NOW()
  `;
}

/**
 * Strictly creates a NEW customer order in Neon PostgreSQL:
 * - Honors `idempotencyKey` so duplicate network retries return the existing order cleanly.
 * - NEVER overwrites an existing customer's order if a client-suggested `TME-XXXX` collides;
 *   automatically allocates a guaranteed-unique sequence ID (`nextval('tme_order_seq')`).
 */
export async function createNewOrderInNeon(
  draftOrder: OrderInquiry,
  idempotencyKey?: string
): Promise<{ order: OrderInquiry; deduplicated: boolean }> {
  await ensureNeonSchema();
  const sql = getSql();

  const cleanIdem = idempotencyKey?.trim().slice(0, 120) || null;
  if (cleanIdem) {
    const existingIdem = await sql`
      SELECT payload FROM tme_orders WHERE idempotency_key = ${cleanIdem} LIMIT 1
    `;
    if (existingIdem.length > 0 && existingIdem[0].payload) {
      return {
        order: existingIdem[0].payload as OrderInquiry,
        deduplicated: true,
      };
    }
  }

  const order: OrderInquiry = structuredClone(draftOrder);
  const phoneDigits = normalizePhoneDigits(order.phone) || order.id;
  const emailClean = order.email?.trim().toLowerCase() || null;
  const createdAt = order.createdAt || new Date().toISOString();
  const payStatus = derivePaymentStatus(order);

  // Ensure parent customer row exists first for FK integrity
  await ensureCustomerForOrder(order, phoneDigits, emailClean);

  let inserted = false;
  for (let attempt = 0; attempt < 4 && !inserted; attempt++) {
    if (attempt > 0 || !/^TME-\d{4,8}$/i.test(order.id)) {
      const seqRow = await sql`SELECT nextval('tme_order_seq')::int AS seq`;
      const seqNum = Number(seqRow[0]?.seq || Math.floor(10000 + Math.random() * 90000));
      order.id = `TME-${seqNum}`;
    }

    const orderNum = extractOrderNumber(order.id);
    const payloadJson = JSON.stringify(order);

    const res = await sql`
      INSERT INTO tme_orders (
        id,
        order_number,
        idempotency_key,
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
        occasion,
        occasion_date,
        product_id,
        design_title,
        package_id,
        package_name,
        total_pages,
        extra_pages,
        copies,
        keep_private,
        coupon_code,
        subtotal,
        shipping_cost,
        discount_amount,
        final_total,
        payment_option,
        payment_status,
        payment_utr,
        status,
        proof_status,
        courier_name,
        tracking_number,
        tracking_url,
        payload
      ) VALUES (
        ${order.id},
        ${orderNum},
        ${cleanIdem},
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
        ${order.occasion || null},
        ${order.occasionDate || null},
        ${order.designId || null},
        ${order.designTitle || null},
        ${order.packageId || null},
        ${order.packageName || null},
        ${order.totalPages || 8},
        ${order.extraPages || 0},
        ${Math.max(1, order.copies || 1)},
        ${Boolean(order.keepPrivate)},
        ${order.couponCode || null},
        ${Math.max(0, Math.round(order.subtotal || 0))},
        ${Math.max(0, Math.round(order.shippingCost ?? 0))},
        ${Math.max(0, Math.round(order.discountAmount || 0))},
        ${Math.max(0, Math.round(order.finalTotal || 0))},
        ${order.paymentOption || "pay_after_dm"},
        ${payStatus},
        ${order.paymentUtr || null},
        ${order.status || "new"},
        ${order.proofStatus || "not_uploaded"},
        ${order.courierName || null},
        ${order.trackingNumber || null},
        ${order.trackingUrl || null},
        ${payloadJson}::jsonb
      )
      ON CONFLICT DO NOTHING
      RETURNING id
    `;

    if (res.length > 0) {
      inserted = true;
    } else if (cleanIdem) {
      // Check if conflict was on idempotency_key rather than id
      const idemMatch = await sql`
        SELECT payload FROM tme_orders WHERE idempotency_key = ${cleanIdem} LIMIT 1
      `;
      if (idemMatch.length > 0 && idemMatch[0].payload) {
        return {
          order: idemMatch[0].payload as OrderInquiry,
          deduplicated: true,
        };
      }
    }
  }

  if (!inserted) {
    throw new Error("Could not allocate a unique Order ID");
  }

  await syncOrderChildrenInNeon(order);
  await refreshCustomerAggregates(phoneDigits);

  if (order.couponCode) {
    await sql`
      UPDATE tme_coupons
      SET used_count = used_count + 1, updated_at = NOW()
      WHERE UPPER(code) = UPPER(${order.couponCode})
    `;
  }

  return { order, deduplicated: false };
}

/**
 * Updates an existing order (or seeds during Admin store save) and keeps all
 * relational child tables (`tme_order_media`, `tme_order_wishes`, `tme_payment_transactions`)
 * and `tme_customers` lifetime stats 100% in sync.
 */
export async function upsertOrderToNeon(order: OrderInquiry): Promise<void> {
  if (!hasNeonDatabase()) return;
  await ensureNeonSchema();
  const sql = getSql();

  const phoneDigits = normalizePhoneDigits(order.phone) || order.id;
  const emailClean = order.email?.trim().toLowerCase() || null;
  const createdAt = order.createdAt || new Date().toISOString();
  const orderNum = extractOrderNumber(order.id);
  const payStatus = derivePaymentStatus(order);
  const payloadJson = JSON.stringify(order);

  await ensureCustomerForOrder(order, phoneDigits, emailClean);

  await sql`
    INSERT INTO tme_orders (
      id,
      order_number,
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
      occasion,
      occasion_date,
      product_id,
      design_title,
      package_id,
      package_name,
      total_pages,
      extra_pages,
      copies,
      keep_private,
      coupon_code,
      subtotal,
      shipping_cost,
      discount_amount,
      final_total,
      payment_option,
      payment_status,
      payment_utr,
      status,
      proof_status,
      courier_name,
      tracking_number,
      tracking_url,
      payload
    ) VALUES (
      ${order.id},
      ${orderNum},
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
      ${order.occasion || null},
      ${order.occasionDate || null},
      ${order.designId || null},
      ${order.designTitle || null},
      ${order.packageId || null},
      ${order.packageName || null},
      ${order.totalPages || 8},
      ${order.extraPages || 0},
      ${Math.max(1, order.copies || 1)},
      ${Boolean(order.keepPrivate)},
      ${order.couponCode || null},
      ${Math.max(0, Math.round(order.subtotal || 0))},
      ${Math.max(0, Math.round(order.shippingCost ?? 0))},
      ${Math.max(0, Math.round(order.discountAmount || 0))},
      ${Math.max(0, Math.round(order.finalTotal || 0))},
      ${order.paymentOption || "pay_after_dm"},
      ${payStatus},
      ${order.paymentUtr || null},
      ${order.status || "new"},
      ${order.proofStatus || "not_uploaded"},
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
      occasion = COALESCE(EXCLUDED.occasion, tme_orders.occasion),
      occasion_date = COALESCE(EXCLUDED.occasion_date, tme_orders.occasion_date),
      product_id = COALESCE(EXCLUDED.product_id, tme_orders.product_id),
      design_title = COALESCE(EXCLUDED.design_title, tme_orders.design_title),
      package_id = COALESCE(EXCLUDED.package_id, tme_orders.package_id),
      package_name = COALESCE(EXCLUDED.package_name, tme_orders.package_name),
      total_pages = COALESCE(EXCLUDED.total_pages, tme_orders.total_pages),
      extra_pages = EXCLUDED.extra_pages,
      copies = EXCLUDED.copies,
      keep_private = EXCLUDED.keep_private,
      coupon_code = COALESCE(EXCLUDED.coupon_code, tme_orders.coupon_code),
      subtotal = EXCLUDED.subtotal,
      shipping_cost = EXCLUDED.shipping_cost,
      discount_amount = EXCLUDED.discount_amount,
      final_total = EXCLUDED.final_total,
      payment_option = EXCLUDED.payment_option,
      payment_status = EXCLUDED.payment_status,
      payment_utr = COALESCE(EXCLUDED.payment_utr, tme_orders.payment_utr),
      status = EXCLUDED.status,
      proof_status = EXCLUDED.proof_status,
      courier_name = EXCLUDED.courier_name,
      tracking_number = EXCLUDED.tracking_number,
      tracking_url = EXCLUDED.tracking_url,
      payload = EXCLUDED.payload
  `;

  await syncOrderChildrenInNeon(order);
  await refreshCustomerAggregates(phoneDigits);
}

/**
 * Concurrency-safe atomic append of a Group-Gift Friend Wish:
 * Inserts into `tme_order_wishes` AND appends to `tme_orders.payload->'friendWishes'`
 * inside Postgres without any read-modify-write lost-update race!
 */
export async function appendFriendWishAtomic(
  orderId: string,
  wish: FriendWishItem
): Promise<number | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();

  const found = await sql`
    SELECT id FROM tme_orders WHERE UPPER(id) = UPPER(${orderId.trim()}) LIMIT 1
  `;
  if (!found.length) return null;
  const canonicalId = String(found[0].id);
  const wishRowId = `${canonicalId}:wish:${wish.id}`;
  const wishElemJson = JSON.stringify([wish]);

  await sql`
    INSERT INTO tme_order_wishes (
      id,
      order_id,
      entry_type,
      author_name,
      relation_or_role,
      message,
      photo_url,
      created_at
    ) VALUES (
      ${wishRowId},
      ${canonicalId},
      'friend_wish',
      ${wish.senderName},
      ${wish.relation || "Loved One"},
      ${wish.message},
      ${wish.photoUrl || null},
      ${wish.createdAt}
    )
    ON CONFLICT (id) DO NOTHING
  `;

  const updated = await sql`
    UPDATE tme_orders
    SET
      payload = jsonb_set(
        payload,
        '{friendWishes}',
        COALESCE(payload->'friendWishes', '[]'::jsonb) || ${wishElemJson}::jsonb,
        true
      ),
      updated_at = NOW()
    WHERE id = ${canonicalId}
    RETURNING jsonb_array_length(COALESCE(payload->'friendWishes', '[]'::jsonb)) AS total_wishes
  `;

  return Number(updated[0]?.total_wishes ?? 1);
}

/**
 * Concurrency-safe atomic append of a 3D Draft Proof Revision / Approval note.
 */
export async function appendProofFeedbackAtomic(
  orderId: string,
  customerName: string,
  feedback: ProofFeedbackItem,
  nextProofStatus: "changes_requested" | "approved_for_print"
): Promise<OrderInquiry | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();

  const fbRowId = `${orderId}:feedback:${feedback.id}`;
  const fbElemJson = JSON.stringify([feedback]);
  const statusJson = JSON.stringify(nextProofStatus);

  await sql`
    INSERT INTO tme_order_wishes (
      id,
      order_id,
      entry_type,
      author_name,
      relation_or_role,
      page_number,
      message,
      created_at
    ) VALUES (
      ${fbRowId},
      ${orderId},
      'proof_feedback',
      ${feedback.author === "studio" ? "The Memory Edit Studio" : customerName},
      ${feedback.author},
      ${feedback.pageNumber || null},
      ${feedback.comment},
      ${feedback.createdAt}
    )
    ON CONFLICT (id) DO NOTHING
  `;

  const updated = await sql`
    UPDATE tme_orders
    SET
      proof_status = ${nextProofStatus},
      payload = jsonb_set(
        jsonb_set(
          payload,
          '{proofFeedback}',
          COALESCE(payload->'proofFeedback', '[]'::jsonb) || ${fbElemJson}::jsonb,
          true
        ),
        '{proofStatus}',
        ${statusJson}::jsonb,
        true
      ),
      updated_at = NOW()
    WHERE id = ${orderId}
    RETURNING payload
  `;

  if (!updated.length) return null;
  return updated[0].payload as OrderInquiry;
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
      LIMIT 25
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
    LIMIT 25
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
  lifetime_spend?: number;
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
      lifetime_spend,
      pin_hash,
      wishlist
    FROM tme_customers
    WHERE phone_digits = ${digits}
    LIMIT 1
  `;
  if (!rows || rows.length === 0) return null;
  return rows[0] as unknown as RawCustomerRow;
}

export async function recordCustomerLoginTimestamp(
  phoneDigits: string
): Promise<void> {
  if (!hasNeonDatabase()) return;
  try {
    const sql = getSql();
    await sql`
      UPDATE tme_customers
      SET last_login_at = NOW(), updated_at = NOW()
      WHERE phone_digits = ${phoneDigits}
    `;
  } catch {
    // Non-critical
  }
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
  markLogin?: boolean;
}): Promise<CustomerProfile | null> {
  if (!hasNeonDatabase()) return null;
  await ensureNeonSchema();
  const sql = getSql();

  const wishlistJson = JSON.stringify(params.wishlist || []);
  const hasWishlistParam = Array.isArray(params.wishlist);
  const markLogin = Boolean(params.markLogin);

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
      lifetime_spend,
      pin_hash,
      wishlist,
      last_login_at,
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
      COALESCE((SELECT SUM(final_total)::int FROM tme_orders WHERE phone_digits = ${params.phoneDigits}), 0),
      ${params.pinHash || null},
      ${wishlistJson}::jsonb,
      CASE WHEN ${markLogin} THEN NOW() ELSE NULL END,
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
      last_login_at = CASE
        WHEN ${markLogin} THEN NOW()
        ELSE tme_customers.last_login_at
      END,
      total_orders = (
        SELECT COUNT(*)::int FROM tme_orders WHERE phone_digits = ${params.phoneDigits}
      ),
      lifetime_spend = COALESCE(
        (SELECT SUM(final_total)::int FROM tme_orders WHERE phone_digits = ${params.phoneDigits}),
        0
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
      lifetime_spend,
      pin_hash,
      wishlist
  `;

  if (!rows || rows.length === 0) return null;
  return mapRowToCustomerProfile(rows[0] as unknown as RawCustomerRow);
}

// ============================================================================
// DATABASE HEALTH & ENTERPRISE TELEMETRY DIAGNOSTICS
// ============================================================================

export interface DatabaseDiagnostics {
  connected: boolean;
  latencyMs: number;
  tableCount: number;
  tables: Record<string, number>;
  totalRevenueInr: number;
  recentAuditLogs: {
    id: number;
    createdAt: string;
    actorType: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string | null;
    ipAddress: string | null;
  }[];
}

export async function getDatabaseHealthDiagnostics(
  includeAdminDetails: boolean
): Promise<DatabaseDiagnostics> {
  if (!hasNeonDatabase()) {
    return {
      connected: false,
      latencyMs: 0,
      tableCount: 0,
      tables: {},
      totalRevenueInr: 0,
      recentAuditLogs: [],
    };
  }

  const start = Date.now();
  await ensureNeonSchema();
  const sql = getSql();

  if (!includeAdminDetails) {
    await sql`SELECT 1 AS ok`;
    return {
      connected: true,
      latencyMs: Date.now() - start,
      tableCount: 13,
      tables: {},
      totalRevenueInr: 0,
      recentAuditLogs: [],
    };
  }

  const [countsRes, logsRes] = await Promise.all([
    sql`
      SELECT
        (SELECT COUNT(*)::int FROM tme_store_settings) AS tme_store_settings,
        (SELECT COUNT(*)::int FROM tme_products) AS tme_products,
        (SELECT COUNT(*)::int FROM tme_packages) AS tme_packages,
        (SELECT COUNT(*)::int FROM tme_addons) AS tme_addons,
        (SELECT COUNT(*)::int FROM tme_coupons) AS tme_coupons,
        (SELECT COUNT(*)::int FROM tme_testimonials) AS tme_testimonials,
        (SELECT COUNT(*)::int FROM tme_customers) AS tme_customers,
        (SELECT COUNT(*)::int FROM tme_orders) AS tme_orders,
        (SELECT COUNT(*)::int FROM tme_order_media) AS tme_order_media,
        (SELECT COUNT(*)::int FROM tme_order_wishes) AS tme_order_wishes,
        (SELECT COUNT(*)::int FROM tme_payment_transactions) AS tme_payment_transactions,
        (SELECT COUNT(*)::int FROM tme_audit_logs) AS tme_audit_logs,
        (SELECT COUNT(*)::int FROM tme_rate_limits) AS tme_rate_limits,
        COALESCE((SELECT SUM(final_total)::int FROM tme_orders), 0) AS total_gmv
    `,
    sql`
      SELECT
        id,
        created_at,
        actor_type,
        actor_id,
        action,
        entity_type,
        entity_id,
        ip_address
      FROM tme_audit_logs
      ORDER BY created_at DESC
      LIMIT 25
    `,
  ]);

  const latencyMs = Date.now() - start;
  const c = (countsRes[0] || {}) as Record<string, number>;
  const { total_gmv = 0, ...tableCounts } = c;

  return {
    connected: true,
    latencyMs,
    tableCount: Object.keys(tableCounts).length,
    tables: tableCounts,
    totalRevenueInr: Number(total_gmv || 0),
    recentAuditLogs: logsRes.map((r) => ({
      id: Number(r.id),
      createdAt: String(r.created_at),
      actorType: String(r.actor_type),
      actorId: String(r.actor_id),
      action: String(r.action),
      entityType: String(r.entity_type),
      entityId: r.entity_id ? String(r.entity_id) : null,
      ipAddress: r.ip_address ? String(r.ip_address) : null,
    })),
  };
}
