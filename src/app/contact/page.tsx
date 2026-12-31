import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Clock } from "lucide-react";
import { readStore } from "@/lib/store";
import LegalLayout from "@/components/LegalLayout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact The Memory Edit customer support for personalized magazine orders, draft proofs, bulk gifting, and delivery assistance.",
};

export default async function ContactPage() {
  const store = await readStore({ includeOrders: false });
  const s = store.settings;
  const email = s.supportEmail || "thememoryedit.in@gmail.com";
  const address = s.businessAddress || "India (PAN-India Studio Dispatch)";

  return (
    <LegalLayout
      activePath="/contact"
      badge="Customer Support"
      title="Contact Us"
      lastUpdated="29 December 2026"
      brandName={s.brandName}
      instagramHandle={s.instagramHandle}
      supportEmail={email}
    >
      <p>
        Have a question about customizing your magazine, bulk friendship/wedding
        orders, 3D draft proofs, or courier tracking? We’re happy to help!
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" /> Email Support &amp; Grievance Desk
          </p>
          <a
            href={`mailto:${email}`}
            className="block font-serif-editorial text-xl font-semibold text-[#1F191B] underline"
          >
            {email}
          </a>
          <p className="text-xs text-[#6B5A5E]">
            Include your Order Ref (e.g. <code>TME-1001</code>) for priority
            assistance.
          </p>
        </div>

        <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" /> Official Instagram Studio
          </p>
          <a
            href={`https://www.instagram.com/${s.instagramHandle}/`}
            target="_blank"
            rel="noreferrer"
            className="block font-serif-editorial text-xl font-semibold text-[#1F191B] underline"
          >
            @{s.instagramHandle}
          </a>
          <p className="text-xs text-[#6B5A5E]">
            Direct message us for custom concepts, urgent dates &amp; order
            support.
          </p>
        </div>

        <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Studio Working Hours
          </p>
          <p className="font-serif-editorial text-xl font-semibold text-[#1F191B]">
            Monday – Saturday • 10:00 AM – 7:00 PM IST
          </p>
          <p className="text-xs text-[#6B5A5E]">
            Typical response time: within 4–12 working hours.
          </p>
        </div>

        <div className="rounded-2xl bg-[#FAF6F0] border border-[#EAE0D4] p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7D2938] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> Studio &amp; Dispatch
          </p>
          <p className="font-serif-editorial text-xl font-semibold text-[#1F191B]">
            {s.brandName}
          </p>
          <p className="text-xs text-[#6B5A5E]">{address}</p>
        </div>
      </div>
    </LegalLayout>
  );
}
