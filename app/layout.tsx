import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from '@/components/features/Navbar';
import { AIChatbot } from "@/components/features/AIChatbot";
import { AppBackground } from "@/components/features/AppBackground";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Syncell",
  description: "Medical timeline platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-hidden">
        <AppBackground />
        <div className="relative z-10 flex min-h-full flex-col">
          <Navbar />
          <div className="flex-1">{children}</div>
          <AIChatbot />
        </div>
      </body>
    </html>
  );
}
