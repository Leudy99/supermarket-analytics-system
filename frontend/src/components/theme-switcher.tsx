"use client";
import { useEffect, useState } from "react";
import { PaletteIcon, CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Selector PROVISIONAL de propuestas de estilo: se quita cuando se elija una. */
const THEMES = [
  { id: "base", name: "Base (actual)", desc: "Verde y gris neutro, estilo shadcn", sw: ["#fafafa", "#1d7a5a", "#2563eb", "#f59e0b"] },
  { id: "grafito", name: "Grafito", desc: "Gris cálido sobrio, barra oscura, un solo acento naranja", sw: ["#33312e", "#ee7a2c", "#5a5753", "#eceae6"] },
  { id: "bosque", name: "Bosque", desc: "Verde profundo y crema, títulos con serif", sw: ["#264a35", "#f0eedd", "#e3b53a", "#c9622f"] },
  { id: "aurora", name: "Aurora", desc: "Oscuro con degradado violeta y tarjetas de vidrio", sw: ["#1c1830", "#d46ad6", "#45c8e0", "#e8c94f"] },
  { id: "arena", name: "Arena", desc: "Tonos arena, coral y azul polvo, redondeado amable", sw: ["#efe4d2", "#e0714a", "#6d93b0", "#c4b04e"] },
  { id: "mercado", name: "Mercado", desc: "Blanco brillante, rojo tomate y verde fresco", sw: ["#e04a37", "#ffffff", "#3fa65a", "#f2c53d"] },
  { id: "nordico", name: "Nórdico", desc: "Muy claro y aireado, azul grisáceo, líneas finas", sw: ["#fbfcfd", "#5a7fb0", "#d9b98a", "#7fb5b0"] },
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
