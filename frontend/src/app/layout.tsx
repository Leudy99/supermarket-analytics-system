import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Serif_Display, Figtree, Geist, Geist_Mono, IBM_Plex_Sans, Outfit, Sora } from "next/font/google";
import "./globals.css";
import { FiltersProvider } from "@/lib/filters-context";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeSwitcher } from "@/components/theme-switcher";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin"], weight: "400" });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const fontVars = [geistSans, geistMono, plex, dmSerif, sora, outfit, bricolage, figtree].map((f) => f.variable).join(" ");

// Aplica el estilo guardado antes de pintar para evitar el parpadeo (selector provisional de estilos).
const THEME_SCRIPT = `try{var t=localStorage.getItem("ui-theme");if(t&&t!=="base")document.documentElement.dataset.theme=t}catch(e){}`;

export const metadata: Metadata = {
  title: "Supermercado · Análisis de operaciones",
  description: "Dashboard de ventas, inventario, clientes y devoluciones por sucursal",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning className={`${fontVars} h-full antialiased`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="min-h-full bg-background text-foreground">
        <FiltersProvider>
          <AppShell>{children}</AppShell>
          <ThemeSwitcher />
        </FiltersProvider>
      </body>
    </html>
  );
}
