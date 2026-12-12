-- 001: esquema relacional núcleo

CREATE TABLE branches (
    branch_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    address VARCHAR(250),
    phone VARCHAR(30),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE categories (
    category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_category_id BIGINT REFERENCES categories(category_id),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (parent_category_id IS NULL OR parent_category_id <> category_id)
);

CREATE TABLE brands (
    brand_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE units_of_measure (
    unit_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(60) NOT NULL,
    allows_fraction BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE suppliers (
    supplier_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tax_identifier VARCHAR(30) UNIQUE,
    name VARCHAR(160) NOT NULL,
    contact_name VARCHAR(120),
    phone VARCHAR(30),
    email VARCHAR(160),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE products (
    product_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku VARCHAR(40) NOT NULL UNIQUE,
    barcode VARCHAR(60) UNIQUE,
    name VARCHAR(160) NOT NULL,
    category_id BIGINT NOT NULL REFERENCES categories(category_id),
    brand_id BIGINT REFERENCES brands(brand_id),
    unit_id BIGINT NOT NULL REFERENCES units_of_measure(unit_id),
    current_price NUMERIC(12,2) NOT NULL CHECK (current_price >= 0),
    minimum_stock NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE product_suppliers (
    product_id BIGINT NOT NULL REFERENCES products(product_id),
    supplier_id BIGINT NOT NULL REFERENCES suppliers(supplier_id),
    supplier_product_code VARCHAR(60),
    reference_cost NUMERIC(12,4) CHECK (reference_cost IS NULL OR reference_cost >= 0),
    is_preferred BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (product_id, supplier_id)
);

CREATE TABLE customers (
    customer_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_code VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(30),
    email VARCHAR(160),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE roles (
    role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    role_id BIGINT NOT NULL REFERENCES roles(role_id),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE payment_methods (
    payment_method_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE sales (
    sale_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    customer_id BIGINT REFERENCES customers(customer_id),
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    receipt_number VARCHAR(40) NOT NULL,
    sold_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'COMPLETED', 'CANCELLED')),
    subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
    discount_total NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
    tax_total NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
    total NUMERIC(14,2) NOT NULL CHECK (total >= 0),
    UNIQUE (branch_id, receipt_number)
);

CREATE TABLE sale_details (
    sale_detail_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sale_id BIGINT NOT NULL REFERENCES sales(sale_id),
    line_number INTEGER NOT NULL CHECK (line_number > 0),
    product_id BIGINT NOT NULL REFERENCES products(product_id),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    unit_price_snapshot NUMERIC(12,2) NOT NULL CHECK (unit_price_snapshot >= 0),
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    line_total NUMERIC(14,2) NOT NULL CHECK (line_total >= 0),
    UNIQUE (sale_id, line_number)
);

CREATE TABLE sale_payments (
    sale_payment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sale_id BIGINT NOT NULL REFERENCES sales(sale_id),
    payment_method_id BIGINT NOT NULL REFERENCES payment_methods(payment_method_id),
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE purchases (
    purchase_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    supplier_id BIGINT NOT NULL REFERENCES suppliers(supplier_id),
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    supplier_invoice_number VARCHAR(60),
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'RECEIVED', 'CANCELLED')),
    subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
    tax_total NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
    total NUMERIC(14,2) NOT NULL CHECK (total >= 0)
);

CREATE TABLE purchase_details (
    purchase_detail_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    purchase_id BIGINT NOT NULL REFERENCES purchases(purchase_id),
    line_number INTEGER NOT NULL CHECK (line_number > 0),
    product_id BIGINT NOT NULL REFERENCES products(product_id),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    unit_cost_snapshot NUMERIC(12,4) NOT NULL CHECK (unit_cost_snapshot >= 0),
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    line_total NUMERIC(14,2) NOT NULL CHECK (line_total >= 0),
    UNIQUE (purchase_id, line_number)
);

CREATE TABLE stock_adjustments (
    adjustment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    adjusted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'POSTED', 'CANCELLED'))
);

CREATE TABLE stock_adjustment_details (
    adjustment_detail_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    adjustment_id BIGINT NOT NULL REFERENCES stock_adjustments(adjustment_id),
    product_id BIGINT NOT NULL REFERENCES products(product_id),
    quantity_change NUMERIC(12,3) NOT NULL CHECK (quantity_change <> 0),
    reason_detail TEXT
);

CREATE TABLE stock_transfers (
    transfer_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    destination_branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    transferred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED')),
    notes TEXT,
    CHECK (source_branch_id <> destination_branch_id)
);

CREATE TABLE stock_transfer_details (
    transfer_detail_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transfer_id BIGINT NOT NULL REFERENCES stock_transfers(transfer_id),
    product_id BIGINT NOT NULL REFERENCES products(product_id),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0)
);

CREATE TABLE return_reasons (
    return_reason_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE return_dispositions (
    return_disposition_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    restock_allowed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE returns (
    return_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    original_sale_id BIGINT NOT NULL REFERENCES sales(sale_id),
    branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    returned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'APPROVED', 'REJECTED', 'CANCELLED')),
    notes TEXT
);

CREATE TABLE return_details (
    return_detail_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    return_id BIGINT NOT NULL REFERENCES returns(return_id),
    sale_detail_id BIGINT NOT NULL REFERENCES sale_details(sale_detail_id),
    return_reason_id BIGINT NOT NULL REFERENCES return_reasons(return_reason_id),
    return_disposition_id BIGINT NOT NULL REFERENCES return_dispositions(return_disposition_id),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    refund_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (refund_amount >= 0)
);

CREATE TABLE return_payments (
    return_payment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    return_id BIGINT NOT NULL REFERENCES returns(return_id),
    payment_method_id BIGINT NOT NULL REFERENCES payment_methods(payment_method_id),
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    refunded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE movement_types (
    movement_type_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('IN', 'OUT'))
);

CREATE TABLE inventory_movements (
    movement_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(branch_id),
    product_id BIGINT NOT NULL REFERENCES products(product_id),
    movement_type_id BIGINT NOT NULL REFERENCES movement_types(movement_type_id),
    user_id BIGINT NOT NULL REFERENCES users(user_id),
    quantity_change NUMERIC(12,3) NOT NULL CHECK (quantity_change <> 0),
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    purchase_detail_id BIGINT UNIQUE REFERENCES purchase_details(purchase_detail_id),
    sale_detail_id BIGINT UNIQUE REFERENCES sale_details(sale_detail_id),
    adjustment_detail_id BIGINT UNIQUE REFERENCES stock_adjustment_details(adjustment_detail_id),
    transfer_detail_id BIGINT REFERENCES stock_transfer_details(transfer_detail_id),
    transfer_direction VARCHAR(10) CHECK (transfer_direction IN ('IN', 'OUT')),
    return_detail_id BIGINT UNIQUE REFERENCES return_details(return_detail_id),

    CHECK (
        num_nonnulls(
            purchase_detail_id,
            sale_detail_id,
            adjustment_detail_id,
            transfer_detail_id,
            return_detail_id
        ) = 1
    ),
    CHECK (
        (transfer_detail_id IS NULL AND transfer_direction IS NULL)
        OR
        (transfer_detail_id IS NOT NULL AND transfer_direction IS NOT NULL)
    ),
    CHECK (
        (quantity_change > 0 AND transfer_direction IS DISTINCT FROM 'OUT')
        OR
        (quantity_change < 0 AND transfer_direction IS DISTINCT FROM 'IN')
    )
);

CREATE UNIQUE INDEX uq_transfer_movement_direction
    ON inventory_movements (transfer_detail_id, transfer_direction)
    WHERE transfer_detail_id IS NOT NULL;

-- Índices en filtros frecuentes y claves foráneas
CREATE INDEX ix_sales_branch_sold_at ON sales (branch_id, sold_at);
CREATE INDEX ix_sales_sold_at ON sales (sold_at);
CREATE INDEX ix_sales_customer ON sales (customer_id);
CREATE INDEX ix_sales_user ON sales (user_id);
CREATE INDEX ix_sale_details_product ON sale_details (product_id);
CREATE INDEX ix_sale_payments_sale ON sale_payments (sale_id);
CREATE INDEX ix_sale_payments_method ON sale_payments (payment_method_id);
CREATE INDEX ix_purchases_branch_purchased_at ON purchases (branch_id, purchased_at);
CREATE INDEX ix_purchases_supplier ON purchases (supplier_id);
CREATE INDEX ix_purchase_details_product ON purchase_details (product_id);
CREATE INDEX ix_products_category ON products (category_id);
CREATE INDEX ix_products_brand ON products (brand_id);
CREATE INDEX ix_product_suppliers_supplier ON product_suppliers (supplier_id);
CREATE INDEX ix_adjustments_branch_date ON stock_adjustments (branch_id, adjusted_at);
CREATE INDEX ix_adjustment_details_adjustment ON stock_adjustment_details (adjustment_id);
CREATE INDEX ix_transfers_source ON stock_transfers (source_branch_id, transferred_at);
CREATE INDEX ix_transfers_destination ON stock_transfers (destination_branch_id, transferred_at);
CREATE INDEX ix_transfer_details_transfer ON stock_transfer_details (transfer_id);
CREATE INDEX ix_returns_sale ON returns (original_sale_id);
CREATE INDEX ix_returns_branch_date ON returns (branch_id, returned_at);
CREATE INDEX ix_return_details_return ON return_details (return_id);
CREATE INDEX ix_return_details_sale_detail ON return_details (sale_detail_id);
CREATE INDEX ix_return_payments_return ON return_payments (return_id);
CREATE INDEX ix_inventory_branch_product_date ON inventory_movements (branch_id, product_id, occurred_at);
CREATE INDEX ix_inventory_product ON inventory_movements (product_id);
CREATE INDEX ix_inventory_type_date ON inventory_movements (movement_type_id, occurred_at);

CREATE VIEW v_branch_inventory AS
SELECT
    b.branch_id,
    p.product_id,
    COALESCE(SUM(im.quantity_change), 0)::NUMERIC(14,3) AS quantity_on_hand
FROM branches b
CROSS JOIN products p
LEFT JOIN inventory_movements im
    ON im.branch_id = b.branch_id
   AND im.product_id = p.product_id
GROUP BY b.branch_id, p.product_id;
