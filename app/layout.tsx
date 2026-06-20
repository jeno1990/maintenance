import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ReposProvider } from "@/lib/api";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FrontlineOps",
  description: "Mobile-first maintenance operations for frontline teams",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FrontlineOps",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geist.variable} h-full`}>
      <body className="min-h-full antialiased">
        <ReposProvider>{children}</ReposProvider>
      </body>
    </html>
  );
}
