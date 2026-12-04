import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz", "SOFT"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: { default: "Longevity Lab — Allenamento per durare", template: "%s · Longevity Lab" },
  description:
    "Video di mobilità, forza, resistenza e prevenzione per la tua salute e longevità, scelti per te da un preparatore atletico. 20 giorni di prova gratuita.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${fraunces.variable} ${manrope.variable}`}>
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
