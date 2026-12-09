export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  category: ProductCategory;
  brand: string;
  description: string;
  costPrice: number;    // Precio de compra sin IVA
  price: number;        // Precio de venta PVP con IVA
  vatRate: number;      // % IVA (ej: 21, 10, 4)
  stock: number;
  minStock: number;
  imageUrl: string;
  isFavorite?: boolean;
}

export type ProductCategory =
  | 'Máquinas de tatuar'
  | 'Agujas y cartuchos'
  | 'Tintas'
  | 'Termocopiadoras'
  | 'Papeles de transferencia'
  | 'Fuentes de alimentación'
  | 'Accesorios'
  | 'Higiene y protección'
  | 'Mobiliario'
  | 'Material de piercing'
  | 'Micropigmentación';

export interface CartItem {
  product: Product;
  quantity: number;
  discountPercent: number; // Porcentaje de descuento (0 a 100)
  customPrice?: number;
}

export type PaymentMethod = 'Efectivo' | 'Tarjeta' | 'Bizum' | 'Combinado';

export interface PaymentBreakdown {
  cash?: number;
  card?: number;
  bizum?: number;
}

export interface SaleItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  discountPercent: number;
  subtotal: number; // base imponible con descuento
  vatAmount: number;
  total: number;
}

export interface Sale {
  id: string;
  ticketNumber: string; // ej: TPV-2026-00001
  date: string; // ISO string
  items: SaleItem[];
  subtotal: number;       // Base Imponible total
  totalVat: number;        // Total IVA
  totalDiscount: number;   // Total Descuentos aplicados
  total: number;           // Total a pagar
  paymentMethod: PaymentMethod;
  paymentBreakdown?: PaymentBreakdown;
  amountReceived: number;
  changeGiven: number;
  status: 'COMPLETADA' | 'RECTIFICADA' | 'DEVUELTA';
  notes?: string;
  customerName?: string;
  customerNif?: string;
  registerId?: string;    // ID de la sesión de caja asociada
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'VENTA' | 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'DEVOLUCION';
  quantity: number;
  previousStock: number;
  newStock: number;
  date: string;
  reason: string;
  referenceTicket?: string;
}

export interface CashMovement {
  id: string;
  registerId: string;
  type: 'ENTRY' | 'WITHDRAWAL';
  amount: number;
  reason: string;
  date: string;
}

export interface CashRegister {
  id: string;
  openedAt: string;
  closedAt?: string;
  initialCash: number;
  expectedCash: number;
  countedCash?: number;
  difference?: number;
  totalSalesCash: number;
  totalSalesCard: number;
  totalSalesBizum: number;
  totalCashIn: number;
  totalCashOut: number;
  status: 'OPEN' | 'CLOSED';
  notes?: string;
}

export interface ShopSettings {
  storeName: string;
  tradeName: string;
  cifNif: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  email: string;
  ticketFooterMessage: string;
  logoUrl?: string;
  defaultVatRate: number;
  currency: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export interface SupabaseSyncStatus {
  connected: boolean;
  lastSync?: string;
  syncing: boolean;
  error?: string;
}
