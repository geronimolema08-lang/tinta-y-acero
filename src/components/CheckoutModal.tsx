import React, { useState } from 'react';
import type { PaymentMethod, CartItem, PaymentBreakdown } from '../types';
import { 
  Banknote, 
  CreditCard, 
  Smartphone, 
  Split, 
  X, 
  Check, 
  Coins, 
  User, 
  AlertCircle
} from 'lucide-react';

interface CheckoutModalProps {
  total: number;
  cart: CartItem[];
  onConfirm: (data: {
    paymentMethod: PaymentMethod;
    amountReceived: number;
    paymentBreakdown?: PaymentBreakdown;
    customerName?: string;
    customerNif?: string;
    notes?: string;
  }) => void;
  onCancel: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  total,
  cart,
  onConfirm,
  onCancel
}) => {
  const [method, setMethod] = useState<PaymentMethod>('Efectivo');
  const [amountReceived, setAmountReceived] = useState<string>(total.toFixed(2));
  
  // Para pago combinado
  const [cashAmount, setCashAmount] = useState<string>((total / 2).toFixed(2));
  const [cardAmount, setCardAmount] = useState<string>((total / 2).toFixed(2));
  const [bizumAmount, setBizumAmount] = useState<string>('0.00');

  // Datos opcionales de cliente para factura/tique
  const [customerName, setCustomerName] = useState('');
  const [customerNif, setCustomerNif] = useState('');
  const [notes, setNotes] = useState('');

  // Quick cash buttons
  const parsedReceived = parseFloat(amountReceived) || 0;
  const changeGiven = method === 'Efectivo' ? Math.max(0, parsedReceived - total) : 0;
  const hasInsufficientCash = method === 'Efectivo' && parsedReceived < total;

  // Calculo suma en pago combinado
  const combinedTotal = (parseFloat(cashAmount) || 0) + (parseFloat(cardAmount) || 0) + (parseFloat(bizumAmount) || 0);
  const combinedDiff = total - combinedTotal;

  const handleSelectMethod = (m: PaymentMethod) => {
    setMethod(m);
    if (m === 'Tarjeta' || m === 'Bizum') {
      setAmountReceived(total.toFixed(2));
    }
  };

  const handleQuickAmount = (amt: number) => {
    setAmountReceived(amt.toFixed(2));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (method === 'Efectivo' && parsedReceived < total) {
      alert('El importe recibido en efectivo es inferior al total a pagar.');
      return;
    }

    if (method === 'Combinado' && Math.abs(combinedDiff) > 0.05) {
      alert(`La suma combinada (${combinedTotal.toFixed(2)}€) no coincide con el total (${total.toFixed(2)}€).`);
      return;
    }

    let finalReceived = parsedReceived;
    let breakdown: PaymentBreakdown | undefined = undefined;

    if (method === 'Combinado') {
      finalReceived = combinedTotal;
      breakdown = {
        cash: parseFloat(cashAmount) || 0,
        card: parseFloat(cardAmount) || 0,
        bizum: parseFloat(bizumAmount) || 0
      };
    } else if (method === 'Tarjeta' || method === 'Bizum') {
      finalReceived = total;
    }

    onConfirm({
      paymentMethod: method,
      amountReceived: finalReceived,
      paymentBreakdown: breakdown,
      customerName: customerName.trim() || undefined,
      customerNif: customerNif.trim() || undefined,
      notes: notes.trim() || undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#111a33] border-b border-indigo-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-600/20 text-purple-400 rounded-xl border border-purple-500/30">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Cobro de Venta</h2>
              <p className="text-xs text-slate-400">Total a pagar: <strong className="text-purple-400 font-mono text-sm">{total.toFixed(2)}€</strong> ({cart.length} artículos)</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-indigo-950 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          {/* Total Display Banner */}
          <div className="bg-gradient-to-r from-blue-950/90 via-[#131d3d] to-purple-950/60 p-4 rounded-xl border border-purple-700/40 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-300 font-semibold">Total a Cobrar</span>
            <span className="text-3xl font-black font-mono text-white tracking-tight">
              {total.toFixed(2)} <span className="text-purple-400">€</span>
            </span>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">
              Selecciona Método de Pago
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectMethod('Efectivo')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                  method === 'Efectivo'
                    ? 'bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-950/40'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:text-slate-200 hover:border-indigo-800'
                }`}
              >
                <Banknote className="w-6 h-6 mb-1 text-emerald-400" />
                <span className="text-xs font-bold">Efectivo</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMethod('Tarjeta')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                  method === 'Tarjeta'
                    ? 'bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-950/40'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:text-slate-200 hover:border-indigo-800'
                }`}
              >
                <CreditCard className="w-6 h-6 mb-1 text-blue-400" />
                <span className="text-xs font-bold">Tarjeta</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMethod('Bizum')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                  method === 'Bizum'
                    ? 'bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-950/40'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:text-slate-200 hover:border-indigo-800'
                }`}
              >
                <Smartphone className="w-6 h-6 mb-1 text-sky-400" />
                <span className="text-xs font-bold">Bizum</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMethod('Combinado')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                  method === 'Combinado'
                    ? 'bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-950/40'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:text-slate-200 hover:border-indigo-800'
                }`}
              >
                <Split className="w-6 h-6 mb-1 text-amber-400" />
                <span className="text-xs font-bold">Combinado</span>
              </button>
            </div>
          </div>

          {/* Conditional Method Inputs */}
          {method === 'Efectivo' && (
            <div className="bg-[#0a1020] p-4 rounded-xl border border-indigo-950 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Importe Recibido del Cliente</label>
                <span className="text-xs text-slate-500">Monto entregado</span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  className="w-full bg-[#111a33] border border-indigo-900 rounded-xl px-4 py-3 text-2xl font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xl">€</span>
              </div>

              {/* Quick Cash Presets */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleQuickAmount(total)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
                >
                  Exacto ({total.toFixed(2)}€)
                </button>
                {[10, 20, 50, 100, 200].filter((amt) => amt >= total).slice(0, 4).map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAmount(amt)}
                    className="px-2.5 py-1 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
                  >
                    Billete {amt}€
                  </button>
                ))}
              </div>

              {/* Change Calculation */}
              <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Cambio a devolver:</span>
                <span className={`text-xl font-mono font-bold ${hasInsufficientCash ? 'text-red-400' : 'text-emerald-400'}`}>
                  {hasInsufficientCash ? 'Faltan ' + (total - parsedReceived).toFixed(2) + '€' : changeGiven.toFixed(2) + '€'}
                </span>
              </div>
            </div>
          )}

          {method === 'Combinado' && (
            <div className="bg-[#131518] p-4 rounded-xl border border-zinc-800 space-y-3">
              <label className="text-xs font-semibold text-zinc-300 block">Desglose por método de pago</label>
              
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Efectivo (€)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    className="w-full bg-[#1e2025] border border-zinc-700 rounded-lg p-2 font-mono text-sm text-white"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Tarjeta (€)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={cardAmount}
                    onChange={(e) => setCardAmount(e.target.value)}
                    className="w-full bg-[#1e2025] border border-zinc-700 rounded-lg p-2 font-mono text-sm text-white"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Bizum (€)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={bizumAmount}
                    onChange={(e) => setBizumAmount(e.target.value)}
                    className="w-full bg-[#1e2025] border border-zinc-700 rounded-lg p-2 font-mono text-sm text-white"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center text-xs pt-1 border-t border-zinc-800">
                <span className="text-zinc-400">Total asignado: <strong className="text-white font-mono">{combinedTotal.toFixed(2)}€</strong></span>
                {Math.abs(combinedDiff) > 0.01 ? (
                  <span className="text-red-400 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {combinedDiff > 0 ? `Faltan ${combinedDiff.toFixed(2)}€` : `Sobran ${Math.abs(combinedDiff).toFixed(2)}€`}
                  </span>
                ) : (
                  <span className="text-emerald-400 font-bold">Completado 100%</span>
                )}
              </div>
            </div>
          )}

          {/* Customer / Notes Data (Optional) */}
          <div className="border border-indigo-950/80 rounded-xl p-3 bg-[#0a1020]/70 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <User className="w-3.5 h-3.5 text-purple-400" />
              <span>Datos del Cliente / Facturación (Opcional)</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Nombre o Estudio de Tattoo..."
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="bg-[#111a33] border border-indigo-950 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
              <input
                type="text"
                placeholder="NIF / CIF..."
                value={customerNif}
                onChange={(e) => setCustomerNif(e.target.value)}
                className="bg-[#111a33] border border-indigo-950 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>
            <input
              type="text"
              placeholder="Notas u observaciones de la venta..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#111a33] border border-indigo-950 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-indigo-950 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={hasInsufficientCash}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:via-indigo-600 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-950/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>Confirmar y Finalizar Venta</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
