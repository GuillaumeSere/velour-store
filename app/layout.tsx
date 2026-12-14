import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Vélour — objets et vêtements choisis",
    template: "%s · Vélour",
  },
  description:
    "Vélour est une maison parisienne d'objets et de vêtements choisis : vaisselle, textiles, luminaires et pièces intemporelles, livrés en France.",
  metadataBase: new URL("https://velour.example.com"),
  openGraph: {
    title: "Vélour — objets et vêtements choisis",
    description:
      "Vaisselle, textiles, luminaires et pièces intemporelles. Livraison offerte dès 80 €.",
    type: "website",
    locale: "fr_FR",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Geologica:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
