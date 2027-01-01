import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const sans = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://kayro-liart.vercel.app";
const socialImageUrl = new URL("/img/kayro-logo.png", appUrl).toString();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  other: {
    "facebook-domain-verification": "a0ulguhw38zw87vptmimophbccxkdz",
  },
  title: {
    default: "KAYRO — Boutique en ligne",
    template: "%s · KAYRO",
  },
  description:
    "Découvrez une sélection de produits de qualité chez KAYRO. Commandez facilement et payez à la livraison.",
  openGraph: {
    type: "website",
    siteName: "KAYRO",
    locale: "fr_FR",
    title: "KAYRO — Votre boutique en ligne",
    description:
      "Découvrez une sélection variée de produits pour améliorer votre quotidien.",
    images: [{ url: socialImageUrl,     alt: "Boutique KAYRO" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "KAYRO — Boutique en ligne",
    description: "Commandez facilement et payez à la livraison.",
    images: [socialImageUrl],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#17150F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-ivory font-sans text-ink">{children}</body>
    </html>
  );
}
