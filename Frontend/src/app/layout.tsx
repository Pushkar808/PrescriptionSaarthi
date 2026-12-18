import type { Metadata } from "next";
import React from "react";
import { PrescriptionProvider } from "@/context/PrescriptionContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "PrescriptionSaathi — Same salt, smarter spend",
  description:
    "Upload or capture an Indian prescription to compare exact-salt Jan Aushadhi generic alternatives and estimated monthly savings.",
  openGraph: {
    title: "PrescriptionSaathi — Same salt, smarter spend",
    description:
      "Upload or capture an Indian prescription to compare exact-salt Jan Aushadhi generic alternatives and estimated monthly savings.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@500;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased">
        <PrescriptionProvider>{children}</PrescriptionProvider>
      </body>
    </html>
  );
}
