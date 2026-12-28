"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Gift,
  Heart,
  ImagePlus,
  Loader2,
  Sparkles,
} from "lucide-react";
import TmeSeal from "@/components/TmeSeal";

export default function SecretFriendWishPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<{
    orderId: string;
    organizerFirstName: string;
    occasion: string;
    occasionDate?: string;
    designTitle: string;
    wishCount: number;
  } | null>(null);
  const [brandName, setBrandName] = useState("The Memory Edit");

  const [senderName, setSenderName] = useState("");
  const [relation, setRelation] = useState("");
  const [message, setMessage] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/wishes/${id}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setProject(data.project);
          if (data.brandName) setBrandName(data.brandName);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handlePhotoUpload = async (file?: File) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "wishes");
      const res = await fetch("/api/upload/client", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setPhotoUrl(data.url);
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/wishes/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          relation,
          message,
          photoUrl: photoUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your wish.");
      } else {
        setSubmitted(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5EF] text-[#5B1924]">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Opening secret
        keepsake page...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF5EF] px-4 text-center space-y-4">
        <TmeSeal size={72} variant="blush" />
        <h1 className="font-serif-editorial text-3xl font-semibold">
          Secret Wish Link Not Found
        </h1>
        <Link
          href="/"
          className="rounded-full bg-[#5B1924] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider"
        >
          Explore {brandName}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF5EF] text-[#1F191B] py-10 px-4 paper-grain">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <TmeSeal size={68} variant="blush" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4D6DA]/80 border border-[#E4B8C0] px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#5B1924]">
            <Gift className="w-3.5 h-3.5" /> Secret Printed Magazine Page
          </span>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold leading-tight">
            Shhh! Help Create a Surprise Magazine for{" "}
            <span className="italic text-[#7D2938]">{project.occasion}</span> 🩷
          </h1>
          <p className="text-xs sm:text-sm text-[#5B4B4F] max-w-md leading-relaxed">
            <strong>{project.organizerFirstName}</strong> is curating a custom
            printed keepsake magazine ({project.designTitle}) with{" "}
            <strong>{brandName}</strong>. Drop your personal letter, inside
            joke, and favorite photo below so we can design your page inside!
          </p>
        </div>

        {submitted ? (
          <div className="rounded-3xl bg-white border border-[#E7D7C8] p-7 sm:p-9 text-center shadow-xl space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
              <Check className="w-6 h-6" />
            </div>
            <h2 className="font-serif-editorial text-3xl font-semibold">
              Your Memory Page Is Saved, {senderName}!
            </h2>
            <p className="text-xs sm:text-sm text-[#5D4C50] leading-relaxed">
              Thank you for adding your love to this surprise issue — it’s going
              to look unforgettable in print!
            </p>

            <div className="pt-4 border-t border-[#EFE4D8] space-y-3">
              <p className="font-handwritten text-xl text-[#7D2938]">
                Loved this idea? Create a custom 3D printed magazine for someone
                special in your life ♡
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-[#5B1924] text-[#FAF3EC] px-6 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-[#431019] shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" /> Explore {brandName} in 3D{" "}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-white border border-[#E7D7C8] p-5 sm:p-8 shadow-[0_18px_50px_rgba(31,25,27,0.07)] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g. Kritika"
                  className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  How You Know Them
                </label>
                <input
                  type="text"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                  placeholder="e.g. College Roommate / Sister"
                  className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Your Letter, Wish, or Favorite Inside Joke *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write from the heart — your note will be typeset on a printed page inside their magazine..."
                className="w-full rounded-xl border border-[#DFCFC1] px-3.5 py-2.5 text-base sm:text-sm focus:border-[#5B1924] focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#DFBFC6] bg-[#FAF2F4]/60 p-4 text-xs font-semibold text-[#5B1924] cursor-pointer hover:bg-[#FAF2F4]">
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                {uploadingPhoto
                  ? "Uploading Photo..."
                  : photoUrl
                  ? "✓ Photo Attached (Tap to change)"
                  : "Attach a Favorite Photo Together (Optional)"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="w-full rounded-full bg-[#5B1924] text-[#FAF3EC] py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider hover:bg-[#431019] transition shadow-md flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4" />
              {submitting ? "Saving Your Page..." : "Add My Secret Wish Page"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
