import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Caderno Digital • Professor Ricardo Fontes",
  description: "Biblioteca interativa de aulas e materiais",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen bg-[#FAFAF9] text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}