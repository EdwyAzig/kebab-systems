import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Istanbul Kebab · Ordina come piace a te",
  description: "Menu personalizzabile, ordini per il ritiro e gestione del locale. Demo privata Kebab Studio.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <body className="antialiased">{children}</body>
    </html>
  );
}
