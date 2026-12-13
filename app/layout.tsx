import type { Metadata } from "next";
import localFont from "next/font/local";
import { Archivo, Instrument_Serif, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from 'react-hot-toast'
import SiteChrome from "@/components/shared/SiteChrome";
import { siteConfig } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import JsonLd, { storeJsonLd } from "@/components/seo/JsonLd";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
// IBM Plex Mono: small eyebrow labels
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});
// Archivo: body text, and (stretched wide + heavy) the big headlines via .font-wide
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-sans",
  display: "swap",
});
// Instrument Serif: elegant serif for headings and the italic accent words
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "Matchella | Cotton Pajamas in Kenya for Women & Kids",
    template: "%s | Matchella",
  },
  description: siteConfig.description,
  keywords: ["pajamas", "pajamas Kenya", "pajamas Nairobi", "cotton pajamas", "women pajamas", "kids pajamas", "pajama sets", "sleepwear Kenya", "nightwear Kenya", "matching pajamas", "Matchella"],
  alternates: { canonical: "/" },
  applicationName: "Matchella",
  // Google Search Console ownership (backup to public/google963e89cdb67c645e.html)
  verification: { google: "-8eFKYv8q71EWLfQMrV-aTbOYMkoZa3YK3cc0gbDfIY" },
  category: "shopping",
  openGraph: {
    type: "website",
    siteName: "Matchella",
    locale: "en_KE",
    title: "Matchella | Cotton Pajamas for Women & Kids",
    description: siteConfig.description,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" />
      </head>
      <body
        className={`${archivo.variable} ${instrumentSerif.variable} ${geistSans.variable} ${plexMono.variable} flex min-h-screen flex-col bg-cream font-sans text-ink antialiased`}
      >
        <JsonLd data={storeJsonLd()} />
        <SiteChrome>{children}</SiteChrome>
        <Toaster position="bottom-left" toastOptions={{
          // Global default options
          success: {
            style: {
              background: '#3E2723',
              color: '#FFEDA2',
            },
          },
          error: {
            style: {
              background: '#B42318',
              color: 'white',
            },
          },
        }} />
        <Analytics />
      </body>
    </html>
  );
}
