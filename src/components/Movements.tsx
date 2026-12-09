import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { StockMovement } from '../types';
import { formatDate } from '../lib/utils';
import { 
  ArrowLeftRight, 
  Search, 
  Download, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  RefreshCw, 
  RotateCcw,
  ShoppingBag
} from 'lucide-react';

export const Movements: React.FC = () => {
  const { stockMovements } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  const filteredMovements = useMemo(() => {
    return stockMovements.filter((m) => {
      if (filterType !== 'ALL' && m.type !== filterType) return false;
      if (searchTerm.trim()) {
        const t = searchTerm.toLowerCase();
        const matchesProduct = m.productName.toLowerCase().includes(t);
        const matchesReason = m.reason.toLowerCase().includes(t);
        const matchesRef = m.referenceTicket?.toLowerCase().includes(t);
        return matchesProduct || matchesReason || !!matchesRef;
      }
      return true;
    });
  }, [stockMovements, filterType, searchTerm]);

  // Exportar a CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Fecha', 'Producto', 'Tipo', 'Cantidad', 'StockPrevio', 'StockNuevo', 'Motivo', 'ReferenciaTique'];
    const rows = filteredMovements.map((m) => [
      `"${m.id}"`,
      `"${formatDate(m.date)}"`,
      `"${m.productName.replace(/"/g, '""')}"`,
      `"${m.type}"`,
      m.quantity,
      m.previousStock,
      m.newStock,
      `"${m.reason.replace(/"/g, '""')}"`,
      `"${m.referenceTicket || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Movimientos_Stock_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getMovementBadge = (type: StockMovement['type']) => {
    switch (type) {
      case 'VENTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-950 text-blue-400 border border-blue-800">
            <ShoppingBag className="w-3 h-3" /> VENTA
          </span>
        );
      case 'ENTRADA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
            <ArrowDownCircle className="w-3 h-3" /> ENTRADA
          </span>
        );
      case 'SALIDA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-800">
            <ArrowUpCircle className="w-3 h-3" /> SALIDA
          </span>
        );
      case 'AJUSTE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-950 text-purple-400 border border-purple-800">
            <RefreshCw className="w-3 h-3" /> AJUSTE
          </span>
        );
      case 'DEVOLUCION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-pink-950 text-pink-400 border border-pink-800">
            <RotateCcw className="w-3 h-3" /> DEVOLUCIÓN
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      
      {/* Cabecera */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <h1 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-purple-400" />
            <span>Auditoría y Registro de Movimientos de Stock</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Trazabilidad completa: supervisa cada entrada, venta en TPV, merma y regularización de existencias.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#111a33] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all shadow-sm"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Exportar Auditoría CSV</span>
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        {/* Buscador */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por artículo, motivo o referencia de tique..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Filtro por Tipo */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
        >
          <option value="ALL">Todos los tipos ({stockMovements.length})</option>
          <option value="VENTA">Ventas en TPV</option>
          <option value="ENTRADA">Entradas de Proveedor</option>
          <option value="SALIDA">Salidas / Merma</option>
          <option value="AJUSTE">Ajustes / Recuento</option>
          <option value="DEVOLUCION">Devoluciones de Cliente</option>
        </select>
      </div>

      {/* Tabla de Movimientos */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#111a33] border-b border-indigo-950 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Fecha / Hora</th>
                <th className="py-3 px-3">Tipo Operación</th>
                <th className="py-3 px-3">Producto / Artículo</th>
                <th className="py-3 px-3 text-center">Variación</th>
                <th className="py-3 px-3 text-center">Previo → Nuevo</th>
                <th className="py-3 px-4">Motivo / Tique Referencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    No se han registrado movimientos de inventario con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredMovements.map((mov) => (
                  <tr key={mov.id} className="hover:bg-zinc-900/50 transition-colors">
                    
                    {/* Fecha */}
                    <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">
                      {formatDate(mov.date)}
                    </td>

                    {/* Badge */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getMovementBadge(mov.type)}
                    </td>

                    {/* Producto */}
                    <td className="py-3 px-3 font-semibold text-zinc-200">
                      {mov.productName}
                    </td>

                    {/* Variación */}
                    <td className="py-3 px-3 text-center font-mono font-bold">
                      <span className={mov.quantity > 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {mov.quantity > 0 ? `+${mov.quantity}` : mov.quantity} uds
                      </span>
                    </td>

                    {/* Previo vs Nuevo */}
                    <td className="py-3 px-3 text-center font-mono text-zinc-400">
                      <span className="text-zinc-500">{mov.previousStock}</span>
                      <span className="mx-1 text-zinc-600">→</span>
                      <span className="text-zinc-200 font-bold">{mov.newStock} uds</span>
                    </td>

                    {/* Motivo */}
                    <td className="py-3 px-4 text-zinc-300">
                      <div>{mov.reason}</div>
                      {mov.referenceTicket && (
                        <span className="text-[10px] text-zinc-500 font-mono">
                          Ref: {mov.referenceTicket}
                        </span>
                      )}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Movements;
