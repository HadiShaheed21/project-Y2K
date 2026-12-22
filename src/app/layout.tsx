import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";
import { brand } from "@/lib/brand";

const displayFont = localFont({
  src: "./fonts/BarlowCondensed-BlackItalic.ttf",
  weight: "900",
  style: "italic",
  display: "swap",
  variable: "--font-y2k-display",
});

export const instant = false;

export const metadata: Metadata = {
  title: `${brand.name} — ${brand.tagline}`,
  description: brand.description,
  openGraph: { title: `${brand.name} — ${brand.tagline}`, description: brand.description, type: 'website' },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-storefront-locale") === "ar" ? "ar" : "en";

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`h-full antialiased ${displayFont.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
