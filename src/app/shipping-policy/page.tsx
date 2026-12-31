import type { Metadata } from "next";
import { readStore } from "@/lib/store";
import LegalLayout from "@/components/LegalLayout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy",
  description:
    "PAN-India shipping charges (₹79, free on bulk orders) and 6–8 days custom magazine delivery timeline at The Memory Edit.",
};

export default async function ShippingPolicyPage() {
  const store = await readStore({ includeOrders: false });
  const s = store.settings;
  const email = s.supportEmail || "thememoryedit.in@gmail.com";
  const shipFee = s.shippingCharge ?? 79;
  const bulkMin = s.freeShippingBulkQty ?? 3;

  return (
    <LegalLayout
      activePath="/shipping-policy"
      badge="PAN-India Kraft Delivery"
      title="Shipping & Delivery Policy"
      lastUpdated="30 December 2026"
      brandName={s.brandName}
      instagramHandle={s.instagramHandle}
      supportEmail={email}
    >
      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          1. Shipping Coverage &amp; Charges
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Coverage:</strong> We ship across{" "}
            <strong>all serviceable PIN codes PAN-India</strong> via trusted
            courier partners (Delhivery, DTDC, BlueDart, Xpressbees &amp; India
            Post Speed Post for remote PIN codes).
          </li>
          <li>
            <strong>Standard Shipping Fee:</strong> Flat{" "}
            <strong>₹{shipFee} PAN India</strong> per order.
          </li>
          <li>
            <strong>Free Shipping on Bulk Orders:</strong> Orders of{" "}
            <strong>{bulkMin} or more copies</strong> qualify automatically for{" "}
            <strong>FREE PAN-India shipping (₹0)</strong>!
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          2. Crafting &amp; Delivery Timeline (6–8 Days)
        </h2>
        <p>
          Because every magazine is custom-designed from scratch (never an
          instant automated template), our standard end-to-end delivery timeline
          is{" "}
          <strong>
            6–8 days after receiving your complete photographs &amp; payment
          </strong>
          :
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Custom Layout &amp; 3D Draft Proof:</strong> ~2–3 days after
            receiving all photos, text notes, and booking confirmation.
          </li>
          <li>
            <strong>Client Review, Archival Print &amp; Kraft Sealing:</strong>{" "}
            ~1–2 days once you approve the 3D draft proof for printing.
          </li>
          <li>
            <strong>Courier Transit Across India:</strong> ~2–3 days depending
            on your city/state PIN zone.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          3. Packaging &amp; Live Order Tracking
        </h2>
        <p>
          Every magazine is carefully packed inside a protective inner sleeve
          and our signature brown kraft mailer sealed with the blush{" "}
          <strong>TME</strong> emblem. Once dispatched, your courier name and
          AWB tracking number are updated directly on your live Order Tracker (
          <code>/order/TME-XXXX</code>, also accessible anytime via the{" "}
          <strong>Orders</strong> tab using your mobile number or email).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          4. Address Accuracy &amp; Re-Delivery
        </h2>
        <p>
          Please ensure your complete flat/house number, street, landmark,
          6-digit PIN code, and active 10-digit mobile number are accurate at
          checkout. If a parcel is returned to origin (RTO) due to an
          incomplete address or repeated unreachable phone attempts by the
          courier, re-shipping charges (₹{shipFee}) will apply for
          re-dispatching the package.
        </p>
      </section>
    </LegalLayout>
  );
}
