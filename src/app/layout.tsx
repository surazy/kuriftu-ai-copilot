import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://kuriftu-ai-copilot.vercel.app'),
  title: "Kuriftu Orchestrator | Core Infrastructure",
  description: "Advanced Resort Digital Backbone Control Center for Kuriftu Resort.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
       {/* Explicit body font application to ensure style consistency */}
      <body className="antialiased font-sans">{children}</body>
    </html>
  );
}
