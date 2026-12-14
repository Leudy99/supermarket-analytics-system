/**
 * Datos de demostración (100% ficticios). Determinista: misma semilla => mismos datos.
 * Simula 2 años de operación cronológicamente para que el stock nunca sea negativo.
 */
import bcrypt from 'bcryptjs';
import { PoolClient } from 'pg';
import { createPool } from '../database.service';

// ---------- utilidades ----------
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20260101);
const rint = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const pick = <T>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
const chance = (p: number) => rnd() < p;
const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
function weighted<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rnd() * total;
  for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x <= 0) return items[i]; }
  return items[items.length - 1];
}
const pad = (n: number, l = 2) => String(n).padStart(l, '0');
const ts = (d: Date, h: number, m: number) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(h)}:${pad(m)}:00-04:00`;

/** INSERT multi-fila parametrizado (los nombres de tabla/columna son constantes del código). */
async function insertMany(
  c: PoolClient, table: string, cols: string[], rows: unknown[][], returning?: string,
): Promise<any[]> {
  if (!rows.length) return [];
  const params: unknown[] = [];
  const values = rows.map((row) => `(${row.map((v) => { params.push(v); return `$${params.length}`; }).join(',')})`);
  const res = await c.query(
    `INSERT INTO ${table} (${cols.join(',')}) VALUES ${values.join(',')} ${returning ? `RETURNING ${returning}` : ''}`,
    params,
  );
  return res.rows;
}

// ---------- datos base ----------
const BRANCHES = [
  { code: 'CEN', name: 'Sucursal Centro', address: 'Av. Principal 120, Centro', phone: '809-555-0101', weight: 1.35 },
  { code: 'NOR', name: 'Sucursal Norte', address: 'Calle Las Palmas 45, Zona Norte', phone: '809-555-0102', weight: 1.0 },
  { code: 'SUR', name: 'Sucursal Sur', address: 'Carretera Sur Km 3, Zona Sur', phone: '809-555-0103', weight: 0.7 },
];
const CATEGORIES = ['Lácteos', 'Carnes y Embutidos', 'Frutas y Verduras', 'Panadería', 'Bebidas', 'Limpieza', 'Cuidado Personal', 'Despensa', 'Congelados', 'Snacks'];
const SUBCATEGORIES: Record<string, string> = { Quesos: 'Lácteos', Refrescos: 'Bebidas' };
const BRANDS = ['Campo Fresco', 'Sol Naciente', 'Casa Verde', 'Delicias del Valle', 'Bonanza', 'PuraVida', 'Mar Azul', 'Don Mateo', 'Brisa', 'Familiar', 'Aurora', 'Cumbre'];
type P = [string, string, string, number]; // nombre, categoría, unidad, precio
const PRODUCTS: P[] = [
  ['Leche entera 1L', 'Lácteos', 'LT', 85], ['Leche descremada 1L', 'Lácteos', 'LT', 92], ['Yogurt natural 1L', 'Lácteos', 'UN', 120],
  ['Mantequilla 250g', 'Lácteos', 'UN', 165], ['Crema de leche 200ml', 'Lácteos', 'UN', 78], ['Queso blanco', 'Quesos', 'LB', 210],
  ['Queso amarillo en lonjas', 'Quesos', 'PK', 185], ['Queso mozzarella', 'Quesos', 'LB', 240],
  ['Pechuga de pollo', 'Carnes y Embutidos', 'LB', 115], ['Muslos de pollo', 'Carnes y Embutidos', 'LB', 85], ['Carne molida de res', 'Carnes y Embutidos', 'LB', 175],
  ['Chuleta de cerdo', 'Carnes y Embutidos', 'LB', 150], ['Salami', 'Carnes y Embutidos', 'LB', 195], ['Jamón de pavo', 'Carnes y Embutidos', 'LB', 230], ['Salchichas 12un', 'Carnes y Embutidos', 'PK', 110],
  ['Plátano verde', 'Frutas y Verduras', 'UN', 25], ['Banano', 'Frutas y Verduras', 'LB', 30], ['Tomate', 'Frutas y Verduras', 'LB', 45], ['Cebolla', 'Frutas y Verduras', 'LB', 38],
  ['Papa', 'Frutas y Verduras', 'LB', 40], ['Zanahoria', 'Frutas y Verduras', 'LB', 35], ['Aguacate', 'Frutas y Verduras', 'UN', 60], ['Limón', 'Frutas y Verduras', 'LB', 55], ['Piña', 'Frutas y Verduras', 'UN', 95], ['Manzana roja', 'Frutas y Verduras', 'LB', 80],
  ['Pan de agua', 'Panadería', 'UN', 8], ['Pan sobao', 'Panadería', 'PK', 55], ['Pan integral', 'Panadería', 'PK', 95], ['Donas glaseadas 6un', 'Panadería', 'PK', 150], ['Galletas de soda', 'Panadería', 'PK', 48],
  ['Agua 500ml', 'Bebidas', 'UN', 25], ['Agua 5 galones', 'Bebidas', 'UN', 95], ['Jugo de naranja 1L', 'Bebidas', 'LT', 105], ['Cerveza lata 355ml', 'Bebidas', 'UN', 70], ['Café molido 1lb', 'Bebidas', 'PK', 285], ['Té verde 20 sobres', 'Bebidas', 'PK', 130],
  ['Refresco cola 2L', 'Refrescos', 'LT', 90], ['Refresco naranja 2L', 'Refrescos', 'LT', 90], ['Refresco limón 355ml', 'Refrescos', 'UN', 35],
  ['Detergente en polvo 1kg', 'Limpieza', 'KG', 160], ['Cloro 1L', 'Limpieza', 'LT', 65], ['Desinfectante 900ml', 'Limpieza', 'UN', 120], ['Jabón de platos 750ml', 'Limpieza', 'UN', 98], ['Papel higiénico 12 rollos', 'Limpieza', 'PK', 310], ['Servilletas 200un', 'Limpieza', 'PK', 75], ['Esponjas 3un', 'Limpieza', 'PK', 60],
  ['Champú 400ml', 'Cuidado Personal', 'UN', 235], ['Jabón de baño 3un', 'Cuidado Personal', 'PK', 105], ['Pasta dental 100ml', 'Cuidado Personal', 'UN', 118], ['Desodorante roll-on', 'Cuidado Personal', 'UN', 145], ['Cepillo dental', 'Cuidado Personal', 'UN', 70], ['Toallas sanitarias 10un', 'Cuidado Personal', 'PK', 90],
  ['Arroz blanco', 'Despensa', 'LB', 32], ['Habichuelas rojas', 'Despensa', 'LB', 58], ['Azúcar', 'Despensa', 'LB', 36], ['Sal 1kg', 'Despensa', 'KG', 20], ['Aceite vegetal 1L', 'Despensa', 'LT', 175], ['Harina de trigo 2lb', 'Despensa', 'PK', 85],
  ['Pasta espagueti 400g', 'Despensa', 'PK', 45], ['Salsa de tomate 220g', 'Despensa', 'UN', 38], ['Atún en lata', 'Despensa', 'UN', 85], ['Huevos 30un', 'Despensa', 'PK', 235], ['Avena 500g', 'Despensa', 'PK', 70], ['Cereal de maíz 400g', 'Despensa', 'PK', 215],
  ['Helado vainilla 1L', 'Congelados', 'LT', 195], ['Pizza congelada', 'Congelados', 'UN', 260], ['Vegetales mixtos congelados', 'Congelados', 'PK', 130], ['Nuggets de pollo 500g', 'Congelados', 'PK', 225], ['Papas fritas congeladas', 'Congelados', 'PK', 160],
  ['Papitas fritas 150g', 'Snacks', 'UN', 85], ['Galletas de chocolate', 'Snacks', 'PK', 65], ['Maní salado 200g', 'Snacks', 'UN', 72], ['Chocolate en barra', 'Snacks', 'UN', 55], ['Palomitas de maíz', 'Snacks', 'PK', 48], ['Caramelos surtidos', 'Snacks', 'PK', 40],
];
const SUPPLIERS: [string, string[]][] = [
  ['Distribuidora Lácteos del Este', ['Lácteos', 'Quesos']], ['Cárnicos Don Pedro', ['Carnes y Embutidos', 'Congelados']],
  ['Agro Mercado Nacional', ['Frutas y Verduras']], ['Panificadora La Espiga', ['Panadería']], ['Bebidas Nacionales SRL', ['Bebidas', 'Refrescos']],
  ['Importadora Limpio Hogar', ['Limpieza', 'Cuidado Personal']], ['Mayorista Granos y Más', ['Despensa']], ['Snacks Express', ['Snacks']],
];
const FIRST = ['Ana', 'Carlos', 'María', 'José', 'Luisa', 'Pedro', 'Carmen', 'Miguel', 'Rosa', 'Juan', 'Laura', 'Rafael', 'Elena', 'Andrés', 'Sofía', 'Luis', 'Paula', 'Diego', 'Marta', 'Felipe', 'Isabel', 'Ramón', 'Gloria', 'Héctor'];
const LAST = ['Pérez', 'Gómez', 'Rodríguez', 'Fernández', 'Martínez', 'Santos', 'Díaz', 'Reyes', 'Cruz', 'Morales', 'Ortiz', 'Castillo', 'Vargas', 'Peña', 'Núñez', 'Ramírez', 'Jiménez', 'Mejía'];
const TAX = 0.18;
const DAY = 864e5;
const START = Date.UTC(2024, 0, 2);
const END = Date.UTC(2026, 11, 10);

interface Prod { id: number; name: string; cat: string; unit: string; price: number; cost: number; frac: boolean; pop: number; supplier: number; min: number }
interface SoldDetail { id: number; saleId: number; branch: number; productId: number; qty: number; lineTotal: number; paymentMethod: number; day: number }

async function main() {
  const pool = createPool();
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const cnt = await c.query('SELECT COUNT(*)::int AS n FROM branches');
    if (cnt.rows[0].n > 0) {
      await c.query('ROLLBACK');
      console.log('La BD ya tiene datos; no se cargan de nuevo (para reiniciar: pnpm db:setup).');
      return;
    }

    // ----- catálogos dependientes -----
    const unit = Object.fromEntries((await c.query('SELECT code, unit_id FROM units_of_measure')).rows.map((r) => [r.code, Number(r.unit_id)]));
    const unitFrac: Record<string, boolean> = { UN: false, PK: false, KG: true, LB: true, LT: true };
    const pm = (await c.query('SELECT payment_method_id, code FROM payment_methods')).rows;
    const mt = Object.fromEntries((await c.query('SELECT code, movement_type_id FROM movement_types')).rows.map((r) => [r.code, Number(r.movement_type_id)]));
    const reasons = (await c.query('SELECT return_reason_id, name FROM return_reasons')).rows;
    const disp = Object.fromEntries((await c.query('SELECT code, return_disposition_id FROM return_dispositions')).rows.map((r) => [r.code, Number(r.return_disposition_id)]));
    const roleId = Object.fromEntries((await c.query('SELECT name, role_id FROM roles')).rows.map((r) => [r.name, Number(r.role_id)]));

    // ----- usuarios (hash bcrypt; contraseña demo en el README) -----
    const hash = await bcrypt.hash('Demo1234!', 10);
    const users = await insertMany(c, 'users', ['full_name', 'email', 'password_hash'], [
      ['Admin Demo', 'admin@supermercado.demo', hash],
      ['Gerente Demo', 'gerente@supermercado.demo', hash],
      ['Cajero Demo', 'cajero@supermercado.demo', hash],
    ], 'user_id');
    const [adminId, managerId, cashierId] = users.map((u) => Number(u.user_id));
    await insertMany(c, 'user_roles', ['user_id', 'role_id'], [
      [adminId, roleId.ADMIN], [managerId, roleId.MANAGER], [cashierId, roleId.CASHIER],
    ]);

    // ----- sucursales, categorías, marcas -----
    const branchRows = await insertMany(c, 'branches', ['code', 'name', 'address', 'phone'],
      BRANCHES.map((b) => [b.code, b.name, b.address, b.phone]), 'branch_id, code');
    const branches = branchRows.map((r, i) => ({ id: Number(r.branch_id), code: r.code as string, weight: BRANCHES[i].weight }));
    const catId: Record<string, number> = {};
    for (const n of CATEGORIES) catId[n] = Number((await insertMany(c, 'categories', ['name'], [[n]], 'category_id'))[0].category_id);
    for (const [n, parent] of Object.entries(SUBCATEGORIES))
      catId[n] = Number((await insertMany(c, 'categories', ['name', 'parent_category_id'], [[n, catId[parent]]], 'category_id'))[0].category_id);
    const brandIds = (await insertMany(c, 'brands', ['name'], BRANDS.map((b) => [b]), 'brand_id')).map((r) => Number(r.brand_id));

    // ----- proveedores -----
    const supRows = await insertMany(c, 'suppliers', ['tax_identifier', 'name', 'contact_name', 'phone', 'email'],
      SUPPLIERS.map(([n], i) => [`1-0${i + 1}-${10000 + i * 137}-${i + 1}`, n, `${pick(FIRST)} ${pick(LAST)}`, `809-555-02${pad(i)}`, `ventas${i + 1}@proveedor.example`]), 'supplier_id');
    const supplierOfCategory: Record<string, number> = {};
    SUPPLIERS.forEach(([, cats], i) => cats.forEach((cname) => (supplierOfCategory[cname] = Number(supRows[i].supplier_id))));

    // ----- productos -----
    const prodRows = await insertMany(c, 'products',
      ['sku', 'barcode', 'name', 'category_id', 'brand_id', 'unit_id', 'current_price', 'minimum_stock'],
      PRODUCTS.map(([name, cat, u, price], i) => [
        `SKU-${pad(i + 1, 4)}`, `7460${pad(i + 1, 8)}`, name, catId[cat], pick(brandIds), unit[u], price,
        unitFrac[u] ? rint(15, 40) : rint(20, 60),
      ]), 'product_id, minimum_stock');
    const order = PRODUCTS.map((_, i) => i).sort(() => rnd() - 0.5); // popularidad tipo Pareto, barajada
    const products: Prod[] = PRODUCTS.map(([name, cat, u, price], i) => ({
      id: Number(prodRows[i].product_id), name, cat, unit: u, price, frac: unitFrac[u],
      cost: r2(price * (0.62 + rnd() * 0.16)), pop: 1 / Math.pow(order.indexOf(i) + 1, 0.75),
      supplier: supplierOfCategory[cat], min: Number(prodRows[i].minimum_stock),
    }));
    await insertMany(c, 'product_suppliers', ['product_id', 'supplier_id', 'supplier_product_code', 'reference_cost', 'is_preferred'],
      products.map((p, i) => [p.id, p.supplier, `PRV-${pad(i + 1, 4)}`, p.cost, true]));

    // ----- clientes -----
    const custRows = await insertMany(c, 'customers', ['customer_code', 'first_name', 'last_name', 'phone', 'email', 'created_at'],
      Array.from({ length: 160 }, (_, i) => [
        `CLI-${pad(i + 1, 4)}`, pick(FIRST), pick(LAST), `809-555-${pad(1000 + i, 4)}`,
        chance(0.7) ? `cliente${i + 1}@correo.example` : null, ts(new Date(START - rint(1, 300) * DAY), 10, 0),
      ]), 'customer_id');
    const customerIds = custRows.map((r) => Number(r.customer_id));
    const customerWeights = customerIds.map((_, i) => 1 / Math.pow(i + 1, 0.6)); // frecuentes vs ocasionales

    // ----- simulación cronológica -----
    const stock = new Map<string, number>();
    const getStock = (b: number, p: number) => stock.get(`${b}:${p}`) ?? 0;
    const addStock = (b: number, p: number, q: number) => stock.set(`${b}:${p}`, r3(getStock(b, p) + q));
    const receipt = new Map<number, number>();
    const soldDetails: SoldDetail[] = [];
    const counts = { sales: 0, cancelled: 0, purchases: 0, transfers: 0, adjustments: 0, returns: 0, movements: 0 };

    async function purchase(branch: number, supplier: number, lines: { p: Prod; qty: number }[], when: string) {
      let subtotal = 0, taxTotal = 0;
      const calc = lines.map((l) => {
        const net = r2(l.qty * l.p.cost); const tax = r2(net * TAX);
        subtotal += net; taxTotal += tax;
        return { ...l, net, tax };
      });
      const [h] = await insertMany(c, 'purchases',
        ['branch_id', 'supplier_id', 'user_id', 'supplier_invoice_number', 'purchased_at', 'status', 'subtotal', 'tax_total', 'total'],
        [[branch, supplier, managerId, `FAC-${rint(100000, 999999)}`, when, 'RECEIVED', r2(subtotal), r2(taxTotal), r2(subtotal + taxTotal)]], 'purchase_id');
      const det = await insertMany(c, 'purchase_details',
        ['purchase_id', 'line_number', 'product_id', 'quantity', 'unit_cost_snapshot', 'tax_amount', 'line_total'],
        calc.map((l, i) => [h.purchase_id, i + 1, l.p.id, l.qty, l.p.cost, l.tax, r2(l.net + l.tax)]), 'purchase_detail_id');
      await insertMany(c, 'inventory_movements',
        ['branch_id', 'product_id', 'movement_type_id', 'user_id', 'quantity_change', 'occurred_at', 'purchase_detail_id'],
        calc.map((l, i) => [branch, l.p.id, mt.PURCHASE, managerId, l.qty, when, det[i].purchase_detail_id]));
      calc.forEach((l) => addStock(branch, l.p.id, l.qty));
      counts.purchases++; counts.movements += calc.length;
    }

    async function restock(branch: number, d: Date, initial: boolean) {
      const bySupplier = new Map<number, { p: Prod; qty: number }[]>();
      for (const p of products) {
        const have = getStock(branch, p.id);
        if (!initial && have >= p.min * 1.3) continue;
        // últimas semanas: algunos productos quedan sin reabastecer para que existan alertas de bajo stock
        if (!initial && d.getTime() > Date.UTC(2026, 10, 1) && (p.id + branch) % 4 === 0) continue;
        const qty = Math.ceil(p.min * (initial ? 2.2 : 3) - have);
        if (qty <= 0) continue;
        if (!bySupplier.has(p.supplier)) bySupplier.set(p.supplier, []);
        bySupplier.get(p.supplier)!.push({ p, qty });
      }
      for (const [sup, lines] of bySupplier) await purchase(branch, sup, lines, ts(d, 7, rint(0, 30)));
    }

    async function makeSale(b: { id: number; code: string }, d: Date, cancelled: boolean) {
      const nLines = weighted([1, 2, 3, 4, 5, 6], [18, 28, 24, 16, 9, 5]);
      const chosen = new Set<number>();
      const lines: { p: Prod; qty: number; disc: number; net: number; tax: number }[] = [];
      for (let i = 0; i < nLines; i++) {
        const p = weighted(products, products.map((x) => x.pop));
        if (chosen.has(p.id)) continue;
        const qty = p.frac ? r3(rint(1, 12) * 0.25) : weighted([1, 2, 3, 4, 6], [45, 30, 15, 7, 3]);
        if (!cancelled && getStock(b.id, p.id) < qty) continue;
        chosen.add(p.id);
        const gross = r2(qty * p.price);
        const disc = chance(0.1) ? r2(gross * pick([0.05, 0.1])) : 0;
        const net = r2(gross - disc);
        lines.push({ p, qty, disc, net, tax: r2(net * TAX) });
      }
      if (!lines.length) return;
      const hour = weighted([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], [3, 5, 7, 8, 9, 6, 5, 6, 8, 10, 11, 8, 4]);
      const when = ts(d, hour, rint(0, 59));
      const subtotal = r2(lines.reduce((a, l) => a + l.qty * l.p.price, 0));
      const discount = r2(lines.reduce((a, l) => a + l.disc, 0));
      const tax = r2(lines.reduce((a, l) => a + l.tax, 0));
      const total = r2(subtotal - discount + tax);
      const num = (receipt.get(b.id) ?? 0) + 1; receipt.set(b.id, num);
      const cust = chance(0.62) ? weighted(customerIds, customerWeights) : null;
      const [s] = await insertMany(c, 'sales',
        ['branch_id', 'customer_id', 'user_id', 'receipt_number', 'sold_at', 'status', 'subtotal', 'discount_total', 'tax_total', 'total'],
        [[b.id, cust, cashierId, `${b.code}-${pad(num, 6)}`, when, cancelled ? 'CANCELLED' : 'COMPLETED', subtotal, discount, tax, total]], 'sale_id');
      const det = await insertMany(c, 'sale_details',
        ['sale_id', 'line_number', 'product_id', 'quantity', 'unit_price_snapshot', 'discount_amount', 'tax_amount', 'line_total'],
        lines.map((l, i) => [s.sale_id, i + 1, l.p.id, l.qty, l.p.price, l.disc, l.tax, r2(l.net + l.tax)]), 'sale_detail_id');
      if (cancelled) { counts.cancelled++; return; } // anulada: conserva el documento, sin pagos ni movimientos

      // pagos: 1 o 2 métodos; la suma cubre exactamente el total
      const weights: Record<string, number> = { CASH: 45, CARD: 40, TRANSFER: 15 };
      const m1 = weighted(pm, pm.map((m) => weights[m.code]));
      let pays: [number, number][] = [[Number(m1.payment_method_id), total]];
      if (total > 400 && chance(0.15)) {
        const m2 = pick(pm.filter((m) => m !== m1));
        const part = r2(total * pick([0.3, 0.5]));
        pays = [[Number(m1.payment_method_id), r2(total - part)], [Number(m2.payment_method_id), part]];
      }
      await insertMany(c, 'sale_payments', ['sale_id', 'payment_method_id', 'amount', 'paid_at'], pays.map(([m, a]) => [s.sale_id, m, a, when]));
      await insertMany(c, 'inventory_movements',
        ['branch_id', 'product_id', 'movement_type_id', 'user_id', 'quantity_change', 'occurred_at', 'sale_detail_id'],
        lines.map((l, i) => [b.id, l.p.id, mt.SALE, cashierId, -l.qty, when, det[i].sale_detail_id]));
      lines.forEach((l, i) => {
        addStock(b.id, l.p.id, -l.qty);
        soldDetails.push({ id: Number(det[i].sale_detail_id), saleId: Number(s.sale_id), branch: b.id, productId: l.p.id, qty: l.qty, lineTotal: r2(l.net + l.tax), paymentMethod: pays[0][0], day: d.getTime() });
      });
      counts.sales++; counts.movements += lines.length;
    }

    async function transfer(src: number, dst: number, d: Date) {
      const cands = products.filter((p) => getStock(src, p.id) > p.min * 1.8);
      if (cands.length < 2) return;
      const chosen = [...cands].sort(() => rnd() - 0.5).slice(0, rint(2, 5));
      const when = ts(d, 9, 15);
      const [t] = await insertMany(c, 'stock_transfers', ['source_branch_id', 'destination_branch_id', 'user_id', 'transferred_at', 'status', 'notes'],
        [[src, dst, managerId, when, 'COMPLETED', 'Reabastecimiento entre sucursales']], 'transfer_id');
      const lines = chosen.map((p) => ({ p, qty: p.frac ? r3(Math.floor(getStock(src, p.id) * 0.25 * 4) / 4) : Math.max(1, Math.floor(getStock(src, p.id) * 0.25)) }));
      const det = await insertMany(c, 'stock_transfer_details', ['transfer_id', 'product_id', 'quantity'], lines.map((l) => [t.transfer_id, l.p.id, l.qty]), 'transfer_detail_id');
      const mv: unknown[][] = [];
      lines.forEach((l, i) => {
        mv.push([src, l.p.id, mt.TRANSFER_OUT, managerId, -l.qty, when, det[i].transfer_detail_id, 'OUT']);
        mv.push([dst, l.p.id, mt.TRANSFER_IN, managerId, l.qty, when, det[i].transfer_detail_id, 'IN']);
        addStock(src, l.p.id, -l.qty); addStock(dst, l.p.id, l.qty);
      });
      await insertMany(c, 'inventory_movements',
        ['branch_id', 'product_id', 'movement_type_id', 'user_id', 'quantity_change', 'occurred_at', 'transfer_detail_id', 'transfer_direction'], mv);
      counts.transfers++; counts.movements += mv.length;
    }

    async function adjustment(branch: number, d: Date) {
      const when = ts(d, 20, 30);
      const lines = [...products].sort(() => rnd() - 0.5).slice(0, rint(1, 3)).map((p) => {
        const loss = chance(0.8);
        const qty = loss
          ? -Math.min(getStock(branch, p.id), p.frac ? r3(rint(1, 8) * 0.5) : rint(1, 5))
          : (p.frac ? r3(rint(1, 6) * 0.5) : rint(1, 4));
        return { p, qty, detail: loss ? pick(['Merma', 'Producto vencido', 'Rotura en góndola', 'Diferencia de conteo']) : 'Sobrante en conteo físico' };
      }).filter((l) => l.qty !== 0);
      if (!lines.length) return;
      const [a] = await insertMany(c, 'stock_adjustments', ['branch_id', 'user_id', 'adjusted_at', 'reason', 'status'],
        [[branch, managerId, when, 'Conteo físico de inventario', 'POSTED']], 'adjustment_id');
      const det = await insertMany(c, 'stock_adjustment_details', ['adjustment_id', 'product_id', 'quantity_change', 'reason_detail'],
        lines.map((l) => [a.adjustment_id, l.p.id, l.qty, l.detail]), 'adjustment_detail_id');
      await insertMany(c, 'inventory_movements',
        ['branch_id', 'product_id', 'movement_type_id', 'user_id', 'quantity_change', 'occurred_at', 'adjustment_detail_id'],
        lines.map((l, i) => [branch, l.p.id, l.qty > 0 ? mt.ADJUST_IN : mt.ADJUST_OUT, managerId, l.qty, when, det[i].adjustment_detail_id]));
      lines.forEach((l) => addStock(branch, l.p.id, l.qty));
      counts.adjustments++; counts.movements += lines.length;
    }

    // stock inicial
    for (const b of branches) await restock(b.id, new Date(START - 3 * DAY), true);

    // días de operación
    for (let t = START; t <= END; t += DAY) {
      const d = new Date(t);
      const dow = d.getUTCDay(), month = d.getUTCMonth();
      if (dow === 1) for (const b of branches) await restock(b.id, d, false);
      const season = (month === 11 ? 1.6 : month === 0 ? 0.85 : month === 5 || month === 6 ? 1.15 : 1) * (1 + ((t - START) / (END - START)) * 0.25);
      const weekday = [1.1, 0.8, 0.8, 0.85, 0.95, 1.25, 1.35][dow];
      for (const b of branches) {
        const mean = 0.5 * b.weight * season * weekday;
        const n = Math.floor(mean) + (chance(mean - Math.floor(mean)) ? 1 : 0);
        for (let i = 0; i < n; i++) await makeSale(b, d, chance(0.012));
        if (chance(0.012)) await transfer(b.id, pick(branches.filter((x) => x.id !== b.id)).id, d);
        if (chance(0.01)) await adjustment(b.id, d);
      }
    }

    // conteo físico de cierre: ajustes grandes de merma que dejan algunos productos bajo el mínimo
    for (const b of branches) {
      const when = ts(new Date(END - DAY), 20, 0);
      const lines = products.filter((p) => (p.id + b.id) % 9 === 0 && getStock(b.id, p.id) > p.min)
        .map((p) => { const target = p.min * (0.2 + rnd() * 0.7); return { p, qty: -(p.frac ? r3(Math.floor((getStock(b.id, p.id) - target) * 4) / 4) : Math.floor(getStock(b.id, p.id) - target)) }; })
        .filter((l) => l.qty < 0);
      if (!lines.length) continue;
      const [a] = await insertMany(c, 'stock_adjustments', ['branch_id', 'user_id', 'adjusted_at', 'reason', 'status'],
        [[b.id, managerId, when, 'Conteo físico de cierre: mermas y vencimientos', 'POSTED']], 'adjustment_id');
      const det = await insertMany(c, 'stock_adjustment_details', ['adjustment_id', 'product_id', 'quantity_change', 'reason_detail'],
        lines.map((l) => [a.adjustment_id, l.p.id, l.qty, 'Merma por vencimiento']), 'adjustment_detail_id');
      await insertMany(c, 'inventory_movements',
        ['branch_id', 'product_id', 'movement_type_id', 'user_id', 'quantity_change', 'occurred_at', 'adjustment_detail_id'],
        lines.map((l, i) => [b.id, l.p.id, mt.ADJUST_OUT, managerId, l.qty, when, det[i].adjustment_detail_id]));
      lines.forEach((l) => addStock(b.id, l.p.id, l.qty));
      counts.adjustments++; counts.movements += lines.length;
    }

    // devoluciones (~5% de las ventas, línea completa): solo suman stock, no rompen la simulación
    const bySale = new Map<number, SoldDetail[]>();
    soldDetails.filter(() => chance(0.05)).forEach((sd) => {
      if (!bySale.has(sd.saleId)) bySale.set(sd.saleId, []);
      bySale.get(sd.saleId)!.push(sd);
    });
    for (const [saleId, lines] of bySale) {
      const first = lines[0];
      const when = ts(new Date(Math.min(first.day + rint(0, 6) * DAY, END)), rint(9, 19), rint(0, 59));
      const [r] = await insertMany(c, 'returns', ['original_sale_id', 'branch_id', 'user_id', 'returned_at', 'status'],
        [[saleId, first.branch, cashierId, when, 'APPROVED']], 'return_id');
      const rows = lines.map((l) => {
        const reason = pick(reasons);
        const dispo = ['Producto dañado', 'Producto vencido', 'Producto defectuoso'].includes(reason.name)
          ? weighted([disp.DISCARD, disp.SUPPLIER], [70, 30]) : disp.RESTOCK;
        return { l, reason, dispo };
      });
      const det = await insertMany(c, 'return_details',
        ['return_id', 'sale_detail_id', 'return_reason_id', 'return_disposition_id', 'quantity', 'refund_amount'],
        rows.map((x) => [r.return_id, x.l.id, x.reason.return_reason_id, x.dispo, x.l.qty, x.l.lineTotal]), 'return_detail_id');
      const refundTotal = r2(rows.reduce((a, x) => a + x.l.lineTotal, 0));
      await insertMany(c, 'return_payments', ['return_id', 'payment_method_id', 'amount', 'refunded_at'], [[r.return_id, first.paymentMethod, refundTotal, when]]);
      const mv = rows
        .map((x, i) => (x.dispo === disp.RESTOCK ? [x.l.branch, x.l.productId, mt.RETURN_IN, cashierId, x.l.qty, when, det[i].return_detail_id] : null))
        .filter((m): m is unknown[] => m !== null);
      await insertMany(c, 'inventory_movements',
        ['branch_id', 'product_id', 'movement_type_id', 'user_id', 'quantity_change', 'occurred_at', 'return_detail_id'], mv);
      counts.returns++; counts.movements += mv.length;
    }

    const neg = await c.query('SELECT COUNT(*)::int AS n FROM v_branch_inventory WHERE quantity_on_hand < 0');
    if (neg.rows[0].n > 0) throw new Error(`Stock negativo en ${neg.rows[0].n} combinaciones`);

    await c.query('COMMIT');
    console.log('Seed OK:', counts);
  } catch (e) {
    await c.query('ROLLBACK');
    console.error('Seed falló:', e);
    process.exitCode = 1;
  } finally {
    c.release();
    await pool.end();
  }
}
main();
