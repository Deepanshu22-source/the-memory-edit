import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Plus_Jakarta_Sans,
  Caveat,
} from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const caveat = Caveat({
  variable: "--font-script",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#FAF5EF",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://the-memory-edit.vercel.app"),
  applicationName: "The Memory Edit",
  title: {
    default:
      "The Memory Edit | Personalized Keepsake Magazines & Memory Books India",
    template: "%s | The Memory Edit",
  },
  description:
    "A little magazine, a lifetime of memories. Custom printed magazines & scrapbook keepsakes for anniversaries, best friends, proposals & birthdays — kraft-sealed and delivered pan-India.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Memory Edit",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/icons/favicon-64.png?v=2", sizes: "64x64", type: "image/png" },
      { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/icons/icon-192.png?v=2"],
    apple: [
      {
        url: "/apple-touch-icon.png?v=2",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  keywords: [
    "custom magazine gift India",
    "personalized magazine India",
    "anniversary magazine gift for parents",
    "best friend memory book India",
    "custom newspaper birthday gift India",
    "The Memory Edit",
  ],
  openGraph: {
    title: "The Memory Edit | Every Memory Deserves a Printed Page",
    description:
      "Custom editorial magazines & scrapbook keepsakes handcrafted around your photos, letters & songs — sealed in kraft with our blush TME emblem.",
    url: "https://the-memory-edit.vercel.app",
    siteName: "The Memory Edit",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/work/anniversary-cover-clean.jpg",
        width: 680,
        height: 928,
        alt: "The Memory Edit — Printed Custom Keepsake Magazine",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Memory Edit | Personalized Printed Magazines India",
    description:
      "A little magazine, a lifetime of memories — explore real 3D printed editions & customize yours.",
    images: ["/work/anniversary-cover-clean.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} ${caveat.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-[#FAF5EF] text-[#1F191B] selection:bg-[#F2CBD1] selection:text-[#1F191B]">
        {children}
      </body>
    </html>
  );
}
