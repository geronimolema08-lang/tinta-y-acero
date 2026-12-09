import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { 
  Product, 
  CartItem, 
  Sale, 
  StockMovement, 
  ShopSettings, 
  PaymentMethod, 
  PaymentBreakdown,
  CashRegister,
  CashMovement,
  SupabaseSyncStatus
} from '../types';
import { INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../data/initialData';
import { 
  initSupabase, 
  syncProductsToSupabase, 
  syncSaleToSupabase, 
  syncStockMovementToSupabase,
  syncCashRegisterToSupabase,
  syncCashMovementToSupabase,
  syncSettingsToSupabase,
  fetchProductsFromSupabase,
  testSupabaseConnection
} from '../lib/supabase';

interface AppContextType {
  products: Product[];
  cart: CartItem[];
  sales: Sale[];
  stockMovements: StockMovement[];
  settings: ShopSettings;
  heldCarts: { id: string; name: string; date: string; items: CartItem[] }[];
  currentRegister: CashRegister | null;
  cashRegisters: CashRegister[];
  cashMovements: CashMovement[];
  syncStatus: SupabaseSyncStatus;
  
  // Cart Actions
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateDiscount: (productId: string, discountPercent: number) => void;
  updateCustomPrice: (productId: string, customPrice: number) => void;
  clearCart: () => void;
  holdCurrentCart: (name?: string) => void;
  restoreHeldCart: (heldId: string) => void;
  deleteHeldCart: (heldId: string) => void;
  
  // Sale & Checkout
  completeSale: (data: {
    paymentMethod: PaymentMethod;
    amountReceived: number;
    paymentBreakdown?: PaymentBreakdown;
    customerName?: string;
    customerNif?: string;
    notes?: string;
  }) => Promise<Sale>;
  refundSale: (saleId: string, reason: string) => Promise<void>;
  
  // Product Management
  addProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  toggleFavorite: (productId: string) => Promise<void>;
  importProductsCSV: (csvData: Partial<Product>[]) => Promise<void>;
  
  // Stock Actions
  adjustStock: (productId: string, quantityDelta: number, reason: string, type: 'ENTRADA' | 'SALIDA' | 'AJUSTE') => Promise<void>;
  
  // Cash Register Actions
  openCashRegister: (initialCash: number, notes?: string) => Promise<CashRegister>;
  closeCashRegister: (countedCash: number, notes?: string) => Promise<CashRegister>;
  addCashMovement: (type: 'ENTRY' | 'WITHDRAWAL', amount: number, reason: string) => Promise<void>;

  // Settings & Sync
  updateSettings: (newSettings: Partial<ShopSettings>) => Promise<void>;
  checkSupabaseConnection: () => Promise<{ success: boolean; message: string }>;
  syncAllWithSupabase: () => Promise<{ success: boolean; message: string }>;
  fetchFromSupabase: () => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Products - Sincronizar con catálogo temático actualizado
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_products');
    if (!saved) return INITIAL_PRODUCTS;
    try {
      const parsed: Product[] = JSON.parse(saved);
      // Actualizar imágenes a la temática de tatuaje para productos del catálogo inicial
      const initialMap = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
      return parsed.map((item) => {
        const initial = initialMap.get(item.id);
        if (initial) {
          return {
            ...item,
            imageUrl: initial.imageUrl,
            name: item.name || initial.name,
            description: item.description || initial.description,
            brand: item.brand === 'Artesano Master Pro' ? initial.brand : item.brand
          };
        }
        return item;
      });
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // 2. Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_cart');
    if (!saved) return [];
    try {
      const parsed: CartItem[] = JSON.parse(saved);
      const initialMap = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
      return parsed.map((c) => {
        const initial = initialMap.get(c.product.id);
        if (initial) {
          return { ...c, product: { ...c.product, imageUrl: initial.imageUrl, name: initial.name } };
        }
        return c;
      });
    } catch {
      return [];
    }
  });

  // 3. Held Carts (ventas pendientes aparcadas)
  const [heldCarts, setHeldCarts] = useState<{ id: string; name: string; date: string; items: CartItem[] }[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_held_carts');
    return saved ? JSON.parse(saved) : [];
  });

  // 4. Sales History
  const [sales, setSales] = useState<Sale[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_sales');
    return saved ? JSON.parse(saved) : [];
  });

  // 5. Stock Movements
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_stock_movements');
    return saved ? JSON.parse(saved) : [];
  });

  // 6. Cash Register Sessions
  const [cashRegisters, setCashRegisters] = useState<CashRegister[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_cash_registers');
    if (saved) return JSON.parse(saved);
    // Caja inicial por defecto abierta
    const defaultOpen: CashRegister = {
      id: `reg-${Date.now()}`,
      openedAt: new Date().toISOString(),
      initialCash: 150.00,
      expectedCash: 150.00,
      totalSalesCash: 0,
      totalSalesCard: 0,
      totalSalesBizum: 0,
      totalCashIn: 0,
      totalCashOut: 0,
      status: 'OPEN',
      notes: 'Apertura de turno inicial'
    };
    return [defaultOpen];
  });

  // 7. Cash Movements
  const [cashMovements, setCashMovements] = useState<CashMovement[]>(() => {
    const saved = localStorage.getItem('tattoo_tpv_cash_movements');
    return saved ? JSON.parse(saved) : [];
  });

  // 8. Shop Settings
  const [settings, setSettings] = useState<ShopSettings>(() => {
    const saved = localStorage.getItem('tattoo_tpv_settings');
    if (!saved) return INITIAL_SETTINGS;
    try {
      const parsed: ShopSettings = JSON.parse(saved);
      if (parsed.storeName?.includes('ARTESANO') || parsed.tradeName?.includes('ARTESANO')) {
        return {
          ...parsed,
          storeName: INITIAL_SETTINGS.storeName,
          tradeName: INITIAL_SETTINGS.tradeName,
          email: parsed.email === 'ventas@artesanotattoosupplies.com' ? INITIAL_SETTINGS.email : parsed.email,
          ticketFooterMessage: INITIAL_SETTINGS.ticketFooterMessage
        };
      }
      return parsed;
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  // 9. Sync Status
  const [syncStatus, setSyncStatus] = useState<SupabaseSyncStatus>({
    connected: false,
    syncing: false
  });

  const currentRegister = cashRegisters.find((r) => r.status === 'OPEN') || null;

  // Persist to LocalStorage
  useEffect(() => {
    localStorage.setItem('tattoo_tpv_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_held_carts', JSON.stringify(heldCarts));
  }, [heldCarts]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_stock_movements', JSON.stringify(stockMovements));
  }, [stockMovements]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_cash_registers', JSON.stringify(cashRegisters));
  }, [cashRegisters]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_cash_movements', JSON.stringify(cashMovements));
  }, [cashMovements]);

  useEffect(() => {
    localStorage.setItem('tattoo_tpv_settings', JSON.stringify(settings));
  }, [settings]);

  // Initial Supabase check
  useEffect(() => {
    const client = initSupabase();
    if (client) {
      testSupabaseConnection().then((res) => {
        setSyncStatus((prev) => ({
          ...prev,
          connected: res.success,
          error: res.success ? undefined : res.message,
          lastSync: res.success ? new Date().toLocaleTimeString() : prev.lastSync
        }));
      });
    }
  }, []);

  // Cart Operations
  const addToCart = useCallback((product: Product) => {
    if (product.stock <= 0) return;
    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prevCart;
        return prevCart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prevCart, { product, quantity: 1, discountPercent: 0 }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.product.id === productId) {
          const maxQ = Math.min(quantity, item.product.stock);
          return { ...item, quantity: maxQ };
        }
        return item;
      })
    );
  }, [removeFromCart]);

  const updateDiscount = useCallback((productId: string, discountPercent: number) => {
    const clampedDiscount = Math.max(0, Math.min(100, discountPercent));
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product.id === productId
          ? { ...item, discountPercent: clampedDiscount }
          : item
      )
    );
  }, []);

  const updateCustomPrice = useCallback((productId: string, customPrice: number) => {
    if (customPrice < 0) return;
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product.id === productId
          ? { ...item, customPrice }
          : item
      )
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const holdCurrentCart = useCallback((name?: string) => {
    if (cart.length === 0) return;
    const newHeld = {
      id: `hold-${Date.now()}`,
      name: name || `Venta en espera ${heldCarts.length + 1}`,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: [...cart]
    };
    setHeldCarts((prev) => [newHeld, ...prev]);
    setCart([]);
  }, [cart, heldCarts.length]);

  const restoreHeldCart = useCallback((heldId: string) => {
    const target = heldCarts.find((h) => h.id === heldId);
    if (!target) return;
    setCart(target.items);
    setHeldCarts((prev) => prev.filter((h) => h.id !== heldId));
  }, [heldCarts]);

  const deleteHeldCart = useCallback((heldId: string) => {
    setHeldCarts((prev) => prev.filter((h) => h.id !== heldId));
  }, []);

  // Complete Sale
  const completeSale = async (data: {
    paymentMethod: PaymentMethod;
    amountReceived: number;
    paymentBreakdown?: PaymentBreakdown;
    customerName?: string;
    customerNif?: string;
    notes?: string;
  }): Promise<Sale> => {
    const currentYear = new Date().getFullYear();
    const countThisYear = sales.filter((s) => s.date.startsWith(currentYear.toString())).length + 1;
    const ticketNumber = `TPV-${currentYear}-${String(countThisYear).padStart(5, '0')}`;

    let totalSubtotal = 0;
    let totalVat = 0;
    let totalDiscount = 0;
    let totalFinal = 0;

    const saleItems = cart.map((item) => {
      const unitPrice = item.customPrice !== undefined ? item.customPrice : item.product.price;
      const lineOriginalTotal = unitPrice * item.quantity;
      const discountRatio = (100 - item.discountPercent) / 100;
      const lineFinalTotal = lineOriginalTotal * discountRatio;
      const lineDiscountAmount = lineOriginalTotal - lineFinalTotal;

      const vatRate = item.product.vatRate || 21;
      const basePrice = lineFinalTotal / (1 + vatRate / 100);
      const vatAmount = lineFinalTotal - basePrice;

      totalSubtotal += basePrice;
      totalVat += vatAmount;
      totalDiscount += lineDiscountAmount;
      totalFinal += lineFinalTotal;

      return {
        productId: item.product.id,
        productName: item.product.name,
        sku: item.product.sku,
        quantity: item.quantity,
        unitPrice: unitPrice,
        vatRate: vatRate,
        discountPercent: item.discountPercent,
        subtotal: basePrice,
        vatAmount: vatAmount,
        total: lineFinalTotal
      };
    });

    const changeGiven = Math.max(0, data.amountReceived - totalFinal);

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      ticketNumber,
      date: new Date().toISOString(),
      items: saleItems,
      subtotal: totalSubtotal,
      totalVat: totalVat,
      totalDiscount: totalDiscount,
      total: totalFinal,
      paymentMethod: data.paymentMethod,
      paymentBreakdown: data.paymentBreakdown,
      amountReceived: data.amountReceived,
      changeGiven: changeGiven,
      status: 'COMPLETADA',
      customerName: data.customerName,
      customerNif: data.customerNif,
      notes: data.notes,
      registerId: currentRegister?.id
    };

    // 1. Actualizar Stock y registrar movimientos de stock
    const newMovements: StockMovement[] = [];
    const updatedProducts = products.map((prod) => {
      const soldItem = cart.find((c) => c.product.id === prod.id);
      if (soldItem) {
        const newStock = Math.max(0, prod.stock - soldItem.quantity);
        const mov: StockMovement = {
          id: `mov-${Date.now()}-${prod.id}`,
          productId: prod.id,
          productName: prod.name,
          type: 'VENTA',
          quantity: -soldItem.quantity,
          previousStock: prod.stock,
          newStock: newStock,
          date: new Date().toISOString(),
          reason: `Venta Tique #${ticketNumber}`,
          referenceTicket: ticketNumber
        };
        newMovements.push(mov);
        // Sync async con Supabase
        syncStockMovementToSupabase(mov);
        return { ...prod, stock: newStock };
      }
      return prod;
    });

    // 2. Sincronizar Caja (actualizar caja abierta con el cobro)
    let cashPaid = 0;
    let cardPaid = 0;
    let bizumPaid = 0;

    if (data.paymentMethod === 'Efectivo') {
      cashPaid = totalFinal;
    } else if (data.paymentMethod === 'Tarjeta') {
      cardPaid = totalFinal;
    } else if (data.paymentMethod === 'Bizum') {
      bizumPaid = totalFinal;
    } else if (data.paymentMethod === 'Combinado' && data.paymentBreakdown) {
      cashPaid = data.paymentBreakdown.cash || 0;
      cardPaid = data.paymentBreakdown.card || 0;
      bizumPaid = data.paymentBreakdown.bizum || 0;
    }

    if (currentRegister) {
      const updatedRegister: CashRegister = {
        ...currentRegister,
        totalSalesCash: currentRegister.totalSalesCash + cashPaid,
        totalSalesCard: currentRegister.totalSalesCard + cardPaid,
        totalSalesBizum: currentRegister.totalSalesBizum + bizumPaid,
        expectedCash: currentRegister.expectedCash + cashPaid
      };

      setCashRegisters((prev) =>
        prev.map((r) => (r.id === currentRegister.id ? updatedRegister : r))
      );
      syncCashRegisterToSupabase(updatedRegister);
    }

    // Guardar estado local
    setProducts(updatedProducts);
    setStockMovements((prev) => [...newMovements, ...prev]);
    setSales((prev) => [newSale, ...prev]);
    setCart([]);

    // Sincronizar venta y productos en Supabase
    syncSaleToSupabase(newSale);
    syncProductsToSupabase(updatedProducts);

    return newSale;
  };

  // Refund Sale
  const refundSale = async (saleId: string, reason: string) => {
    const sale = sales.find((s) => s.id === saleId);
    if (!sale || sale.status === 'DEVUELTA') return;

    // 1. Restaurar stock
    const newMovements: StockMovement[] = [];
    const updatedProducts = products.map((prod) => {
      const soldItem = sale.items.find((i) => i.productId === prod.id);
      if (soldItem) {
        const newStock = prod.stock + soldItem.quantity;
        const mov: StockMovement = {
          id: `mov-${Date.now()}-${prod.id}`,
          productId: prod.id,
          productName: prod.name,
          type: 'DEVOLUCION',
          quantity: soldItem.quantity,
          previousStock: prod.stock,
          newStock: newStock,
          date: new Date().toISOString(),
          reason: `Devolución Tique #${sale.ticketNumber}: ${reason}`,
          referenceTicket: sale.ticketNumber
        };
        newMovements.push(mov);
        syncStockMovementToSupabase(mov);
        return { ...prod, stock: newStock };
      }
      return prod;
    });

    // 2. Ajustar caja si el cobro fue en efectivo
    if (currentRegister) {
      let refundCash = 0;
      if (sale.paymentMethod === 'Efectivo') {
        refundCash = sale.total;
      } else if (sale.paymentMethod === 'Combinado' && sale.paymentBreakdown?.cash) {
        refundCash = sale.paymentBreakdown.cash;
      }

      if (refundCash > 0) {
        const updatedRegister: CashRegister = {
          ...currentRegister,
          totalSalesCash: Math.max(0, currentRegister.totalSalesCash - refundCash),
          expectedCash: Math.max(0, currentRegister.expectedCash - refundCash)
        };
        setCashRegisters((prev) =>
          prev.map((r) => (r.id === currentRegister.id ? updatedRegister : r))
        );
        syncCashRegisterToSupabase(updatedRegister);
      }
    }

    const updatedSale: Sale = {
      ...sale,
      status: 'DEVUELTA',
      notes: reason ? `${sale.notes ? sale.notes + ' | ' : ''}Devuelto: ${reason}` : sale.notes
    };

    setProducts(updatedProducts);
    setStockMovements((prev) => [...newMovements, ...prev]);
    setSales((prev) => prev.map((s) => (s.id === saleId ? updatedSale : s)));

    syncSaleToSupabase(updatedSale);
    syncProductsToSupabase(updatedProducts);
  };

  // Product CRUD
  const addProduct = async (productData: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...productData,
      id: `prod-${Date.now()}`
    };
    const nextProducts = [newProduct, ...products];
    setProducts(nextProducts);

    if (newProduct.stock > 0) {
      const mov: StockMovement = {
        id: `mov-${Date.now()}`,
        productId: newProduct.id,
        productName: newProduct.name,
        type: 'ENTRADA',
        quantity: newProduct.stock,
        previousStock: 0,
        newStock: newProduct.stock,
        date: new Date().toISOString(),
        reason: 'Inventario inicial de alta de producto'
      };
      setStockMovements((prev) => [mov, ...prev]);
      syncStockMovementToSupabase(mov);
    }

    syncProductsToSupabase(nextProducts);
  };

  const updateProduct = async (updated: Product) => {
    const nextProducts = products.map((p) => (p.id === updated.id ? updated : p));
    setProducts(nextProducts);
    syncProductsToSupabase(nextProducts);
  };

  const deleteProduct = async (productId: string) => {
    const nextProducts = products.filter((p) => p.id !== productId);
    setProducts(nextProducts);
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    syncProductsToSupabase(nextProducts);
  };

  const toggleFavorite = async (productId: string) => {
    const nextProducts = products.map((p) =>
      p.id === productId ? { ...p, isFavorite: !p.isFavorite } : p
    );
    setProducts(nextProducts);
    syncProductsToSupabase(nextProducts);
  };

  const adjustStock = async (
    productId: string,
    quantityDelta: number,
    reason: string,
    type: 'ENTRADA' | 'SALIDA' | 'AJUSTE'
  ) => {
    let affectedProduct: Product | undefined;
    const nextProducts = products.map((p) => {
      if (p.id === productId) {
        const newStock = Math.max(0, p.stock + quantityDelta);
        affectedProduct = { ...p, stock: newStock };
        return affectedProduct;
      }
      return p;
    });

    if (affectedProduct) {
      const mov: StockMovement = {
        id: `mov-${Date.now()}`,
        productId: affectedProduct.id,
        productName: affectedProduct.name,
        type: type,
        quantity: quantityDelta,
        previousStock: affectedProduct.stock - quantityDelta,
        newStock: affectedProduct.stock,
        date: new Date().toISOString(),
        reason: reason || 'Ajuste manual de almacén'
      };
      setStockMovements((prev) => [mov, ...prev]);
      syncStockMovementToSupabase(mov);
    }

    setProducts(nextProducts);
    syncProductsToSupabase(nextProducts);
  };

  const importProductsCSV = async (importedList: Partial<Product>[]) => {
    const newProducts: Product[] = importedList.map((item, index) => ({
      id: `prod-csv-${Date.now()}-${index}`,
      name: item.name || 'Producto importado',
      sku: item.sku || `SKU-${Date.now()}-${index}`,
      barcode: item.barcode || `843${Math.floor(100000000 + Math.random() * 900000000)}`,
      category: item.category || 'Accesorios',
      brand: item.brand || 'Genérico',
      description: item.description || '',
      costPrice: Number(item.costPrice) || 0,
      price: Number(item.price) || 0,
      vatRate: Number(item.vatRate) || 21,
      stock: Number(item.stock) || 0,
      minStock: Number(item.minStock) || 5,
      imageUrl: item.imageUrl || 'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80',
      isFavorite: false
    }));

    const nextProducts = [...newProducts, ...products];
    setProducts(nextProducts);
    syncProductsToSupabase(nextProducts);
  };

  // Cash Register Management
  const openCashRegister = async (initialCash: number, notes?: string): Promise<CashRegister> => {
    const newRegister: CashRegister = {
      id: `reg-${Date.now()}`,
      openedAt: new Date().toISOString(),
      initialCash: initialCash,
      expectedCash: initialCash,
      totalSalesCash: 0,
      totalSalesCard: 0,
      totalSalesBizum: 0,
      totalCashIn: 0,
      totalCashOut: 0,
      status: 'OPEN',
      notes: notes || 'Apertura de turno'
    };

    setCashRegisters((prev) => [newRegister, ...prev.map((r) => ({ ...r, status: 'CLOSED' as const }))]);
    syncCashRegisterToSupabase(newRegister);
    return newRegister;
  };

  const closeCashRegister = async (countedCash: number, notes?: string): Promise<CashRegister> => {
    if (!currentRegister) {
      throw new Error('No hay ninguna caja abierta');
    }

    const difference = countedCash - currentRegister.expectedCash;
    const closedRegister: CashRegister = {
      ...currentRegister,
      closedAt: new Date().toISOString(),
      countedCash: countedCash,
      difference: difference,
      status: 'CLOSED',
      notes: notes || currentRegister.notes
    };

    setCashRegisters((prev) =>
      prev.map((r) => (r.id === currentRegister.id ? closedRegister : r))
    );

    syncCashRegisterToSupabase(closedRegister);
    return closedRegister;
  };

  const addCashMovement = async (type: 'ENTRY' | 'WITHDRAWAL', amount: number, reason: string) => {
    if (!currentRegister) {
      throw new Error('Debe abrir la caja para registrar movimientos de efectivo');
    }

    const newMov: CashMovement = {
      id: `cmov-${Date.now()}`,
      registerId: currentRegister.id,
      type,
      amount,
      reason,
      date: new Date().toISOString()
    };

    const delta = type === 'ENTRY' ? amount : -amount;
    const updatedRegister: CashRegister = {
      ...currentRegister,
      expectedCash: currentRegister.expectedCash + delta,
      totalCashIn: type === 'ENTRY' ? currentRegister.totalCashIn + amount : currentRegister.totalCashIn,
      totalCashOut: type === 'WITHDRAWAL' ? currentRegister.totalCashOut + amount : currentRegister.totalCashOut
    };

    setCashMovements((prev) => [newMov, ...prev]);
    setCashRegisters((prev) =>
      prev.map((r) => (r.id === currentRegister.id ? updatedRegister : r))
    );

    syncCashMovementToSupabase(newMov);
    syncCashRegisterToSupabase(updatedRegister);
  };

  // Settings & Sync
  const updateSettings = async (newSettings: Partial<ShopSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    syncSettingsToSupabase(updated);
  };

  const checkSupabaseConnection = async () => {
    const result = await testSupabaseConnection(settings.supabaseUrl, settings.supabaseAnonKey);
    setSyncStatus((prev) => ({
      ...prev,
      connected: result.success,
      error: result.success ? undefined : result.message,
      lastSync: result.success ? new Date().toLocaleTimeString() : prev.lastSync
    }));
    return result;
  };

  const syncAllWithSupabase = async () => {
    setSyncStatus((prev) => ({ ...prev, syncing: true }));
    try {
      const prodRes = await syncProductsToSupabase(products);
      if (currentRegister) {
        await syncCashRegisterToSupabase(currentRegister);
      }
      await syncSettingsToSupabase(settings);

      setSyncStatus({
        connected: prodRes,
        syncing: false,
        lastSync: new Date().toLocaleTimeString(),
        error: prodRes ? undefined : 'Error al sincronizar datos'
      });
      return { success: prodRes, message: prodRes ? 'Sincronización completa con Supabase' : 'Error en sincronización' };
    } catch (err: any) {
      setSyncStatus((prev) => ({ ...prev, syncing: false, error: err.message }));
      return { success: false, message: err.message };
    }
  };

  const fetchFromSupabase = async () => {
    const remoteProducts = await fetchProductsFromSupabase();
    if (remoteProducts && remoteProducts.length > 0) {
      setProducts(remoteProducts);
      return true;
    }
    return false;
  };

  return (
    <AppContext.Provider
      value={{
        products,
        cart,
        sales,
        stockMovements,
        settings,
        heldCarts,
        currentRegister,
        cashRegisters,
        cashMovements,
        syncStatus,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateDiscount,
        updateCustomPrice,
        clearCart,
        holdCurrentCart,
        restoreHeldCart,
        deleteHeldCart,
        completeSale,
        refundSale,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleFavorite,
        adjustStock,
        importProductsCSV,
        openCashRegister,
        closeCashRegister,
        addCashMovement,
        updateSettings,
        checkSupabaseConnection,
        syncAllWithSupabase,
        fetchFromSupabase
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
