import type { Metadata } from "next";
import { readStore } from "@/lib/store";
import LegalLayout from "@/components/LegalLayout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Official Refund, Replacement & Cancellation Policy for custom printed magazines at The Memory Edit.",
};

export default async function RefundPolicyPage() {
  const store = await readStore({ includeOrders: false });
  const s = store.settings;
  const email = s.supportEmail || "thememoryedit.in@gmail.com";

  return (
    <LegalLayout
      activePath="/refund-policy"
      badge="Customer Assurance"
      title="Refund & Cancellation Policy"
      lastUpdated="30 December 2026"
      brandName={s.brandName}
      instagramHandle={s.instagramHandle}
      supportEmail={email}
    >
      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          1. Cancellation Policy for Custom-Made Magazines
        </h2>
        <p>
          Every magazine created by <strong>{s.brandName}</strong> is{" "}
          <strong>100% bespoke and personalized</strong> around your individual
          photographs, stories, names, and memories — meaning it cannot be
          resold or restocked for any other customer.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>
              Before Design Work Starts (Within 15–30 Minutes of Payment):
            </strong>{" "}
            Because our editorial studio starts setting up your custom magazine
            shortly after confirmation, if you placed an order by mistake and
            notify us within{" "}
            <strong>15 to 30 minutes of payment</strong> (before design work
            has commenced), we will gladly cancel the order and issue a{" "}
            <strong>100% full refund</strong>.
          </li>
          <li>
            <strong>Once Layout Design or Printing Has Started:</strong>{" "}
            Confirmed orders <strong>cannot be cancelled or refunded</strong>{" "}
            once custom layout design work has begun (after the 15–30 minute
            window or once work starts) or after you have approved the 3D draft
            proof for printing.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          2. Free Draft Revisions Before Printing
        </h2>
        <p>
          Your satisfaction matters deeply to us. Before printing a single
          sheet, we share your complete interactive digital / 3D magazine draft
          proof so you can review every page and request text tweaks, font
          adjustments, or photo swaps until you love the layout. Because you
          approve the final proof prior to printing, refunds or free reprints
          are not applicable for customer-approved typos or low-resolution
          source photos submitted by the customer.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          3. Damaged in Transit or Manufacturing Defect (Free Reprint / Refund)
        </h2>
        <p>
          We hand-pack every magazine in protective sleeves inside our signature
          brown kraft mailers. However, in the rare event that your magazine
          arrives with:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Severe physical courier damage (torn or water-damaged pages),</li>
          <li>
            A printing defect (missing pages or pages printed differently from
            your approved 3D draft proof), or
          </li>
          <li>Wrong package delivered,</li>
        </ul>
        <p>
          Please contact us within <strong>48 hours of delivery</strong> at{" "}
          <a
            href={`mailto:${email}`}
            className="font-bold text-[#5B1924] underline"
          >
            {email}
          </a>{" "}
          or via Instagram DM (<strong>@{s.instagramHandle}</strong>) with your{" "}
          <strong>Order ID</strong> and a clear{" "}
          <strong>unboxing video / photographs</strong> showing the outer parcel
          and the defect. Upon verification, we will dispatch a{" "}
          <strong>100% free replacement reprint</strong> at zero shipping cost
          to you (or issue a full refund if a replacement cannot be fulfilled).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          4. Refund Processing Timeline (5–7 Business Days)
        </h2>
        <p>
          Whenever a refund is approved (such as an eligible pre-design
          cancellation, duplicate payment, or unfulfillable damaged order), the
          refund is initiated within <strong>24–48 hours</strong> and credited
          back to your <strong>original payment method</strong> (bank account /
          UPI / card) within <strong>5–7 business days</strong> as per standard
          banking &amp; RBI settlement timelines.
        </p>
      </section>
    </LegalLayout>
  );
}
