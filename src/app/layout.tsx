import type { Metadata } from "next";
import { DemoPathBanner } from "@/components/demo-path-banner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shugyo",
  description: "A lifelong training companion for daily practice, steady refinement, and annual transformation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#080808] text-stone-100">
        <DemoPathBanner />
        {children}
      </body>
    </html>
  );
}
