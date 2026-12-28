import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/-+/g, "-");
    const filename = `${Date.now()}-${safeName}`;

    // Cloud upload via Vercel Blob when connected
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`covers/${filename}`, buffer, {
        access: "public",
        contentType: file.type || "image/jpeg",
      });
      return NextResponse.json({ url: blob.url });
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ uploadsDir, { recursive: true });
      await fs.writeFile(
        /*turbopackIgnore: true*/ path.join(uploadsDir, filename),
        buffer
      );
      return NextResponse.json({ url: `/uploads/${filename}` });
    } catch {
      const mime = file.type || "image/jpeg";
      const base64 = buffer.toString("base64");
      return NextResponse.json({ url: `data:${mime};base64,${base64}` });
    }
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json(
      { error: "Failed to upload cover image" },
      { status: 500 }
    );
  }
}
