"use client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface Option { value: string; label: string }

/** Select controlado con etiquetas: value "" = sin filtro. */
export function FilterSelect({ label, value, onChange, options, className }: {
  label: string; value: string; onChange: (v: string) => void; options: Option[]; className?: string;
}) {
  const items = options.map((o) => ({ value: o.value, label: o.label }));
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <Select items={items} value={value} onValueChange={(v) => onChange(v ?? "")}>
        <SelectTrigger className={className ?? "w-40 text-foreground"}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </label>
  );
}
