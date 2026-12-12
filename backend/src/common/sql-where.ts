/** Construye cláusulas WHERE parametrizadas. cada `?` del fragmento se reemplaza por $n. */
export class Where {
  private readonly conds: string[] = [];
  readonly params: unknown[] = [];

  add(fragment: string, value: unknown): this {
    if (value === undefined || value === null) return this;
    this.params.push(value);
    this.conds.push(fragment.split('?').join(`$${this.params.length}`)); // todos los ? comparten el mismo parámetro
    return this;
  }

  /** Rango [from, to) sobre una columna timestamptz; usa índices de fecha. */
  range(column: string, range: DateRange | null): this {
    if (!range) return this;
    this.add(`${column} >= ?::timestamptz`, range.from);
    this.add(`${column} < ?::timestamptz`, range.to);
    return this;
  }

  raw(fragment: string): this {
    this.conds.push(fragment);
    return this;
  }

  sql(): string {
    return this.conds.length ? `WHERE ${this.conds.join(' AND ')}` : '';
  }
}

export interface DateRange { from: string; to: string }
