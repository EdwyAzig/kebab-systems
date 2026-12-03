import type { Metadata } from "next";
import "./globals.css";
import "./customer-menu.css";
import "./product-configurator.css";
import "./customer-orders.css";
import "./checkout.css";
import "./kitchen.css";
import "./business.css";
import "./management.css";
import "./kitchen-mobile.css";

export const metadata: Metadata = {
  title: "Il tuo locale · Menù e ordini",
  description: "Menù personalizzabile, ordini per il ritiro e gestione del locale.",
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
