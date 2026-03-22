import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { AuthGuard } from "@/components/AuthGuard";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Right at Home - Compliance Portal",
  description: "AI-powered compliance management for Right at Home Ireland. HSE Audit Tool V3.5 ready with automated document analysis and audit preparation.",
  keywords: ["HSE", "compliance", "healthcare", "Ireland", "Right at Home", "home care", "carers", "audit tool"],
  authors: [{ name: "ZenComplyAI" }],
  openGraph: {
    title: "Right at Home - Compliance Portal",
    description: "AI-powered compliance management for Right at Home Ireland. HSE Audit Tool V3.5 ready.",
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
        <AuthGuard>
          {children}
        </AuthGuard>
        <PrivacyNotice />
      </body>
    </html>
  );
}
