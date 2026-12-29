import { NextRequest, NextResponse } from "next/server";
import { lookupOrdersByContact, readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const contact = String(body.contact || "").trim();

    if (!contact) {
      return NextResponse.json(
        { error: "Please enter your 10-digit mobile number or email ID." },
        { status: 400 }
      );
    }

    const isEmail = contact.includes("@");
    const digits = contact.replace(/\D/g, "");
    if (!isEmail && digits.length < 10) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit mobile number or email address." },
        { status: 400 }
      );
    }

    const [orders, store] = await Promise.all([
      lookupOrdersByContact(contact),
      readStore(),
    ]);

    const results = orders.map((ord) => {
      const matchedDesign = store.designs.find((d) => d.id === ord.designId);
      const firstName = ord.customerName.split(" ")[0] || ord.customerName;
      return {
        id: ord.id,
        createdAt: ord.createdAt,
        customerFirstName: firstName,
        designTitle: ord.designTitle,
        packageName: ord.packageName,
        totalPages: ord.totalPages,
        finalTotal: ord.finalTotal,
        status: ord.status,
        proofStatus: ord.proofStatus || "not_uploaded",
        city: ord.city,
        state: ord.state,
        pinCode: ord.pinCode,
        courierName: ord.courierName,
        hasTracking: Boolean(ord.trackingNumber),
        coverImage: matchedDesign?.coverImage,
      };
    });

    return NextResponse.json(
      { orders: results },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("Order lookup failed:", err);
    return NextResponse.json(
      { error: "Unable to search orders right now." },
      { status: 500 }
    );
  }
}
