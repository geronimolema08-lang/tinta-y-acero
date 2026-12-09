import React, { useState } from 'react';
import type { Product } from '../types';
import { useApp } from '../context/AppContext';
import { X, ArrowDownCircle, ArrowUpCircle, RefreshCw, CheckCircle2 } from 'lucide-react';

interface StockAdjustModalProps {
  product: Product;
  onClose: () => void;
}

export const StockAdjustModal: React.FC<StockAdjustModalProps> = ({ product, onClose }) => {
  const { adjustStock } = useApp();
  const [type, setType] = useState<'ENTRADA' | 'SALIDA' | 'AJUSTE'>('ENTRADA');
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<string>('');
  const [loading, setLoading] = useState(false);

  // Calcular stock resultante proyectado
  let delta = quantity;
  if (type === 'SALIDA') delta = -quantity;
  if (type === 'AJUSTE') delta = quantity - product.stock;

  const resultingStock = Math.max(0, type === 'AJUSTE' ? quantity : product.stock + delta);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity < 0) {
      alert('La cantidad no puede ser negativa.');
      return;
    }
    if (!reason.trim()) {
      alert('Por favor indica el motivo o justificación del ajuste.');
      return;
    }

    setLoading(true);
    try {
      let finalDelta = delta;
      if (type === 'AJUSTE') {
        finalDelta = quantity - product.stock;
      }
      await adjustStock(product.id, finalDelta, reason.trim(), type);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error al ajustar stock');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-5 py-4 bg-[#111a33] border-b border-indigo-950 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-100">Ajuste de Existencias</h3>
            <p className="text-xs text-slate-400 truncate max-w-xs">{product.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-indigo-950 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          {/* Stock actual badge */}
          <div className="flex items-center justify-between p-3 bg-[#111a33] border border-indigo-950 rounded-xl text-xs">
            <span className="text-slate-400 font-medium">Stock actual en almacén:</span>
            <span className="text-base font-mono font-bold text-white">
              {product.stock} <span className="text-xs text-slate-500 font-normal">uds</span>
            </span>
          </div>

          {/* Action type buttons */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">
              Tipo de Operación
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setType('ENTRADA');
                  setQuantity(1);
                }}
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'ENTRADA'
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:bg-[#111a33]'
                }`}
              >
                <ArrowDownCircle className="w-4 h-4 mb-1 text-emerald-400" />
                <span>Entrada</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setType('SALIDA');
                  setQuantity(1);
                }}
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'SALIDA'
                    ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:bg-[#111a33]'
                }`}
              >
                <ArrowUpCircle className="w-4 h-4 mb-1 text-amber-400" />
                <span>Salida / Merma</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setType('AJUSTE');
                  setQuantity(product.stock);
                }}
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'AJUSTE'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                    : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:bg-[#111a33]'
                }`}
              >
                <RefreshCw className="w-4 h-4 mb-1 text-blue-400" />
                <span>Recuento Fijo</span>
              </button>
            </div>
          </div>

          {/* Quantity Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
              {type === 'AJUSTE' ? 'Nuevo Stock Real Exacto' : 'Cantidad a aplicar (uds)'}
            </label>
            <input
              type="number"
              min="0"
              required
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
              className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-4 py-2.5 text-lg font-mono font-bold text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Projected Result */}
          <div className="flex items-center justify-between p-3 bg-purple-950/30 border border-purple-700/40 rounded-xl text-xs">
            <span className="text-slate-300 font-medium">Stock resultante tras la operación:</span>
            <span className="text-base font-mono font-bold text-purple-400">
              {resultingStock} <span className="text-xs text-slate-500 font-normal">uds</span>
            </span>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
              Motivo o Justificación (Obligatorio)
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Albarán recepción #921, material dañado, rotura..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-2/3 py-2.5 bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:to-purple-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-md shadow-purple-950/50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Guardando...' : 'Aplicar Ajuste'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
