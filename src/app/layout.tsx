import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ThemeProvider from "@/components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TokenTally — LLM Cost Audit by Meterline",
  description:
    "Audit your LLM API bill across six providers. Compare model downgrades, prompt caching, batch pricing, routing, and committed capacity — free, no login required.",
  openGraph: {
    title: "TokenTally — LLM Cost Audit by Meterline",
    description:
      "See where your LLM API spend actually goes across six providers. Deterministic math, sourced prices, no login.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTally — LLM Cost Audit by Meterline",
    description:
      "Compare model tiers, caching, batching, and routing for your real LLM workloads.",
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-[var(--background)] text-[var(--foreground)]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
