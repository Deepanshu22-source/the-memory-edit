-- =============================================================================
-- THE MEMORY EDIT — PRODUCTION RELATIONAL POSTGRESQL SCHEMA (NEON SERVERLESS)
-- 13 Normalized Tables + Atomic Order Sequence + Foreign Keys + Check Constraints
-- =============================================================================

CREATE SEQUENCE IF NOT EXISTS tme_order_seq START WITH 1002 INCREMENT BY 1;

-- 1. Storefront & Studio Singleton Configuration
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
);

-- 2. Custom Magazine Product Catalog (Editions)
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
);

CREATE INDEX IF NOT EXISTS idx_tme_products_active_sort
  ON tme_products (is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_tme_products_category
  ON tme_products (category);

-- 3. Service Packages (Page & Side Tiers)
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
);

CREATE INDEX IF NOT EXISTS idx_tme_packages_active_sort
  ON tme_packages (is_active, sort_order, price);

-- 4. Finishing & Privacy Add-Ons
CREATE TABLE IF NOT EXISTS tme_addons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  badge TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Promotional Discount Coupons (With Atomic Redemption Counter)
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
);

CREATE INDEX IF NOT EXISTS idx_tme_coupons_upper_code
  ON tme_coupons (UPPER(code));

-- 6. Verified Customer Testimonials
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
);

-- 7. Customer Accounts, Saved Doorstep Address Book & Wishlists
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
  total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
  lifetime_spend INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_spend >= 0),
  last_order_id TEXT,
  pin_hash TEXT,
  wishlist JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tme_customers_email
  ON tme_customers (LOWER(email));

-- 8. Orders Header Table (With Idempotency Key & Customer Foreign Key)
CREATE TABLE IF NOT EXISTS tme_orders (
  id TEXT PRIMARY KEY,
  order_number INTEGER,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_digits TEXT NOT NULL REFERENCES tme_customers(phone_digits) ON UPDATE CASCADE,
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
  copies INTEGER NOT NULL DEFAULT 1 CHECK (copies >= 1),
  keep_private BOOLEAN NOT NULL DEFAULT FALSE,
  coupon_code TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  shipping_cost INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
  discount_amount INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  final_total INTEGER NOT NULL DEFAULT 0 CHECK (final_total >= 0),
  payment_option TEXT NOT NULL DEFAULT 'pay_after_dm',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  payment_utr TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  proof_status TEXT NOT NULL DEFAULT 'not_uploaded',
  courier_name TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  payload JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tme_orders_phone_digits
  ON tme_orders (phone_digits);
CREATE INDEX IF NOT EXISTS idx_tme_orders_phone_created
  ON tme_orders (phone_digits, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tme_orders_status_created
  ON tme_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tme_orders_email
  ON tme_orders (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_tme_orders_created_at
  ON tme_orders (created_at DESC);

-- 9. Normalized Order Media Assets (Customer Photos, Payment Screenshots & 3D Proof Spreads)
CREATE TABLE IF NOT EXISTS tme_order_media (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES tme_orders(id) ON DELETE CASCADE,
  media_kind TEXT NOT NULL CHECK (media_kind IN ('customer_photo', 'payment_screenshot', 'proof_page')),
  file_url TEXT NOT NULL,
  file_name TEXT,
  caption TEXT,
  page_number INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tme_order_media_order
  ON tme_order_media (order_id, media_kind);

-- 10. Normalized Group-Gift Wishes & 3D Proof Revision Feedback (Concurrency-Safe)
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
);

CREATE INDEX IF NOT EXISTS idx_tme_order_wishes_order
  ON tme_order_wishes (order_id, entry_type, created_at);

-- 11. Payment Transactions Ledger (Ready for Manual UPI & Cashfree Webhooks)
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
);

CREATE INDEX IF NOT EXISTS idx_tme_payments_order
  ON tme_payment_transactions (order_id, created_at DESC);

-- 12. Immutable Security & Admin Audit Log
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
);

CREATE INDEX IF NOT EXISTS idx_tme_audit_created
  ON tme_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tme_audit_entity
  ON tme_audit_logs (entity_type, entity_id);

-- 13. Distributed Serverless Sliding/Fixed-Window Rate Limiter
CREATE TABLE IF NOT EXISTS tme_rate_limits (
  key TEXT PRIMARY KEY,
  hit_count INTEGER NOT NULL DEFAULT 1,
  window_reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tme_rate_limits_expiry
  ON tme_rate_limits (window_reset_at);
