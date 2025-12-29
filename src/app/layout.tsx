import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PrivacyNotice } from "@/components/PrivacyNotice";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "AuditReady - Healthcare Compliance Automation",
  description: "AI-powered compliance audit automation for Irish healthcare providers. Reduce audit time from 45 minutes to 5 minutes per carer file.",
  keywords: ["HIQA", "compliance", "healthcare", "Ireland", "audit", "carers", "training certificates"],
  authors: [{ name: "AuditReady" }],
  openGraph: {
    title: "AuditReady - Healthcare Compliance Automation",
    description: "AI-powered compliance audit automation for Irish healthcare providers",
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
        {children}
        <PrivacyNotice />
      </body>
    </html>
  );
}
