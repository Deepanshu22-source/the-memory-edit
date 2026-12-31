import type { Metadata } from "next";
import { readStore } from "@/lib/store";
import LegalLayout from "@/components/LegalLayout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How The Memory Edit protects your personal photographs, letters, contact details, and Private Vault confidential orders.",
};

export default async function PrivacyPolicyPage() {
  const store = await readStore({ includeOrders: false });
  const s = store.settings;
  const email = s.supportEmail || "thememoryedit.in@gmail.com";

  return (
    <LegalLayout
      activePath="/privacy"
      badge="Your Privacy, Our Priority 🤍"
      title="Privacy Policy"
      lastUpdated="29 December 2026"
      brandName={s.brandName}
      instagramHandle={s.instagramHandle}
      supportEmail={email}
    >
      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          1. Our Confidential Keepsake Pledge
        </h2>
        <p>
          At <strong>{s.brandName}</strong>, we believe{" "}
          <em>“your memories are yours to share, not ours.”</em> Because custom
          magazines contain deeply personal family photographs, handwritten love
          letters, and private milestones, protecting your privacy and data
          security is at the heart of everything we build.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          2. Information We Collect
        </h2>
        <p>
          When you customize and order a magazine on our website, we collect
          only the information required to design, proof, print, and deliver
          your keepsake:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Contact &amp; Shipping Details:</strong> Full name, 10-digit
            mobile / WhatsApp number, email address, and complete doorstep
            courier delivery address (Flat/House No., Street, City, State, and
            6-digit PIN code).
          </li>
          <li>
            <strong>Customization Content:</strong> Photographs uploaded from
            your device or shared via Google Drive, cover titles, story notes,
            inside jokes, song titles, and optional friend/family wishes
            submitted via your Group-Wish link (<code>/wish/TME-XXXX</code>).
          </li>
          <li>
            <strong>Payment Reference Data:</strong> UPI UTR/reference numbers,
            payment confirmation screenshots, or authorized payment gateway
            transaction IDs. We <strong>never</strong> store your bank PIN, UPI
            PIN, or raw debit/credit card numbers on our servers.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          3. How We Use &amp; Protect Your Data
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Order Fulfillment &amp; Delivery:</strong> Your name, mobile
            number, and shipping address are shared strictly with our verified
            PAN-India courier partners solely to deliver your kraft-sealed
            package and send tracking updates.
          </li>
          <li>
            <strong>4-Digit PIN Proof Protection:</strong> Your uploaded photos,
            story notes, and 3D draft proofs on <code>/order/TME-XXXX</code> are
            locked behind the last 4 digits of your phone number so unauthorized
            visitors cannot view your private pages.
          </li>
          <li>
            <strong>100% Private Vault Option:</strong> When{" "}
            <strong>Private Vault</strong> is selected (enabled free by default
            at checkout), we strictly never publish or showcase your magazine
            spreads on Instagram or any marketing material.
          </li>
          <li>
            <strong>Zero Data Selling:</strong> We never sell, rent, or trade
            customer phone numbers, emails, addresses, or photographs to third
            parties or advertisers.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          4. Cloud Storage, Retention &amp; Photo Deletion
        </h2>
        <p>
          Order records are stored securely in encrypted cloud PostgreSQL
          databases (Neon) and TLS-protected media storage (Vercel Blob). Upon
          successful doorstep delivery of your printed magazine, you may email{" "}
          <a
            href={`mailto:${email}`}
            className="font-bold text-[#5B1924] underline"
          >
            {email}
          </a>{" "}
          or DM <strong>@{s.instagramHandle}</strong> at any time to request
          permanent deletion of all your uploaded photographs and print files
          from our studio archives.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-[#1F191B]">
          5. Cookies &amp; Local Browser Storage
        </h2>
        <p>
          We use essential functional storage (such as remembering your selected
          6-digit delivery PIN code and your recent Order Reference IDs on your
          own device) to provide a smooth app experience. We do not use
          invasive third-party ad-tracking cookies.
        </p>
      </section>
    </LegalLayout>
  );
}
