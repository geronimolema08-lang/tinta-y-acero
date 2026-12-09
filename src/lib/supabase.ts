import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Product, Sale, StockMovement, CashRegister, CashMovement, ShopSettings } from '../types';

let supabaseInstance: SupabaseClient | null = null;
let currentUrl = '';
let currentKey = '';

export function getSupabaseCredentials(): { url: string; key: string } {
  // Check local settings first, then env variables
  const localSettings = localStorage.getItem('tattoo_tpv_settings');
  let url = import.meta.env.VITE_SUPABASE_URL || '';
  let key = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  if (localSettings) {
    try {
      const parsed = JSON.parse(localSettings);
      if (parsed.supabaseUrl) url = parsed.supabaseUrl;
      if (parsed.supabaseAnonKey) key = parsed.supabaseAnonKey;
    } catch {
      // ignore JSON error
    }
  }

  return { url: url.trim(), key: key.trim() };
}

export function initSupabase(): SupabaseClient | null {
  const { url, key } = getSupabaseCredentials();

  if (!url || !key) {
    supabaseInstance = null;
    return null;
  }

  if (supabaseInstance && currentUrl === url && currentKey === key) {
    return supabaseInstance;
  }

  try {
    supabaseInstance = createClient(url, key, {
      auth: { persistSession: false }
    });
    currentUrl = url;
    currentKey = key;
    return supabaseInstance;
  } catch (err) {
    console.warn('Error inicializando cliente Supabase:', err);
    supabaseInstance = null;
    return null;
  }
}

// Test connection to Supabase
export async function testSupabaseConnection(url?: string, key?: string): Promise<{ success: boolean; message: string }> {
  try {
    const creds = url && key ? { url: url.trim(), key: key.trim() } : getSupabaseCredentials();
    if (!creds.url || !creds.key) {
      return { success: false, message: 'URL o Clave anónima no configuradas.' };
    }

    const testClient = createClient(creds.url, creds.key);
    // Intentar una consulta básica a products
    const { error } = await testClient.from('products').select('id').limit(1);

    if (error) {
      // Si el error es 404 (tabla no existe todavía), la conexión es válida pero falta crear tablas
      if (error.code === '42P01' || error.message.includes('relation "products" does not exist')) {
        return {
          success: true,
          message: 'Conexión válida con Supabase. Nota: Es necesario ejecutar el script SQL para crear las tablas.'
        };
      }
      return { success: false, message: `Error de Supabase: ${error.message}` };
    }

    return { success: true, message: '¡Conexión exitosa con Supabase! Tablas detectadas.' };
  } catch (err: any) {
    return { success: false, message: `Fallo de conexión: ${err.message || err}` };
  }
}

// Helpers for syncing data to Supabase
export async function syncProductsToSupabase(products: Product[]): Promise<boolean> {
  const client = initSupabase();
  if (!client) return false;

  const rows = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    category: p.category,
    brand: p.brand,
    description: p.description,
    cost_price: p.costPrice,
    price: p.price,
    vat_rate: p.vatRate,
    stock: p.stock,
    min_stock: p.minStock,
    image_url: p.imageUrl,
    is_favorite: !!p.isFavorite,
    updated_at: new Date().toISOString()
  }));

  const { error } = await client.from('products').upsert(rows, { onConflict: 'id' });
  if (error) {
    console.error('Error sincronizando productos con Supabase:', error);
    return false;
  }
  return true;
}

export async function fetchProductsFromSupabase(): Promise<Product[] | null> {
  const client = initSupabase();
  if (!client) return null;

  const { data, error } = await client.from('products').select('*');
  if (error || !data) return null;

  return data.map((d: any) => ({
    id: d.id,
    name: d.name,
    sku: d.sku,
    barcode: d.barcode || '',
    category: d.category,
    brand: d.brand || '',
    description: d.description || '',
    costPrice: Number(d.cost_price) || 0,
    price: Number(d.price) || 0,
    vatRate: Number(d.vat_rate) || 21,
    stock: Number(d.stock) || 0,
    minStock: Number(d.min_stock) || 5,
    imageUrl: d.image_url || '',
    isFavorite: !!d.is_favorite
  }));
}

export async function syncSaleToSupabase(sale: Sale): Promise<boolean> {
  const client = initSupabase();
  if (!client) return false;

  const { error: saleErr } = await client.from('sales').upsert({
    id: sale.id,
    ticket_number: sale.ticketNumber,
    date: sale.date,
    subtotal: sale.subtotal,
    total_vat: sale.totalVat,
    total_discount: sale.totalDiscount,
    total: sale.total,
    payment_method: sale.paymentMethod,
    payment_breakdown: sale.paymentBreakdown || null,
    amount_received: sale.amountReceived,
    change_given: sale.changeGiven,
    status: sale.status,
    customer_name: sale.customerName || null,
    customer_nif: sale.customerNif || null,
    notes: sale.notes || null,
    register_id: sale.registerId || null
  }, { onConflict: 'id' });

  if (saleErr) {
    console.error('Error sincronizando venta con Supabase:', saleErr);
    return false;
  }

  // Sincronizar líneas de venta
  const items = sale.items.map((it, idx) => ({
    id: `${sale.id}-item-${idx}`,
    sale_id: sale.id,
    product_id: it.productId,
    product_name: it.productName,
    sku: it.sku,
    quantity: it.quantity,
    unit_price: it.unitPrice,
    vat_rate: it.vatRate,
    discount_percent: it.discountPercent,
    subtotal: it.subtotal,
    vat_amount: it.vatAmount,
    total: it.total
  }));

  const { error: itemsErr } = await client.from('sale_items').upsert(items, { onConflict: 'id' });
  if (itemsErr) {
    console.error('Error sincronizando líneas de venta con Supabase:', itemsErr);
  }

  return true;
}

export async function syncStockMovementToSupabase(movement: StockMovement): Promise<boolean> {
  const client = initSupabase();
  if (!client) return false;

  const { error } = await client.from('stock_movements').upsert({
    id: movement.id,
    product_id: movement.productId,
    product_name: movement.productName,
    type: movement.type,
    quantity: movement.quantity,
    previous_stock: movement.previousStock,
    new_stock: movement.newStock,
    date: movement.date,
    reason: movement.reason,
    reference_ticket: movement.referenceTicket || null
  }, { onConflict: 'id' });

  if (error) {
    console.error('Error guardando movimiento en Supabase:', error);
    return false;
  }
  return true;
}

export async function syncCashRegisterToSupabase(register: CashRegister): Promise<boolean> {
  const client = initSupabase();
  if (!client) return false;

  const { error } = await client.from('cash_registers').upsert({
    id: register.id,
    opened_at: register.openedAt,
    closed_at: register.closedAt || null,
    initial_cash: register.initialCash,
    expected_cash: register.expectedCash,
    counted_cash: register.countedCash ?? null,
    difference: register.difference ?? null,
    total_sales_cash: register.totalSalesCash,
    total_sales_card: register.totalSalesCard,
    total_sales_bizum: register.totalSalesBizum,
    total_cash_in: register.totalCashIn,
    total_cash_out: register.totalCashOut,
    status: register.status,
    notes: register.notes || null
  }, { onConflict: 'id' });

  if (error) {
    console.error('Error sincronizando caja con Supabase:', error);
    return false;
  }
  return true;
}

export async function syncCashMovementToSupabase(movement: CashMovement): Promise<boolean> {
  const client = initSupabase();
  if (!client) return false;

  const { error } = await client.from('cash_movements').upsert({
    id: movement.id,
    register_id: movement.registerId,
    type: movement.type,
    amount: movement.amount,
    reason: movement.reason,
    date: movement.date
  }, { onConflict: 'id' });

  if (error) {
    console.error('Error guardando movimiento de caja en Supabase:', error);
    return false;
  }
  return true;
}

export async function syncSettingsToSupabase(settings: ShopSettings): Promise<boolean> {
  const client = initSupabase();
  if (!client) return false;

  const { error } = await client.from('shop_settings').upsert({
    id: 'default',
    store_name: settings.storeName,
    trade_name: settings.tradeName,
    cif_nif: settings.cifNif,
    address: settings.address,
    city: settings.city,
    postal_code: settings.postalCode,
    phone: settings.phone,
    email: settings.email,
    ticket_footer_message: settings.ticketFooterMessage,
    logo_url: settings.logoUrl || null,
    default_vat_rate: settings.defaultVatRate,
    currency: settings.currency,
    updated_at: new Date().toISOString()
  }, { onConflict: 'id' });

  if (error) {
    console.error('Error guardando configuración en Supabase:', error);
    return false;
  }
  return true;
}
