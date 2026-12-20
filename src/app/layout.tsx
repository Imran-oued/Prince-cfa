import type { Metadata, Viewport } from "next";
import { Outfit, Geist_Mono } from "next/font/google";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "./",
  },
  title: {
    default: "Mall des iPhones — Prince CFA | Boutique High-Tech à Ouagadougou",
    template: "%s",
  },
  description:
    "Découvrez Mall des iPhones (Prince CFA) à Ouagadougou : iPhone Duo, iPhone 18 Pro Max, iPhone 17 Pro Max, MacBook, iPad et accessoires authentiques au meilleur prix en FCFA.",
  keywords: [
    "Mall des iPhones",
    "Prince CFA",
    "iPhone Ouagadougou",
    "iPhone Burkina Faso",
    "acheter iPhone Ouagadougou",
    "iPhone Duo",
    "iPhone 18 Pro Max",
    "iPhone 17 Pro Max",
    "boutique Apple Ouagadougou",
  ],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: "Mall des iPhones - Prince CFA",
    title: "Mall des iPhones — Prince CFA | Boutique High-Tech à Ouagadougou",
    description:
      "Smartphones Apple, ordinateurs et accessoires authentiques à Ouagadougou (Koulouba). Paiement Orange Money, Wave ou retrait en boutique.",
    images: [{ url: "/icon-512.png", alt: "Mall des iPhones - Prince CFA" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mall des iPhones — Prince CFA | Ouagadougou",
    description:
      "iPhone authentiques, ordinateurs et high-tech au meilleur prix en FCFA à Ouagadougou.",
    images: ["/icon-512.png"],
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Mall des iPhones",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#F5F3EE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${outfit.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon-precomposed" sizes="180x180" href="/apple-touch-icon-precomposed.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <meta name="apple-mobile-web-app-title" content="Mall des iPhones" />
        <meta name="application-name" content="Mall des iPhones" />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-[#F5F3EE] text-[#18181B]">
        {children}
      </body>
    </html>
  );
}
