import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TelemetryProvider } from "@/lib/telemetry/react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Telemetry Test Project",
  description: "Demo app for testing the session replay telemetry SDK",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const endpoint = process.env.NEXT_PUBLIC_TELEMETRY_ENDPOINT ?? "/api/rest";

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <TelemetryProvider endpoint={endpoint}>
          {children}
        </TelemetryProvider>
      </body>
    </html>
  );
}
