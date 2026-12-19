import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const titres = Fraunces({ variable: "--font-titres", subsets: ["latin"], weight: ["600", "700"] });
const texte = Inter({ variable: "--font-texte", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Together · Parlez une langue, ensemble",
  description: "Rejoignez des appels de groupe pour pratiquer une langue. Sans inscription : un pseudo suffit.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${titres.variable} ${texte.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
