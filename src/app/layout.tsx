import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { AuthGuard } from "@/components/AuthGuard";
import { Providers } from "@/components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "ZenComplyAI — HSE Compliance Platform",
  description: "AI-powered compliance management for Irish home care providers. HSE Audit Tool V3.5 — 8 scored sections, 50+ questions, 5-tier scoring. Reduce carer audit time by 97%.",
  keywords: ["HSE", "compliance", "healthcare", "Ireland", "home care", "carers", "audit tool", "ZenComplyAI"],
  authors: [{ name: "ZenComplyAI" }],
  openGraph: {
    title: "ZenComplyAI — HSE Compliance Platform",
    description: "AI-powered HSE compliance for Irish home care. Cut audit time from 45 minutes to 5 minutes per carer.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${inter.variable} font-sans antialiased min-h-screen bg-slate-50`}>
        <Providers>
          <AuthGuard>
            {children}
          </AuthGuard>
          <PrivacyNotice />
        </Providers>
      </body>
    </html>
  );
}
