import type { Metadata, Viewport } from "next";
import { Fraunces, Lato } from "next/font/google";

import "./globals.css";

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  display: "swap",
});

// Editorial serif for display type (headlines, book titles) — gives the store a bookish voice.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
  display: "swap",
  variable: "--font-fraunces",
});

export const viewport: Viewport = {
  themeColor: "#A14F5B",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://bookstore.maekandex.com"),
  twitter: { card: "summary_large_image" },
  title: {
    default: "Maekandex Bookstore",
    template: "%s | Maekandex Bookstore",
  },
  description: "Books by African authors. Pay in Naira and read instantly on any device.",
  openGraph: {
    title: "Maekandex Bookstore",
    description: "Books by African authors. Pay in Naira and read instantly on any device.",
    siteName: "Maekandex Communications Limited",
    locale: "en_NG",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`scroll-smooth antialiased ${fraunces.variable}`} suppressHydrationWarning>
      <body className={`${lato.className} min-h-screen bg-white text-gray-900 selection:bg-[#A14F5B] selection:text-white`}>
        <noscript>
          {/* Without JS, scroll-reveal content would stay hidden — show it. */}
          <style>{`[style*="opacity:0"]{opacity:1!important;transform:none!important;filter:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
