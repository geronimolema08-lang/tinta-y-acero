import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/initialData';
import type { Sale } from '../types';
import { formatCurrency, calculateVatBreakdown } from '../lib/utils';
import { CheckoutModal } from './CheckoutModal';
import { TicketModal } from './TicketModal';
import { CashRegisterModal } from './CashRegisterModal';
import { 
  Search, 
  Star, 
  Trash2, 
  Plus, 
  Minus, 
  Coins, 
  Clock, 
  ShoppingBag,
  Vault,
  ScanBarcode
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const TPV: React.FC = () => {
  const { 
    products, 
    cart, 
    addToCart, 
    removeFromCart, 
    updateQuantity, 
    updateDiscount, 
    updateCustomPrice,
    clearCart,
    heldCarts,
    holdCurrentCart,
    restoreHeldCart,
    deleteHeldCart,
    completeSale,
    currentRegister,
    settings
  } = useApp();

  // Filtros de búsqueda
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Modales
  const [showCheckout, setShowCheckout] = useState(false);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [showCashRegister, setShowCashRegister] = useState(false);

  // Estado para edición en línea de precio personalizado
  const [customPriceModalItem, setCustomPriceModalItem] = useState<{ id: string; name: string; currentPrice: number } | null>(null);
  const [newPriceInput, setNewPriceInput] = useState<string>('');

  // Ref para input de búsqueda
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Atajos de teclado globales
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F2: Cobrar si hay items en el carrito
      if (e.key === 'F2') {
        e.preventDefault();
        if (cart.length > 0) setShowCheckout(true);
      }
      // Escape: Cerrar modales o limpiar búsqueda
      if (e.key === 'Escape') {
        if (showCheckout) setShowCheckout(false);
        else if (completedSale) setCompletedSale(null);
        else if (showCashRegister) setShowCashRegister(false);
        else setSearchTerm('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart.length, showCheckout, completedSale, showCashRegister]);

  // Manejador del escáner de código de barras
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      e.preventDefault();
      const code = searchTerm.trim().toLowerCase();
      // Buscar coincidencia exacta por barcode o SKU
      const found = products.find(
        (p) => p.barcode.toLowerCase() === code || p.sku.toLowerCase() === code
      );
      if (found) {
        if (found.stock > 0) {
          addToCart(found);
          setSearchTerm('');
        } else {
          alert(`El producto "${found.name}" no tiene existencias disponibles.`);
        }
      }
    }
  };

  // Filtrado reactivo de productos
  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      if (onlyFavorites && !prod.isFavorite) return false;
      if (selectedCategory !== 'TODAS' && prod.category !== selectedCategory) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesName = prod.name.toLowerCase().includes(term);
        const matchesSku = prod.sku.toLowerCase().includes(term);
        const matchesBarcode = prod.barcode.toLowerCase().includes(term);
        const matchesBrand = prod.brand.toLowerCase().includes(term);
        return matchesName || matchesSku || matchesBarcode || matchesBrand;
      }
      return true;
    });
  }, [products, selectedCategory, onlyFavorites, searchTerm]);

  // Cálculos financieros del carrito
  const { totalSubtotal, totalDiscountAmount, finalTotal, vatBreakdown } = useMemo(() => {
    const itemsForBreakdown = cart.map((item) => {
      const unitPrice = item.customPrice !== undefined ? item.customPrice : item.product.price;
      const originalTotal = unitPrice * item.quantity;
      const discountRatio = (100 - item.discountPercent) / 100;
      const lineFinal = originalTotal * discountRatio;
      const lineDisc = originalTotal - lineFinal;

      const rate = item.product.vatRate || 21;
      const base = lineFinal / (1 + rate / 100);

      return {
        unitPrice,
        originalTotal,
        lineFinal,
        lineDisc,
        base,
        price: unitPrice,
        quantity: item.quantity,
        discountPercent: item.discountPercent,
        vatRate: rate
      };
    });

    const sub = itemsForBreakdown.reduce((acc, it) => acc + it.base, 0);
    const disc = itemsForBreakdown.reduce((acc, it) => acc + it.lineDisc, 0);
    const fin = itemsForBreakdown.reduce((acc, it) => acc + it.lineFinal, 0);
    const breakdown = calculateVatBreakdown(itemsForBreakdown);

    return {
      totalSubtotal: sub,
      totalDiscountAmount: disc,
      finalTotal: fin,
      vatBreakdown: breakdown
    };
  }, [cart]);

  const handleConfirmCheckout = async (checkoutData: any) => {
    try {
      const sale = await completeSale(checkoutData);
      setShowCheckout(false);
      setCompletedSale(sale);
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 }
      });
    } catch (err: any) {
      alert(`Error al completar la venta: ${err.message || err}`);
    }
  };

  const handleOpenCustomPrice = (item: any) => {
    const cur = item.customPrice !== undefined ? item.customPrice : item.product.price;
    setCustomPriceModalItem({
      id: item.product.id,
      name: item.product.name,
      currentPrice: cur
    });
    setNewPriceInput(cur.toFixed(2));
  };

  const handleSaveCustomPrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPriceModalItem) return;
    const p = parseFloat(newPriceInput);
    if (!isNaN(p) && p >= 0) {
      updateCustomPrice(customPriceModalItem.id, p);
    }
    setCustomPriceModalItem(null);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-5.5rem)] max-w-7xl mx-auto overflow-hidden">
      
      {/* ========================================================
          PANEL IZQUIERDO: CATÁLOGO Y BÚSQUEDA DE PRODUCTOS
          ======================================================== */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0d1324] border border-indigo-950/80 rounded-2xl overflow-hidden shadow-xl">
        
        {/* Barra superior de búsqueda y filtros */}
        <div className="p-3.5 bg-[#111a33] border-b border-indigo-950/80 space-y-3">
          <div className="flex items-center gap-2.5">
            {/* Buscador reactivo */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar por nombre, SKU o escanear código de barras (Enter)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
              />
              <ScanBarcode className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>

            {/* Botón Favoritos */}
            <button
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                onlyFavorites
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                  : 'bg-[#0a1020] border-indigo-950/80 text-slate-400 hover:text-slate-200'
              }`}
              title="Filtrar productos habituales o favoritos"
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-400 text-amber-400' : ''}`} />
              <span className="hidden sm:inline">Favoritos</span>
            </button>

            {/* Botón de Caja rápida */}
            <button
              onClick={() => setShowCashRegister(true)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                currentRegister
                  ? 'bg-[#0a1020] border-indigo-950/80 text-emerald-400 hover:border-purple-500/50'
                  : 'bg-red-950/40 border-red-800 text-red-400'
              }`}
              title="Control de caja y arqueo"
            >
              <Vault className="w-3.5 h-3.5" />
              <span className="hidden md:inline font-mono">
                {currentRegister ? formatCurrency(currentRegister.expectedCash, settings.currency) : 'Caja Cerrada'}
              </span>
            </button>
          </div>

          {/* Carrusel de Categorías */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            <button
              onClick={() => setSelectedCategory('TODAS')}
              className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                selectedCategory === 'TODAS'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-sm shadow-purple-900/40'
                  : 'bg-[#0a1020] text-slate-400 border border-indigo-950/80 hover:text-slate-200'
              }`}
            >
              Todas ({products.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = products.filter((p) => p.category === cat).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-sm shadow-purple-900/40'
                      : 'bg-[#0a1020] text-slate-400 border border-indigo-950/80 hover:text-slate-200'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Cuadrícula de Productos */}
        <div className="flex-1 p-3.5 overflow-y-auto">
          {filteredProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <ShoppingBag className="w-10 h-10 mb-2 opacity-30" />
              <p className="text-sm font-medium text-slate-400">No se encontraron productos</p>
              <p className="text-xs text-slate-500 mt-1">Prueba a cambiar el filtro o el término de búsqueda</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProducts.map((product) => {
                const isOutOfStock = product.stock <= 0;
                const isLowStock = product.stock > 0 && product.stock <= product.minStock;

                return (
                  <button
                    key={product.id}
                    onClick={() => !isOutOfStock && addToCart(product)}
                    disabled={isOutOfStock}
                    className={`group relative text-left bg-[#121c38] border rounded-xl overflow-hidden p-2.5 flex flex-col justify-between transition-all select-none ${
                      isOutOfStock
                        ? 'opacity-40 cursor-not-allowed border-indigo-950/50'
                        : 'border-indigo-950/80 hover:border-purple-500/70 hover:shadow-lg hover:shadow-purple-950/30 active:scale-[0.98]'
                    }`}
                  >
                    {/* Badge de stock */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono text-slate-400 truncate max-w-[80px]">
                        {product.sku}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold font-mono ${
                          isOutOfStock
                            ? 'bg-red-950 text-red-400 border border-red-800/50'
                            : isLowStock
                            ? 'bg-amber-950 text-amber-300 border border-amber-800/50'
                            : 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                        }`}
                      >
                        {isOutOfStock ? 'AGOTADO' : `${product.stock} uds`}
                      </span>
                    </div>

                    {/* Imagen de Producto */}
                    <div className="w-full h-24 rounded-lg bg-[#0a1020] mb-2 overflow-hidden border border-indigo-950/60 relative">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          // Fallback si la imagen no carga
                          (e.target as HTMLImageElement).src =
                            '/products/prod-1-cheyenne-hawk-pen.jpg';
                        }}
                      />
                      {product.isFavorite && (
                        <div className="absolute top-1 right-1 bg-black/60 rounded-full p-1 backdrop-blur-sm">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        </div>
                      )}
                    </div>

                    {/* Información y Precio */}
                    <div>
                      <span className="text-[10px] text-purple-400 font-semibold block truncate">
                        {product.brand || product.category}
                      </span>
                      <h4 className="text-xs font-semibold text-slate-100 line-clamp-2 leading-tight mb-2 h-8">
                        {product.name}
                      </h4>

                      <div className="flex items-baseline justify-between pt-1 border-t border-indigo-950/60">
                        <span className="text-[10px] text-slate-400">PVP IVA inc.</span>
                        <span className="text-sm font-black font-mono text-white">
                          {formatCurrency(product.price, settings.currency)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          PANEL DERECHO: TIQUE ACTUAL Y CARRITO DE COMPRA
          ======================================================== */}
      <div className="w-full lg:w-96 flex flex-col bg-[#0d1324] border border-indigo-950/80 rounded-2xl overflow-hidden shadow-2xl shrink-0">
        
        {/* Cabecera del tique */}
        <div className="p-3.5 bg-[#111a33] border-b border-indigo-950/80">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-purple-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Tique en Curso ({cart.reduce((a, b) => a + b.quantity, 0)} uds)
              </h3>
            </div>
            
            {/* Acciones de tique: aparcar y limpiar */}
            <div className="flex items-center gap-1.5">
              {cart.length > 0 && (
                <>
                  <button
                    onClick={() => holdCurrentCart()}
                    className="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded-lg transition-colors"
                    title="Aparcar venta en espera"
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                  <button
                    onClick={clearCart}
                    className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"
                    title="Vaciar carrito"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Ventas en espera (Held carts) pill bar */}
          {heldCarts.length > 0 && (
            <div className="mt-2 pt-2 border-t border-zinc-800/80">
              <span className="text-[10px] text-amber-400 font-semibold block mb-1">
                Ventas en Espera ({heldCarts.length}):
              </span>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {heldCarts.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center gap-1 bg-amber-950/40 border border-amber-800/60 rounded-lg px-2 py-0.5 text-[10px] text-amber-300"
                  >
                    <button
                      onClick={() => restoreHeldCart(h.id)}
                      className="hover:underline font-medium"
                    >
                      {h.name} ({h.items.length})
                    </button>
                    <button
                      onClick={() => deleteHeldCart(h.id)}
                      className="text-zinc-500 hover:text-red-400 ml-1"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Lista de Artículos en el carrito */}
        <div className="flex-1 p-3 overflow-y-auto space-y-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
              <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center mb-2 border border-zinc-800">
                <ShoppingBag className="w-5 h-5 text-zinc-600" />
              </div>
              <p className="text-xs font-semibold text-zinc-400">El carrito está vacío</p>
              <p className="text-[11px] text-zinc-600 mt-1 max-w-[200px]">
                Pulsa en cualquier producto del catálogo o escanea su código de barras para añadirlo.
              </p>
            </div>
          ) : (
            cart.map((item) => {
              const unitPrice = item.customPrice !== undefined ? item.customPrice : item.product.price;
              const lineTotal = unitPrice * item.quantity * ((100 - item.discountPercent) / 100);

              return (
                <div
                  key={item.product.id}
                  className="bg-[#121c38] border border-indigo-950/80 rounded-xl p-2.5 transition-all text-xs"
                >
                  {/* Fila 1: Nombre, botón precio y botón quitar */}
                  <div className="flex justify-between items-start gap-2 mb-1.5">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-slate-200 truncate leading-snug">
                        {item.product.name}
                      </h4>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {item.product.sku}
                      </span>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-slate-400 hover:text-red-400 p-0.5 rounded transition-colors"
                      title="Quitar del carrito"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Fila 2: Controles de cantidad, selector de descuento y subtotal */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-indigo-950/60">
                    
                    {/* Cantidad +/- */}
                    <div className="flex items-center bg-[#0a1020] border border-indigo-950/80 rounded-lg overflow-hidden">
                      <button
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                        className="p-1 hover:bg-indigo-950 text-slate-300 transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 font-mono font-bold text-xs text-white">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                        className="p-1 hover:bg-indigo-950 text-slate-300 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Descuento & Precio Custom */}
                    <div className="flex items-center gap-1.5">
                      {/* Botón precio pactado */}
                      <button
                        onClick={() => handleOpenCustomPrice(item)}
                        className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                          item.customPrice !== undefined
                            ? 'bg-amber-950/60 border-amber-700 text-amber-300 font-bold'
                            : 'bg-[#0a1020] border-indigo-950/80 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Modificar precio unitario para esta venta"
                      >
                        {item.customPrice !== undefined ? `${item.customPrice.toFixed(2)}€` : 'PVP'}
                      </button>

                      {/* Descuento % */}
                      <button
                        onClick={() => {
                          const nextDesc = item.discountPercent === 0 ? 10 : item.discountPercent === 10 ? 20 : 0;
                          updateDiscount(item.product.id, nextDesc);
                        }}
                        className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                          item.discountPercent > 0
                            ? 'bg-purple-950/80 border-purple-500 text-purple-300 font-bold'
                            : 'bg-[#0a1020] border-indigo-950/80 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Click para alternar descuento (0% / 10% / 20%)"
                      >
                        {item.discountPercent > 0 ? `-${item.discountPercent}%` : '% Dto'}
                      </button>
                    </div>

                    {/* Subtotal de línea */}
                    <span className="font-mono font-bold text-white text-xs">
                      {formatCurrency(lineTotal, settings.currency)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Resumen Financiero y Botón de Cobro */}
        <div className="p-3.5 bg-[#0f172a] border-t border-indigo-950/80 space-y-2.5">
          
          {/* Desglose de impuestos y subtotales */}
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Base Imponible:</span>
              <span className="font-mono text-slate-300">
                {formatCurrency(totalSubtotal, settings.currency)}
              </span>
            </div>

            {totalDiscountAmount > 0 && (
              <div className="flex justify-between text-purple-400 font-medium">
                <span>Descuentos aplicados:</span>
                <span className="font-mono">
                  -{formatCurrency(totalDiscountAmount, settings.currency)}
                </span>
              </div>
            )}

            {Object.entries(vatBreakdown).map(([rate, data]) => (
              <div key={rate} className="flex justify-between text-slate-400 text-[11px]">
                <span>IVA {rate}%:</span>
                <span className="font-mono text-slate-300">
                  {formatCurrency(data.vatAmount, settings.currency)}
                </span>
              </div>
            ))}
          </div>

          {/* Gran Total a Pagar */}
          <div className="pt-2 border-t border-indigo-950/80 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-300 font-bold">
              Total a Pagar
            </span>
            <span className="text-2xl font-black font-mono text-white tracking-tight">
              {formatCurrency(finalTotal, settings.currency)}
            </span>
          </div>

          {/* Botón de Cobro F2 */}
          <button
            onClick={() => setShowCheckout(true)}
            disabled={cart.length === 0}
            className="w-full py-3.5 bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:via-indigo-600 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold rounded-xl shadow-lg shadow-purple-950/60 transition-all text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Coins className="w-4 h-4" />
            <span>Cobrar Tique (F2)</span>
          </button>
        </div>

      </div>

      {/* MODAL: CHECKOUT / COBRO */}
      {showCheckout && (
        <CheckoutModal
          total={finalTotal}
          cart={cart}
          onConfirm={handleConfirmCheckout}
          onCancel={() => setShowCheckout(false)}
        />
      )}

      {/* MODAL: TIQUE EMITIDO / IMPRESIÓN */}
      {completedSale && (
        <TicketModal
          sale={completedSale}
          settings={settings}
          onClose={() => setCompletedSale(null)}
        />
      )}

      {/* MODAL: CONTROL DE CAJA Y ARQUEO */}
      {showCashRegister && (
        <CashRegisterModal onClose={() => setShowCashRegister(false)} />
      )}

      {/* MODAL: PRECIO PACTADO MANUAL */}
      {customPriceModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-100">Modificar Precio Unitario</h3>
            <p className="text-xs text-slate-400">{customPriceModalItem.name}</p>
            
            <form onSubmit={handleSaveCustomPrice} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nuevo Precio con IVA ({settings.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  autoFocus
                  value={newPriceInput}
                  onChange={(e) => setNewPriceInput(e.target.value)}
                  className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-3 py-2 text-base font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCustomPriceModalItem(null)}
                  className="w-1/2 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 bg-gradient-to-r from-blue-900 to-purple-600 hover:from-blue-800 hover:to-purple-500 text-white text-xs font-bold rounded-xl"
                >
                  Guardar Precio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default TPV;
