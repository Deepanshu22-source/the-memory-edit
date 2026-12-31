import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { BrandSettings } from "@/types/store";
import { getSql, hasNeonDatabase } from "@/lib/db";

// Fallback in-memory rate limit map only used if DATABASE_URL is absent in local dev
const localRateMap = new Map<string, { count: number; resetAt: number }>();

export function generateRequestId(): string {
  return `req_${crypto.randomBytes(6).toString("hex")}`;
}

export function extractClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

/**
 * Strips null bytes and unsafe control characters while keeping Unicode, emojis & newlines.
 */
export function sanitizeText(
  raw: unknown,
  maxLength = 500,
  allowNewlines = false
): string {
  if (raw === null || raw === undefined) return "";
  const str = String(raw);
  const cleaned = allowNewlines
    ? str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    : str.replace(/[\x00-\x1F\x7F]/g, " ");
  return cleaned.trim().slice(0, maxLength);
}

export function validateEmail(raw: unknown): string | undefined {
  const clean = sanitizeText(raw, 160).toLowerCase();
  if (!clean) return undefined;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(clean) ? clean : undefined;
}

export function validatePinCode(raw: unknown): string | undefined {
  const digits = String(raw ?? "").replace(/\D/g, "").slice(0, 6);
  if (digits.length === 6 && /^[1-9]\d{5}$/.test(digits)) {
    return digits;
  }
  return digits.length > 0 ? digits : undefined;
}

export function validateHttpUrl(raw: unknown, maxLen = 600): string | undefined {
  const clean = sanitizeText(raw, maxLen);
  if (!clean) return undefined;
  if (clean.startsWith("/uploads/") || clean.startsWith("/work/")) {
    return clean;
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return clean;
    }
  } catch {
    // Allow user-pasted Google Drive links missing https:// scheme
    if (/^(drive\.google\.com|photos\.app\.goo\.gl|docs\.google\.com)/i.test(clean)) {
      return `https://${clean}`;
    }
  }
  return undefined;
}

/**
 * Redacts private server-side notification credentials before sending BrandSettings
 * to public browser clients or RSC props.
 */
export function sanitizePublicSettings(settings: BrandSettings): BrandSettings {
  return {
    ...settings,
    telegramBotToken: "",
    telegramChatId: "",
    notificationWebhookUrl: "",
  };
}

/**
 * Verifies actual binary file signatures (magic bytes) so disguised HTML/SVG/JS scripts
 * can never be uploaded under an image filename.
 */
export function verifyImageMagicBytes(buffer: Buffer): {
  valid: boolean;
  detectedMime?: string;
} {
  if (!buffer || buffer.length < 12) return { valid: false };

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, detectedMime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, detectedMime: "image/png" };
  }

  // GIF87a / GIF89a: 47 49 46 38
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return { valid: true, detectedMime: "image/gif" };
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { valid: true, detectedMime: "image/webp" };
  }

  // Apple HEIC / HEIF / AVIF ISO Base Media File Format: bytes 4..8 === "ftyp"
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii").toLowerCase();
    if (
      ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "avif", "avis"].includes(
        brand
      )
    ) {
      return {
        valid: true,
        detectedMime: brand.startsWith("avi") ? "image/avif" : "image/heic",
      };
    }
  }

  return { valid: false };
}

export interface RateLimitCheckParams {
  bucket: string;
  identifier: string;
  maxHits: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Distributed serverless rate limiter backed by Neon PostgreSQL (`tme_rate_limits`).
 * Uses a single atomic UPSERT so rate limits hold across all parallel Vercel Functions.
 */
export async function checkRateLimit({
  bucket,
  identifier,
  maxHits,
  windowSeconds,
}: RateLimitCheckParams): Promise<RateLimitResult> {
  const key = `${bucket}:${identifier}`.slice(0, 180);

  if (hasNeonDatabase()) {
    try {
      const sql = getSql();
      const rows = await sql`
        INSERT INTO tme_rate_limits (key, hit_count, window_reset_at)
        VALUES (
          ${key},
          1,
          NOW() + (${windowSeconds} * INTERVAL '1 second')
        )
        ON CONFLICT (key) DO UPDATE SET
          hit_count = CASE
            WHEN tme_rate_limits.window_reset_at <= NOW() THEN 1
            ELSE tme_rate_limits.hit_count + 1
          END,
          window_reset_at = CASE
            WHEN tme_rate_limits.window_reset_at <= NOW()
              THEN NOW() + (${windowSeconds} * INTERVAL '1 second')
            ELSE tme_rate_limits.window_reset_at
          END
        RETURNING
          hit_count,
          GREATEST(
            1,
            CEIL(EXTRACT(EPOCH FROM (window_reset_at - NOW())))::int
          ) AS retry_after
      `;

      if (rows && rows.length > 0) {
        const hits = Number(rows[0].hit_count || 1);
        const retryAfterSeconds = Number(rows[0].retry_after || windowSeconds);
        // Opportunistic 2% background cleanup of expired buckets to keep table tiny
        if (Math.random() < 0.02) {
          sql`DELETE FROM tme_rate_limits WHERE window_reset_at < NOW() - INTERVAL '1 hour'`.catch(
            () => {}
          );
        }
        return {
          allowed: hits <= maxHits,
          remaining: Math.max(0, maxHits - hits),
          retryAfterSeconds,
        };
      }
    } catch (err) {
      console.error("Postgres rate-limit fallback:", err);
    }
  }

  // Fallback local rate limiter
  const now = Date.now();
  const existing = localRateMap.get(key);
  if (!existing || now >= existing.resetAt) {
    localRateMap.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return {
      allowed: true,
      remaining: Math.max(0, maxHits - 1),
      retryAfterSeconds: windowSeconds,
    };
  }
  existing.count += 1;
  return {
    allowed: existing.count <= maxHits,
    remaining: Math.max(0, maxHits - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export async function clearRateLimit(
  bucket: string,
  identifier: string
): Promise<void> {
  const key = `${bucket}:${identifier}`.slice(0, 180);
  localRateMap.delete(key);
  if (hasNeonDatabase()) {
    try {
      const sql = getSql();
      await sql`DELETE FROM tme_rate_limits WHERE key = ${key}`;
    } catch {
      // Ignore non-critical cleanup errors
    }
  }
}

export interface AuditLogInput {
  actorType: "admin" | "customer" | "system";
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Writes an immutable audit event into `tme_audit_logs` in Neon PostgreSQL.
 */
export async function writeAuditLog(entry: AuditLogInput): Promise<void> {
  if (!hasNeonDatabase()) return;
  try {
    const sql = getSql();
    const metaJson = JSON.stringify(entry.metadata || {});
    await sql`
      INSERT INTO tme_audit_logs (
        actor_type,
        actor_id,
        action,
        entity_type,
        entity_id,
        ip_address,
        metadata
      ) VALUES (
        ${entry.actorType},
        ${entry.actorId.slice(0, 120)},
        ${entry.action.slice(0, 120)},
        ${entry.entityType.slice(0, 80)},
        ${entry.entityId ? entry.entityId.slice(0, 120) : null},
        ${entry.ipAddress ? entry.ipAddress.slice(0, 64) : null},
        ${metaJson}::jsonb
      )
    `;
  } catch (err) {
    console.error("Audit log write warning:", err);
  }
}

export function apiErrorResponse(
  message: string,
  status: number,
  code: string,
  requestId = generateRequestId(),
  retryAfterSeconds?: number
): NextResponse {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store, max-age=0",
    "X-Request-Id": requestId,
  };
  if (retryAfterSeconds !== undefined) {
    headers["Retry-After"] = String(retryAfterSeconds);
  }
  return NextResponse.json(
    {
      error: message,
      code,
      requestId,
    },
    { status, headers }
  );
}
