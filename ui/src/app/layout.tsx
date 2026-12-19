import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/UserContext";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import TanstackProvider from "@/context/TanstackProvider";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://crumbcodefiji.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Crumb Code | Online Cake Shop",
    template: "%s | Crumb Code",
  },
  description:
    "Crumb Code is your go-to online cake shop offering freshly baked cakes, cupcakes, and desserts for every occasion. Order now for fast delivery and unforgettable flavors.",
  keywords: [
    "Crumb Code",
    "online cake shop",
    "cake delivery",
    "birthday cakes",
    "custom cakes",
    "cupcakes",
    "desserts",
    "order cake online",
    "freshly baked cakes",
  ],
  authors: [{ name: "Crumb Code Team", url: SITE_URL }],
  creator: "Crumb Code",
  openGraph: {
    title: "Crumb Code | Freshly Baked Cakes Delivered to You",
    description:
      "Delicious cakes and desserts for every celebration. Shop now at Crumb Code.",
    url: "/",
    siteName: "Crumb Code",
    images: [
      {
        url: "/place-holder-cake.jpeg",
        alt: "Crumb Code - Online Cake Shop",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Crumb Code | Online Cake Shop",
    description:
      "Order custom cakes, cupcakes, and desserts online with fast delivery.",
    images: ["/place-holder-cake.jpeg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${roboto.variable} antialiased`}>
        <TanstackProvider>
          <AuthProvider>
            <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
            <Toaster />
          </AuthProvider>
        </TanstackProvider>
      </body>
    </html>
  );
}
