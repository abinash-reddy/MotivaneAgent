import type { Metadata } from "next";
import { Instrument_Sans, Overpass } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";

const overpass = Overpass({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-overpass",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Motivane — Your life. Your budget. Your car.",
  description:
    "Tell Motivane how you drive and what you can spend in India. Get a transparent, source-backed shortlist with real cost calculations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${overpass.variable} ${instrumentSans.variable}`}>
      <body className="min-h-screen flex flex-col bg-day text-ink antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
