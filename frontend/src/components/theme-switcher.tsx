"use client";
import { useEffect, useState } from "react";
import { PaletteIcon, CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Selector PROVISIONAL de propuestas de estilo: se quita cuando se elija una. */
const THEMES = [
  { id: "base", name: "Base (actual)", desc: "Verde y gris neutro, estilo shadcn", sw: ["#fafafa", "#1d7a5a", "#2563eb", "#f59e0b"] },
  { id: "medianoche", name: "Medianoche", desc: "Barra lateral oscura, índigo, Space Grotesk", sw: ["#1d1b3a", "#4f46e5", "#0ea5c4", "#f5b43b"] },
  { id: "editorial", name: "Editorial", desc: "Papel cálido, títulos con serif, terracota", sw: ["#f6efe2", "#b4552d", "#3d6a9c", "#4a8a6b"] },
  { id: "oceano", name: "Océano", desc: "Azul suave, tarjetas muy redondeadas con sombra", sw: ["#e6f3f8", "#2a95a8", "#3a5fc8", "#e8a33c"] },
  { id: "terminal", name: "Terminal", desc: "Oscuro, monoespaciada, verde fósforo", sw: ["#0f1511", "#35e07e", "#e0c240", "#4bb3e6"] },
  { id: "pastel", name: "Pastel", desc: "Lavanda, esquinas muy redondeadas, tonos suaves", sw: ["#f1ebfa", "#9a6bd8", "#f0b27a", "#7fd6c2"] },
  { id: "contraste", name: "Contraste", desc: "Blanco y negro, bordes gruesos, amarillo", sw: ["#fffbe6", "#111111", "#f5d90a", "#3b4cd6"] },
];

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState("base");

  useEffect(() => { setTheme(localStorage.getItem("ui-theme") ?? "base"); }, []);

  const apply = (id: string) => {
    setTheme(id);
    localStorage.setItem("ui-theme", id);
    if (id === "base") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = id;
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2 font-sans">
      {open && (
        <div role="dialog" aria-label="Propuestas de estilo" className="w-72 rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl">
          <p className="px-2 pt-1 pb-2 text-xs text-muted-foreground">Propuestas de estilo (provisional)</p>
          <ul className="flex flex-col gap-1">
            {THEMES.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => apply(t.id)} aria-pressed={theme === t.id}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted", theme === t.id && "bg-muted")}>
                  <span className="flex shrink-0 overflow-hidden rounded-md ring-1 ring-black/10" aria-hidden>
                    {t.sw.map((c) => <span key={c} className="h-8 w-4" style={{ background: c }} />)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{t.name}</span>
                    <span className="block text-xs leading-snug text-muted-foreground">{t.desc}</span>
                  </span>
                  {theme === t.id && <CheckIcon className="size-4 shrink-0 text-primary" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border bg-popover px-4 py-2 text-sm font-medium text-popover-foreground shadow-lg hover:bg-muted">
        <PaletteIcon className="size-4" /> Estilo
      </button>
    </div>
  );
}
