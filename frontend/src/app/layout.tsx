import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono, JetBrains_Mono, Nunito, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { FiltersProvider } from "@/lib/filters-context";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeSwitcher } from "@/components/theme-switcher";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const fontVars = [geistSans, geistMono, spaceGrotesk, fraunces, jakarta, jetbrains, nunito].map((f) => f.variable).join(" ");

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
