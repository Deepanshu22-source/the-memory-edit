import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_FOLDERS = new Set(["photos", "payments", "wishes"]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB per image

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = String(formData.get("folder") || "photos");
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "photos";

    if (!file) {
      return NextResponse.json({ error: "No image selected." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Each photo must be under 10 MB." },
        { status: 400 }
      );
    }

    const isImageMime =
      file.type.startsWith("image/") ||
      /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(file.name);
    if (!isImageMime) {
      return NextResponse.json(
        { error: "Only image files (JPG, PNG, WebP, HEIC) are allowed." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/-+/g, "-")
      .slice(-60);
    const filename = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}-${safeName}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`client-${folder}/${filename}`, buffer, {
        access: "public",
        contentType: file.type || "image/jpeg",
      });
      return NextResponse.json({
        url: blob.url,
        name: file.name,
      });
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads", folder);
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ uploadsDir, { recursive: true });
      await fs.writeFile(
        /*turbopackIgnore: true*/ path.join(uploadsDir, filename),
        buffer
      );
      return NextResponse.json({
        url: `/uploads/${folder}/${filename}`,
        name: file.name,
      });
    } catch {
      const mime = file.type || "image/jpeg";
      const base64 = buffer.toString("base64");
      return NextResponse.json({
        url: `data:${mime};base64,${base64}`,
        name: file.name,
      });
    }
  } catch (err) {
    console.error("Client image upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload photo. Please try again." },
      { status: 500 }
    );
  }
}
