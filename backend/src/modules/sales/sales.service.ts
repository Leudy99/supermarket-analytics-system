import { BadRequestException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { InventoryRepository } from '../inventory/inventory.repository';
import { SalesRepository } from './sales.repository';
import { CreateSaleDto, ListSalesDto } from './sales.dto';
import { TAX_RATE } from '../../common/constants';

const r2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class SalesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly repo: SalesRepository,
    private readonly inventory: InventoryRepository,
  ) {}

  findAll(q: ListSalesDto) { return this.repo.findPage(q); }

  async config() {
    return { taxRate: TAX_RATE, paymentMethods: await this.repo.paymentMethods() };
  }

  async findOne(id: number) {
    const s = await this.repo.findDetail(id);
    if (!s) throw new NotFoundException(`Venta ${id} no existe`);
    return s;
  }

  /** Venta + detalles + pagos + movimientos en una sola transacción, con stock validado bajo bloqueo. */
  async create(dto: CreateSaleDto, userId: number) {
    const ids = dto.items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Producto repetido en la venta');

    const saleId = await this.db.transaction(async (c) => {
      const branch = await this.repo.lockBranchAndNextReceipt(c, dto.branchId);
      if (!branch || !branch.isActive) throw new UnprocessableEntityException('Sucursal inexistente o inactiva');
      if (!(await c.query('SELECT 1 FROM users WHERE user_id = $1 AND is_active', [userId])).rowCount)
        throw new UnprocessableEntityException('Usuario inexistente o inactivo');
      if (dto.customerId && !(await c.query('SELECT 1 FROM customers WHERE customer_id = $1 AND is_active', [dto.customerId])).rowCount)
        throw new UnprocessableEntityException('Cliente inexistente o inactivo');

      const products = await this.inventory.lockProducts(c, ids);
      const stock = await this.inventory.stockOnHand(c, dto.branchId, ids);

      const lines = dto.items.map((it, idx) => {
        const p = products.get(it.productId);
        if (!p || !p.active) throw new UnprocessableEntityException(`Producto ${it.productId} inexistente o inactivo`);
        if (!p.fraction && !Number.isInteger(it.quantity)) throw new UnprocessableEntityException(`${p.name} no admite cantidades fraccionarias`);
        if ((stock.get(it.productId) ?? 0) < it.quantity)
          throw new UnprocessableEntityException(`Stock insuficiente de ${p.name}: disponible ${stock.get(it.productId) ?? 0}`);
        const gross = r2(it.quantity * p.price);
        const discount = it.discountAmount ?? 0;
        if (discount > gross) throw new UnprocessableEntityException(`Descuento mayor al importe en ${p.name}`);
        const net = r2(gross - discount), tax = r2(net * TAX_RATE);
        return { line: idx + 1, productId: it.productId, qty: it.quantity, price: p.price, gross, discount, tax, total: r2(net + tax) };
      });

      const subtotal = r2(lines.reduce((a, l) => a + l.gross, 0));
      const discountTotal = r2(lines.reduce((a, l) => a + l.discount, 0));
      const taxTotal = r2(lines.reduce((a, l) => a + l.tax, 0));
      const total = r2(subtotal - discountTotal + taxTotal);
      const paid = r2(dto.payments.reduce((a, p) => a + p.amount, 0));
      if (paid !== total) throw new UnprocessableEntityException(`Los pagos (${paid}) deben igualar el total (${total})`);

      const methods = await c.query('SELECT payment_method_id FROM payment_methods WHERE payment_method_id = ANY($1::bigint[]) AND is_active', [dto.payments.map((p) => p.paymentMethodId)]);
      if (methods.rowCount !== new Set(dto.payments.map((p) => p.paymentMethodId)).size) throw new UnprocessableEntityException('Método de pago inválido');

      const receipt = `${branch.code}-${String(branch.next).padStart(6, '0')}`;
      const sale = await c.query(
        `INSERT INTO sales (branch_id, customer_id, user_id, receipt_number, status, subtotal, discount_total, tax_total, total)
         VALUES ($1, $2, $3, $4, 'COMPLETED', $5, $6, $7, $8) RETURNING sale_id`,
        [dto.branchId, dto.customerId ?? null, userId, receipt, subtotal, discountTotal, taxTotal, total]);
      const id = Number(sale.rows[0].sale_id);

      for (const l of lines) {
        const d = await c.query(
          `INSERT INTO sale_details (sale_id, line_number, product_id, quantity, unit_price_snapshot, discount_amount, tax_amount, line_total)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING sale_detail_id`,
          [id, l.line, l.productId, l.qty, l.price, l.discount, l.tax, l.total]);
        await this.inventory.insertMovements(c, [{
          branchId: dto.branchId, productId: l.productId, typeCode: 'SALE', userId: userId,
          quantityChange: -l.qty, saleDetailId: Number(d.rows[0].sale_detail_id),
        }]);
      }
      for (const p of dto.payments)
        await c.query('INSERT INTO sale_payments (sale_id, payment_method_id, amount) VALUES ($1, $2, $3)', [id, p.paymentMethodId, p.amount]);
      return id;
    });
    return this.findOne(saleId);
  }
}
