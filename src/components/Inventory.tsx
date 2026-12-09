import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/initialData';
import type { Product } from '../types';
import { formatCurrency } from '../lib/utils';
import { StockAdjustModal } from './StockAdjustModal';
import { 
  Boxes, 
  AlertTriangle, 
  XCircle, 
  TrendingUp, 
  DollarSign, 
  Search, 
  SlidersHorizontal,
  Download,
  PackageCheck
} from 'lucide-react';

export const Inventory: React.FC = () => {
  const { products, settings } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);

  // Cálculos de métricas de almacén
  const metrics = useMemo(() => {
    let totalUnits = 0;
    let totalCostValue = 0;
    let totalRetailValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach((p) => {
      totalUnits += p.stock;
      totalCostValue += p.costPrice * p.stock;
      totalRetailValue += p.price * p.stock;

      if (p.stock <= 0) {
        outOfStockCount++;
      } else if (p.stock <= p.minStock) {
        lowStockCount++;
      }
    });

    const potentialMargin = totalRetailValue - totalCostValue;
    const marginPercent = totalRetailValue > 0 ? (potentialMargin / totalRetailValue) * 100 : 0;

    return {
      totalUnits,
      totalCostValue,
      totalRetailValue,
      potentialMargin,
      marginPercent,
      lowStockCount,
      outOfStockCount
    };
  }, [products]);

  // Filtrado de la tabla
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filterMode === 'LOW' && (p.stock > p.minStock || p.stock === 0)) return false;
      if (filterMode === 'OUT' && p.stock > 0) return false;
      if (selectedCategory !== 'TODAS' && p.category !== selectedCategory) return false;
      if (searchTerm.trim()) {
        const t = searchTerm.toLowerCase();
        return (
          p.name.toLowerCase().includes(t) ||
          p.sku.toLowerCase().includes(t) ||
          p.brand.toLowerCase().includes(t)
        );
      }
      return true;
    });
  }, [products, filterMode, selectedCategory, searchTerm]);

  // Exportar informe de reposición de stock
  const handleExportRestockList = () => {
    const needRestock = products.filter((p) => p.stock <= p.minStock);
    if (needRestock.length === 0) {
      alert('¡Todo el inventario está por encima del stock mínimo! No se requiere reposición.');
      return;
    }

    const headers = ['SKU', 'Producto', 'Categoria', 'StockActual', 'StockMinimo', 'UnidadesAReponer'];
    const rows = needRestock.map((p) => [
      `"${p.sku}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.category}"`,
      p.stock,
      p.minStock,
      Math.max(1, p.minStock * 2 - p.stock)
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Pedido_Reposicion_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      
      {/* Cabecera */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <h1 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <Boxes className="w-5 h-5 text-purple-400" />
            <span>Almacén, Stock y Valoración Económica</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Supervisa el inventario inmovilizado, márgenes de beneficio y necesidades de reposición.
          </p>
        </div>

        <button
          onClick={handleExportRestockList}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#111a33] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all shadow-sm"
        >
          <Download className="w-4 h-4 text-amber-400" />
          <span>Exportar Pedido de Reposición</span>
        </button>
      </div>

      {/* Grid de Métricas Financieras y de Almacén */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Coste inmovilizado */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <DollarSign className="w-3.5 h-3.5 text-blue-400" />
            <span>Valor a Coste</span>
          </div>
          <span className="text-base font-bold font-mono text-slate-100">
            {formatCurrency(metrics.totalCostValue, settings.currency)}
          </span>
        </div>

        {/* Valor PVP */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Valor de Venta</span>
          </div>
          <span className="text-base font-bold font-mono text-emerald-400">
            {formatCurrency(metrics.totalRetailValue, settings.currency)}
          </span>
        </div>

        {/* Margen */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
            <span>Margen Potencial</span>
          </div>
          <span className="text-base font-bold font-mono text-white">
            {metrics.marginPercent.toFixed(1)}%
          </span>
        </div>

        {/* Total unidades */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <PackageCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>Unidades Físicas</span>
          </div>
          <span className="text-base font-bold font-mono text-slate-100">
            {metrics.totalUnits} uds
          </span>
        </div>

        {/* Stock Bajo */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Bajo Mínimo</span>
          </div>
          <span className="text-base font-bold font-mono text-amber-400">
            {metrics.lowStockCount} refs
          </span>
        </div>

        {/* Agotados */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
            <XCircle className="w-3.5 h-3.5 text-red-400" />
            <span>Agotados</span>
          </div>
          <span className="text-base font-bold font-mono text-red-400">
            {metrics.outOfStockCount} refs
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
            placeholder="Buscar por artículo o referencia SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Filtros de estado */}
        <div className="flex items-center gap-1.5 bg-[#0a1020] p-1 rounded-xl border border-indigo-950">
          <button
            onClick={() => setFilterMode('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterMode === 'ALL'
                ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Todos ({products.length})
          </button>
          <button
            onClick={() => setFilterMode('LOW')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterMode === 'LOW'
                ? 'bg-amber-600 text-white'
                : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            Bajo Mínimo ({metrics.lowStockCount})
          </button>
          <button
            onClick={() => setFilterMode('OUT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterMode === 'OUT'
                ? 'bg-purple-700 text-white'
                : 'text-slate-400 hover:text-purple-300'
            }`}
          >
            Agotados ({metrics.outOfStockCount})
          </button>
        </div>

        {/* Categoría */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
        >
          <option value="TODAS">Todas las categorías</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Tabla de Existencias */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#16181d] border-b border-zinc-800 text-zinc-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Artículo</th>
                <th className="py-3 px-3">SKU</th>
                <th className="py-3 px-3">Categoría</th>
                <th className="py-3 px-3 text-right">Coste / PVP</th>
                <th className="py-3 px-4 text-center">Nivel de Stock / Mínimo</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    No hay productos con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const isOutOfStock = prod.stock <= 0;
                  const isLowStock = prod.stock > 0 && prod.stock <= prod.minStock;
                  const stockRatio = prod.minStock > 0 ? Math.min(100, (prod.stock / (prod.minStock * 2)) * 100) : 100;

                  return (
                    <tr key={prod.id} className="hover:bg-zinc-900/50 transition-colors">
                      {/* Imagen y Nombre */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 shrink-0">
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  '/products/prod-1-cheyenne-hawk-pen.jpg';
                              }}
                            />
                          </div>
                          <div>
                            <span className="font-bold text-zinc-100 block">{prod.name}</span>
                            <span className="text-[11px] text-zinc-400">{prod.brand}</span>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="py-3 px-3 font-mono text-zinc-300">{prod.sku}</td>

                      {/* Categoría */}
                      <td className="py-3 px-3 text-zinc-400">{prod.category}</td>

                      {/* Coste / PVP */}
                      <td className="py-3 px-3 text-right font-mono">
                        <div className="text-zinc-400 text-[11px]">
                          Coste: {formatCurrency(prod.costPrice, settings.currency)}
                        </div>
                        <div className="text-white font-bold">
                          PVP: {formatCurrency(prod.price, settings.currency)}
                        </div>
                      </td>

                      {/* Nivel de Stock con barra visual */}
                      <td className="py-3 px-4">
                        <div className="max-w-xs mx-auto">
                          <div className="flex justify-between items-center text-[11px] mb-1">
                            <span className="font-mono font-bold text-white">
                              {prod.stock} uds
                            </span>
                            <span className="text-zinc-500">
                              Mínimo: {prod.minStock}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOutOfStock
                                  ? 'bg-red-500'
                                  : isLowStock
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(5, stockRatio)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Botón Ajustar */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setAdjustingProduct(prod)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 rounded-lg text-xs font-semibold transition-all active:scale-95"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Ajustar</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL AJUSTE DE STOCK */}
      {adjustingProduct && (
        <StockAdjustModal
          product={adjustingProduct}
          onClose={() => setAdjustingProduct(null)}
        />
      )}

    </div>
  );
};

export default Inventory;
