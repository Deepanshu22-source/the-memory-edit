import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  apiErrorResponse,
  extractClientIp,
  generateRequestId,
  verifyImageMagicBytes,
  writeAuditLog,
} from "@/lib/security";

const MAX_ADMIN_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return apiErrorResponse("Unauthorized", 401, "UNAUTHORIZED", requestId);
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return apiErrorResponse(
        "No file uploaded",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    if (file.size > MAX_ADMIN_BYTES) {
      return apiErrorResponse(
        "Image must be under 15 MB.",
        400,
        "PAYLOAD_TOO_LARGE",
        requestId
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const magic = verifyImageMagicBytes(buffer);
    if (!magic.valid) {
      return apiErrorResponse(
        "Only valid image files (JPEG, PNG, WebP, GIF, HEIC) are allowed.",
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        requestId
      );
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/-+/g, "-");
    const filename = `${Date.now()}-${safeName}`;
    const contentType = magic.detectedMime || "image/jpeg";

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`covers/${filename}`, buffer, {
        access: "public",
        contentType,
      });
      await writeAuditLog({
        actorType: "admin",
        actorId: "studio_admin",
        action: "admin.asset_uploaded",
        entityType: "media",
        entityId: filename,
        ipAddress: ip,
      });
      return NextResponse.json(
        { url: blob.url, requestId },
        { headers: { "X-Request-Id": requestId } }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ uploadsDir, { recursive: true });
      await fs.writeFile(
        /*turbopackIgnore: true*/ path.join(uploadsDir, filename),
        buffer
      );
      return NextResponse.json(
        { url: `/uploads/${filename}`, requestId },
        { headers: { "X-Request-Id": requestId } }
      );
    } catch {
      const base64 = buffer.toString("base64");
      return NextResponse.json(
        { url: `data:${contentType};base64,${base64}`, requestId },
        { headers: { "X-Request-Id": requestId } }
      );
    }
  } catch (err) {
    console.error("Upload failed:", err);
    return apiErrorResponse(
      "Failed to upload cover image",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}
