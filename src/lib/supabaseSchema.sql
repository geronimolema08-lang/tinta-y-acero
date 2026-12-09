-- ==========================================================
-- TATTOO SHOP TPV - ESQUEMA DE BASE DE DATOS SUPABASE (POSTGRESQL)
-- ==========================================================

-- 1. EXTENSIÓN PARA UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLA DE PRODUCTOS Y SUMINISTROS DE TATUAJE
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT,
  category TEXT NOT NULL,
  brand TEXT,
  description TEXT,
  cost_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 21.00,
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 5,
  image_url TEXT,
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABLA DE SESIONES DE CAJA / ARQUEO DIARIO
CREATE TABLE IF NOT EXISTS cash_registers (
  id TEXT PRIMARY KEY,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  initial_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  expected_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  counted_cash NUMERIC(10, 2),
  difference NUMERIC(10, 2),
  total_sales_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_sales_card NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_sales_bizum NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_cash_in NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_cash_out NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABLA DE ENTRADAS Y SALIDAS MANUALES DE EFECTIVO
CREATE TABLE IF NOT EXISTS cash_movements (
  id TEXT PRIMARY KEY,
  register_id TEXT REFERENCES cash_registers(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('ENTRY', 'WITHDRAWAL')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. TABLA DE VENTAS / TIQUES EMITIDOS
CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  ticket_number TEXT UNIQUE NOT NULL,
  register_id TEXT REFERENCES cash_registers(id) ON DELETE SET NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  subtotal NUMERIC(10, 2) NOT NULL,
  total_vat NUMERIC(10, 2) NOT NULL,
  total_discount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total NUMERIC(10, 2) NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Efectivo', 'Tarjeta', 'Bizum', 'Combinado')),
  payment_breakdown JSONB,
  amount_received NUMERIC(10, 2) NOT NULL,
  change_given NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'COMPLETADA' CHECK (status IN ('COMPLETADA', 'RECTIFICADA', 'DEVUELTA')),
  customer_name TEXT,
  customer_nif TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABLA DE LÍNEAS DE VENTA (DETALLE DE ARTÍCULOS)
CREATE TABLE IF NOT EXISTS sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  vat_rate NUMERIC(5, 2) NOT NULL,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  subtotal NUMERIC(10, 2) NOT NULL,
  vat_amount NUMERIC(10, 2) NOT NULL,
  total NUMERIC(10, 2) NOT NULL
);

-- 7. TABLA DE AUDITORÍA Y MOVIMIENTOS DE STOCK
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('VENTA', 'ENTRADA', 'SALIDA', 'AJUSTE', 'DEVOLUCION')),
  quantity INTEGER NOT NULL,
  previous_stock INTEGER NOT NULL,
  new_stock INTEGER NOT NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reason TEXT NOT NULL,
  reference_ticket TEXT
);

-- 8. TABLA DE CONFIGURACIÓN FISCAL Y DEL ESTUDIO
CREATE TABLE IF NOT EXISTS shop_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  store_name TEXT NOT NULL,
  trade_name TEXT,
  cif_nif TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  ticket_footer_message TEXT,
  logo_url TEXT,
  default_vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 21.00,
  currency TEXT NOT NULL DEFAULT '€',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. ÍNDICES DE RENDIMIENTO PARA BÚSQUEDA RÁPIDA EN TPV
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_sales_ticket_number ON sales(ticket_number);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_cash_movements_reg ON cash_movements(register_id);

-- 10. POLÍTICAS RLS (Row Level Security) abiertas para TPV
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon all on products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on cash_registers" ON cash_registers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on cash_movements" ON cash_movements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on sales" ON sales FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on sale_items" ON sale_items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on stock_movements" ON stock_movements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on shop_settings" ON shop_settings FOR ALL USING (true) WITH CHECK (true);
