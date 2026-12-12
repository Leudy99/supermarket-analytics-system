import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import "./globals.css";
import { FiltersProvider } from "@/lib/filters-context";
import { AppShell } from "@/components/layout/app-shell";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Supermercado · Análisis de operaciones",
  description: "Dashboard de ventas, inventario, clientes y devoluciones por sucursal",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${figtree.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        <FiltersProvider>
          <AppShell>{children}</AppShell>
        </FiltersProvider>
      </body>
    </html>
  );
}
