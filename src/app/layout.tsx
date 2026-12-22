import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Figtree, Gabarito, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const heading = Gabarito({ subsets: ["latin"], weight: "700", variable: "--font-heading" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "9 AM",
  description: "Explore campus, study against the clock, and find out what you actually know at 9 AM.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${heading.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
