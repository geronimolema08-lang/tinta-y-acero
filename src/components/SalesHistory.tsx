import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { Sale } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { TicketModal } from './TicketModal';
import { 
  Receipt, 
  Search, 
  Download, 
  RotateCcw, 
  Eye, 
  DollarSign, 
  CreditCard,
  Coins,
  Smartphone,
  Split,
  FileCheck
} from 'lucide-react';

export const SalesHistory: React.FC = () => {
  const { sales, refundSale, settings } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'ALL'>('ALL');
  const [filterPayment, setFilterPayment] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Modales
  const [viewingSale, setViewingSale] = useState<Sale | null>(null);
  const [refundTargetSale, setRefundTargetSale] = useState<Sale | null>(null);
  const [refundReason, setRefundReason] = useState<string>('');
  const [isRefunding, setIsRefunding] = useState(false);

  // Filtrado de ventas
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return sales.filter((sale) => {
      // Filtro de periodo
      if (filterPeriod === 'TODAY') {
        if (!sale.date.startsWith(todayStr)) return false;
      } else if (filterPeriod === 'WEEK') {
        const saleDate = new Date(sale.date);
        const diffDays = (now.getTime() - saleDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      } else if (filterPeriod === 'MONTH') {
        const curMonth = todayStr.slice(0, 7);
        if (!sale.date.startsWith(curMonth)) return false;
      }

      // Filtro de método de pago
      if (filterPayment !== 'ALL' && sale.paymentMethod !== filterPayment) return false;

      // Filtro de estado
      if (filterStatus !== 'ALL' && sale.status !== filterStatus) return false;

      // Buscador
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesTicket = sale.ticketNumber.toLowerCase().includes(term);
        const matchesCustomer = sale.customerName?.toLowerCase().includes(term);
        const matchesNif = sale.customerNif?.toLowerCase().includes(term);
        return matchesTicket || !!matchesCustomer || !!matchesNif;
      }

      return true;
    });
  }, [sales, filterPeriod, filterPayment, filterStatus, searchTerm]);

  // Métricas agregadas
  const metrics = useMemo(() => {
    const completed = filteredSales.filter((s) => s.status === 'COMPLETADA');
    const totalBilled = completed.reduce((acc, s) => acc + s.total, 0);
    const totalVat = completed.reduce((acc, s) => acc + s.totalVat, 0);
    const count = completed.length;
    const averageTicket = count > 0 ? totalBilled / count : 0;

    return {
      totalBilled,
      totalVat,
      count,
      averageTicket
    };
  }, [filteredSales]);

  // Exportar ventas a CSV
  const handleExportCSV = () => {
    const headers = ['N_Ticket', 'Fecha', 'Cliente', 'NIF', 'MetodoPago', 'BaseImponible', 'IVA', 'Descuento', 'Total', 'Estado'];
    const rows = filteredSales.map((s) => [
      `"${s.ticketNumber}"`,
      `"${formatDate(s.date)}"`,
      `"${(s.customerName || 'Cliente mostrador').replace(/"/g, '""')}"`,
      `"${s.customerNif || ''}"`,
      `"${s.paymentMethod}"`,
      s.subtotal.toFixed(2),
      s.totalVat.toFixed(2),
      s.totalDiscount.toFixed(2),
      s.total.toFixed(2),
      `"${s.status}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Ventas_TattooShop_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTargetSale) return;
    if (!refundReason.trim()) {
      alert('Indica el motivo de la devolución.');
      return;
    }

    setIsRefunding(true);
    try {
      await refundSale(refundTargetSale.id, refundReason.trim());
      setRefundTargetSale(null);
      setRefundReason('');
    } catch (err: any) {
      alert(err.message || 'Error al procesar la devolución');
    } finally {
      setIsRefunding(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      
      {/* Cabecera */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <h1 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-purple-400" />
            <span>Historial de Tiques y Facturación</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Consulta ventas emitidas, reimprime tiques oficiales o gestiona devoluciones de material.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#111a33] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all shadow-sm"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Exportar Historial CSV</span>
        </button>
      </div>

      {/* Tarjetas Métricas de Facturación */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span>Facturación del Periodo</span>
          </div>
          <span className="text-xl font-bold font-mono text-emerald-400">
            {formatCurrency(metrics.totalBilled, settings.currency)}
          </span>
        </div>

        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <FileCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Tiques Completados</span>
          </div>
          <span className="text-xl font-bold font-mono text-slate-100">
            {metrics.count} ventas
          </span>
        </div>

        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>Tique Medio</span>
          </div>
          <span className="text-xl font-bold font-mono text-white">
            {formatCurrency(metrics.averageTicket, settings.currency)}
          </span>
        </div>

        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <Receipt className="w-3.5 h-3.5 text-purple-400" />
            <span>Total IVA Repercutido</span>
          </div>
          <span className="text-xl font-bold font-mono text-slate-300">
            {formatCurrency(metrics.totalVat, settings.currency)}
          </span>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        {/* Buscador */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por Nº de tique (ej: TPV-2026-00001), cliente o NIF..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Periodo */}
        <select
          value={filterPeriod}
          onChange={(e) => setFilterPeriod(e.target.value as any)}
          className="bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
        >
          <option value="ALL">Todo el Historial</option>
          <option value="TODAY">Solo Hoy</option>
          <option value="WEEK">Últimos 7 días</option>
          <option value="MONTH">Este Mes</option>
        </select>

        {/* Método de Pago */}
        <select
          value={filterPayment}
          onChange={(e) => setFilterPayment(e.target.value)}
          className="bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
        >
          <option value="ALL">Todos los Pagos</option>
          <option value="Efectivo">Efectivo</option>
          <option value="Tarjeta">Tarjeta</option>
          <option value="Bizum">Bizum</option>
          <option value="Combinado">Combinado</option>
        </select>

        {/* Estado */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
        >
          <option value="ALL">Todos los Estados</option>
          <option value="COMPLETADA">Completadas</option>
          <option value="DEVUELTA">Devueltas</option>
        </select>
      </div>

      {/* Tabla de Ventas */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#111a33] border-b border-indigo-950 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Nº Tique</th>
                <th className="py-3 px-3">Fecha y Hora</th>
                <th className="py-3 px-3">Cliente / NIF</th>
                <th className="py-3 px-3">Método Pago</th>
                <th className="py-3 px-3 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Total Cobrado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-500">
                    No se han encontrado tiques con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-zinc-900/50 transition-colors">
                    
                    {/* Tique */}
                    <td className="py-3 px-4 font-mono font-bold text-zinc-200">
                      {sale.ticketNumber}
                    </td>

                    {/* Fecha */}
                    <td className="py-3 px-3 text-zinc-400">
                      {formatDate(sale.date)}
                    </td>

                    {/* Cliente */}
                    <td className="py-3 px-3 text-zinc-300">
                      <div>{sale.customerName || 'Cliente mostrador'}</div>
                      {sale.customerNif && (
                        <div className="text-[10px] text-zinc-500 font-mono">{sale.customerNif}</div>
                      )}
                    </td>

                    {/* Método de Pago con Icono */}
                    <td className="py-3 px-3 text-zinc-300">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-[11px]">
                        {sale.paymentMethod === 'Efectivo' && <Coins className="w-3.5 h-3.5 text-amber-400" />}
                        {sale.paymentMethod === 'Tarjeta' && <CreditCard className="w-3.5 h-3.5 text-blue-400" />}
                        {sale.paymentMethod === 'Bizum' && <Smartphone className="w-3.5 h-3.5 text-emerald-400" />}
                        {sale.paymentMethod === 'Combinado' && <Split className="w-3.5 h-3.5 text-purple-400" />}
                        <span>{sale.paymentMethod}</span>
                      </div>
                    </td>

                    {/* Estado */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          sale.status === 'COMPLETADA'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-red-950 text-red-400 border border-red-800'
                        }`}
                      >
                        {sale.status}
                      </span>
                    </td>

                    {/* Total */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-white text-sm">
                      {formatCurrency(sale.total, settings.currency)}
                    </td>

                    {/* Acciones */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingSale(sale)}
                          className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
                          title="Ver / Reimprimir tique oficial"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {sale.status === 'COMPLETADA' && (
                          <button
                            onClick={() => setRefundTargetSale(sale)}
                            className="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Devolver venta (revertir stock y caja)"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL VER / REIMPRIMIR TIQUE */}
      {viewingSale && (
        <TicketModal
          sale={viewingSale}
          settings={settings}
          onClose={() => setViewingSale(null)}
          onRefund={(saleId) => {
            const s = sales.find((x) => x.id === saleId);
            if (s) {
              setViewingSale(null);
              setRefundTargetSale(s);
            }
          }}
        />
      )}

      {/* MODAL DEVOLUCIÓN DE VENTA */}
      {refundTargetSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
          <div className="bg-[#181a1f] border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-400">
              <RotateCcw className="w-5 h-5" />
              <h3 className="text-base font-bold text-zinc-100">Devolución / Rectificación</h3>
            </div>
            
            <div className="p-3 bg-amber-950/20 border border-amber-900/40 rounded-xl text-xs text-amber-300">
              <p className="font-semibold">Tique #{refundTargetSale.ticketNumber}</p>
              <p className="mt-1">
                Total a reembolsar: <strong className="font-mono text-white">{formatCurrency(refundTargetSale.total, settings.currency)}</strong>
              </p>
              <p className="mt-1 opacity-80">
                Al confirmar, se devolverá el stock de todos los artículos al almacén y se registrará la salida correspondiente en el arqueo de caja.
              </p>
            </div>

            <form onSubmit={handleConfirmRefund} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1 uppercase tracking-wide">
                  Motivo de la Devolución *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Material defectuoso, cambio por otro calibre, etc."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundTargetSale(null)}
                  className="w-1/3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isRefunding}
                  className="w-2/3 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold uppercase rounded-xl transition-all"
                >
                  {isRefunding ? 'Procesando...' : 'Confirmar Devolución'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default SalesHistory;
