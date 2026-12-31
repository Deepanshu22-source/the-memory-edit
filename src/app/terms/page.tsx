import type { Metadata } from "next";
import { readStore } from "@/lib/store";
import LegalLayout from "@/components/LegalLayout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Official Terms & Conditions for ordering personalized custom printed magazines and keepsake memory books from The Memory Edit.",
};

export default async function TermsPage() {
  const store = await readStore({ includeOrders: false });
  const s = store.settings;
  const email = s.supportEmail || "thememoryedit.in@gmail.com";

  return (
    <LegalLayout
      activePath="/terms"
      badge="Legal Agreement"
      title="Terms & Conditions"
      lastUpdated="30 December 2026"
      brandName={s.brandName}
      instagramHandle={s.instagramHandle}
      supportEmail={email}
    >
      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          1. Overview &amp; Acceptance of Terms
        </h2>
        <p>
          Welcome to <strong>{s.brandName}</strong> (operating at{" "}
          <code>https://the-memory-edit.vercel.app</code> and on Instagram as{" "}
          <strong>@{s.instagramHandle}</strong>). By browsing our platform,
          uploading photographs or text, or placing an order for a personalized
          magazine or memory book, you agree to be bound by these Terms &amp;
          Conditions, our Privacy Policy, and our Refund &amp; Cancellation
          Policy.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          2. Bespoke Custom-Made Products
        </h2>
        <p>
          Every magazine sold by {s.brandName} is a{" "}
          <strong>100% custom-designed, made-to-order physical product</strong>{" "}
          created specifically from the photographs, personal letters, captions,
          inside jokes, dates, and song lyrics submitted by you.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Available packages include{" "}
            <strong>
              4 Pages (8 Sides), 6 Pages (12 Sides), 8 Pages (16 Sides), 10
              Pages (20 Sides), and 16 Pages (32 Sides)
            </strong>
            , along with optional extra spreads and finishing upgrades.
          </li>
          <li>
            Print color reproduction may vary slightly (5–8%) from backlit
            smartphone or laptop screens due to CMYK archival paper printing
            characteristics.
          </li>
          <li>
            Final print clarity depends on the resolution of photographs
            supplied by the customer; high-resolution original images are
            recommended.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          3. Pricing, Taxes &amp; Payments (INR)
        </h2>
        <p>
          All prices listed on {s.brandName} are in{" "}
          <strong>Indian Rupees (INR / ₹)</strong>. Standard PAN-India shipping
          is <strong>₹{s.shippingCharge ?? 79}</strong> per order (and{" "}
          <strong>Free for bulk orders</strong> of{" "}
          {s.freeShippingBulkQty ?? 3}+ copies). Orders are confirmed once the
          agreed booking advance or full order payment is received via UPI or
          our authorized payment gateway.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          4. Interactive 3D Draft Proofing &amp; Client Approval
        </h2>
        <p>
          Before any magazine is sent to final print, we provide a digital / 3D
          draft proof accessible via your private PIN-protected Order Portal (
          <code>/order/TME-XXXX</code>) or direct chat:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            You are responsible for carefully reviewing all names, dates,
            spellings, song titles, and photo placements in the draft proof.
          </li>
          <li>
            Once you mark the draft as <strong>“Approved for Printing”</strong>,
            the file is locked for production and no further text or photo edits
            can be made.
          </li>
          <li>
            Delays in submitting photographs or approving the draft proof will
            proportionally extend the estimated 6–8 day delivery timeline.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          5. Customer Content Rights &amp; Acceptable Use
        </h2>
        <p>
          You retain 100% ownership of all personal photographs, letters, and
          written memories you submit. By submitting content for an order, you
          confirm that you have the right/permission to print those photographs
          for personal gifting use, and you grant {s.brandName} a limited
          license solely to design, proof, print, and deliver your order. You
          agree not to upload unlawful, defamatory, or infringing material.
        </p>
        <p>
          <strong>Social Media Showcase &amp; Private Vault:</strong> If you
          enable our free <strong>Private Vault</strong> option at checkout, we
          guarantee that zero pages, reels, or photographs from your magazine
          will ever be posted on our social media channels.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          6. Limitation of Liability &amp; Governing Law
        </h2>
        <p>
          {s.brandName}’s maximum liability in connection with any order shall
          not exceed the total amount paid by the customer for that specific
          order. These Terms are governed by the laws of{" "}
          <strong>India</strong> (including the Information Technology Act, 2000
          and Consumer Protection (E-Commerce) Rules, 2020).
        </p>
      </section>
    </LegalLayout>
  );
}
