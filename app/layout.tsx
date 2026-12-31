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
    default: "KAYRO — Gourde isotherme",
    template: "%s · KAYRO",
  },
  description:
    "Commandez votre gourde isotherme KAYRO en ligne et payez uniquement à la livraison. Livraison à Ouagadougou.",
  openGraph: {
    type: "website",
    siteName: "KAYRO",
    locale: "fr_FR",
    title: "KAYRO — Commandez, payez à la livraison",
    description:
      "Gourde isotherme élégante et pratique. Commandez en quelques minutes et payez à la livraison.",
    images: [{ url: socialImageUrl, alt: "Gourde isotherme KAYRO" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "KAYRO — Paiement à la livraison",
    description: "Commandez, payez à la livraison. Livraison à Ouagadougou.",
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
