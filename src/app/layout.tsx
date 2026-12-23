import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { EnregistrementSW } from "@/components/EnregistrementSW";
import "./globals.css";

const titres = Fraunces({ variable: "--font-titres", subsets: ["latin"], weight: ["600", "700"] });
const texte = Inter({ variable: "--font-texte", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Together · Parlez une langue, ensemble",
  description: "Rejoignez des appels de groupe pour pratiquer une langue. Sans inscription : un pseudo suffit.",
  applicationName: "Together",
  appleWebApp: { capable: true, title: "Together", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${titres.variable} ${texte.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <EnregistrementSW />
      </body>
    </html>
  );
}
