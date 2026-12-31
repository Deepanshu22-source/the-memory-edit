import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import {
  apiErrorResponse,
  checkRateLimit,
  extractClientIp,
  generateRequestId,
  verifyImageMagicBytes,
} from "@/lib/security";

const ALLOWED_FOLDERS = new Set(["photos", "payments", "wishes"]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB per image

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);

  const rl = await checkRateLimit({
    bucket: "client_upload",
    identifier: ip,
    maxHits: 70,
    windowSeconds: 900, // supports 40-60 photo batch uploads while blocking automated storage abuse
  });

  if (!rl.allowed) {
    return apiErrorResponse(
      "Upload limit reached for this session. Please wait a few minutes or attach a Google Drive folder link.",
      429,
      "RATE_LIMITED",
      requestId,
      rl.retryAfterSeconds
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = String(formData.get("folder") || "photos");
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "photos";

    if (!file) {
      return apiErrorResponse(
        "No image selected.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    if (file.size > MAX_BYTES) {
      return apiErrorResponse(
        "Each photo must be under 10 MB.",
        400,
        "PAYLOAD_TOO_LARGE",
        requestId
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Binary magic-byte inspection blocks disguised HTML/SVG/JS XSS files
    const magic = verifyImageMagicBytes(buffer);
    if (!magic.valid) {
      return apiErrorResponse(
        "Only genuine image files (JPEG, PNG, WebP, GIF, HEIC) are allowed.",
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        requestId
      );
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/-+/g, "-")
      .slice(-60);
    const filename = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}-${safeName}`;
    const contentType = magic.detectedMime || "image/jpeg";

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`client-${folder}/${filename}`, buffer, {
        access: "public",
        contentType,
      });
      return NextResponse.json(
        {
          url: blob.url,
          name: file.name,
          requestId,
        },
        { headers: { "X-Request-Id": requestId } }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads", folder);
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ uploadsDir, { recursive: true });
      await fs.writeFile(
        /*turbopackIgnore: true*/ path.join(uploadsDir, filename),
        buffer
      );
      return NextResponse.json(
        {
          url: `/uploads/${folder}/${filename}`,
          name: file.name,
          requestId,
        },
        { headers: { "X-Request-Id": requestId } }
      );
    } catch {
      const base64 = buffer.toString("base64");
      return NextResponse.json(
        {
          url: `data:${contentType};base64,${base64}`,
          name: file.name,
          requestId,
        },
        { headers: { "X-Request-Id": requestId } }
      );
    }
  } catch (err) {
    console.error("Client image upload error:", err);
    return apiErrorResponse(
      "Failed to upload photo. Please try again.",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}
