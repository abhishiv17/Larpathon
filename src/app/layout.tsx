import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Figtree, Gabarito, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const heading = Gabarito({ subsets: ["latin"], weight: "700", variable: "--font-heading" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Sure? — A confidence quiz",
  description: "Turn your notes into a quiz and put your confidence on the line.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

