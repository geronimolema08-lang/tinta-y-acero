import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/initialData';
import type { Product, ProductCategory } from '../types';
import { formatCurrency } from '../lib/utils';
import { ProductFormModal } from './ProductFormModal';
import { StockAdjustModal } from './StockAdjustModal';
import { 
  Plus, 
  Search, 
  Star, 
  Edit, 
  Trash2, 
  Download, 
  Upload, 
  SlidersHorizontal,
  Package
} from 'lucide-react';

export const Catalog: React.FC = () => {
  const { products, deleteProduct, toggleFavorite, importProductsCSV, settings } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Modales
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [stockAdjustProduct, setStockAdjustProduct] = useState<Product | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filtrado de productos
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

  // Exportar Catálogo a CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Nombre', 'SKU', 'CodigoBarras', 'Categoria', 'Marca', 'PrecioCoste', 'PVP', 'IVA', 'Stock', 'MinStock', 'Descripcion'];
    const rows = products.map((p) => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.sku}"`,
      `"${p.barcode}"`,
      `"${p.category}"`,
      `"${p.brand}"`,
      p.costPrice,
      p.price,
      p.vatRate,
      p.stock,
      p.minStock,
      `"${p.description.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Catalogo_TattooShop_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Importar Catálogo desde CSV
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length <= 1) {
        alert('El archivo CSV está vacío o solo contiene cabeceras.');
        return;
      }

      const imported: Partial<Product>[] = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p) => p.replace(/^"|"$/g, '').trim());
        if (parts.length >= 2) {
          imported.push({
            name: parts[1] || parts[0],
            sku: parts[2] || `SKU-${Date.now()}-${i}`,
            barcode: parts[3] || '',
            category: (parts[4] as ProductCategory) || 'Accesorios',
            brand: parts[5] || '',
            costPrice: parseFloat(parts[6]) || 0,
            price: parseFloat(parts[7]) || 0,
            vatRate: parseFloat(parts[8]) || 21,
            stock: parseInt(parts[9], 10) || 0,
            minStock: parseInt(parts[10], 10) || 3,
            description: parts[11] || ''
          });
        }
      }

      if (imported.length > 0) {
        importProductsCSV(imported);
        alert(`Se han importado ${imported.length} productos con éxito.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDelete = (prod: Product) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar "${prod.name}" del catálogo?`)) {
      deleteProduct(prod.id);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      
      {/* Header y Acciones */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <h1 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <Package className="w-5 h-5 text-purple-400" />
            <span>Gestión de Catálogo de Productos</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Administra materiales, suministros para tatuar, agujas, tintas y accesorios.
          </p>
        </div>

        {/* Botones de acción */}
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#111a33] hover:bg-[#172347] text-slate-300 border border-indigo-950 rounded-xl text-xs font-semibold transition-all"
            title="Importar productos desde archivo CSV"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Importar CSV</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#111a33] hover:bg-[#172347] text-slate-300 border border-indigo-950 rounded-xl text-xs font-semibold transition-all"
            title="Exportar listado a CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exportar CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-900 to-purple-600 hover:from-blue-800 hover:to-purple-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-purple-950/40"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        {/* Input búsqueda */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nombre, SKU, código de barras o fabricante..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Selector de Categoría */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
        >
          <option value="TODAS">Todas las categorías ({products.length})</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {/* Solo Favoritos */}
        <button
          onClick={() => setOnlyFavorites(!onlyFavorites)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
            onlyFavorites
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-400 text-amber-400' : ''}`} />
          <span>Solo Favoritos</span>
        </button>
      </div>

      {/* Tabla de Productos */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#111a33] border-b border-indigo-950 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-3">SKU / EAN</th>
                <th className="py-3 px-3">Categoría</th>
                <th className="py-3 px-3 text-right">Coste</th>
                <th className="py-3 px-3 text-right">PVP con IVA</th>
                <th className="py-3 px-3 text-center">Stock</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-950/60">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No hay productos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const isOutOfStock = prod.stock <= 0;
                  const isLowStock = prod.stock > 0 && prod.stock <= prod.minStock;

                  return (
                    <tr
                      key={prod.id}
                      className="hover:bg-[#111a33]/60 transition-colors group"
                    >
                      {/* Imagen y Nombre */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => toggleFavorite(prod.id)}
                            className="text-slate-600 hover:text-amber-400 transition-colors"
                            title={prod.isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                prod.isFavorite ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                            />
                          </button>
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#0a1020] border border-indigo-950 shrink-0">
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
                          <div className="min-w-0 max-w-xs">
                            <span className="font-bold text-slate-100 block truncate group-hover:text-purple-400 transition-colors">
                              {prod.name}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {prod.brand || 'Genérico'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* SKU / EAN */}
                      <td className="py-3 px-3 font-mono text-slate-300">
                        <div>{prod.sku}</div>
                        {prod.barcode && (
                          <div className="text-[10px] text-slate-500">{prod.barcode}</div>
                        )}
                      </td>

                      {/* Categoría */}
                      <td className="py-3 px-3 text-slate-300">
                        <span className="bg-[#111a33] text-slate-300 border border-indigo-950 px-2 py-0.5 rounded-full text-[11px]">
                          {prod.category}
                        </span>
                      </td>

                      {/* Precio Coste */}
                      <td className="py-3 px-3 text-right font-mono text-zinc-400">
                        {formatCurrency(prod.costPrice, settings.currency)}
                      </td>

                      {/* PVP */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-white">
                        {formatCurrency(prod.price, settings.currency)}
                        <span className="text-[10px] text-zinc-500 block font-normal">
                          IVA {prod.vatRate}%
                        </span>
                      </td>

                      {/* Stock */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono font-bold text-[11px] ${
                            isOutOfStock
                              ? 'bg-red-950 text-red-400 border border-red-800'
                              : isLowStock
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          }`}
                        >
                          {prod.stock} uds
                        </span>
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setStockAdjustProduct(prod)}
                            className="p-1.5 text-zinc-400 hover:text-emerald-400 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Ajustar stock de este producto"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingProduct(prod)}
                            className="p-1.5 text-zinc-400 hover:text-blue-400 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Editar datos del producto"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(prod)}
                            className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Eliminar producto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL CREAR / EDITAR PRODUCTO */}
      {(showAddModal || editingProduct) && (
        <ProductFormModal
          productToEdit={editingProduct}
          onClose={() => {
            setShowAddModal(false);
            setEditingProduct(null);
          }}
        />
      )}

      {/* MODAL AJUSTE RÁPIDO DE STOCK */}
      {stockAdjustProduct && (
        <StockAdjustModal
          product={stockAdjustProduct}
          onClose={() => setStockAdjustProduct(null)}
        />
      )}

    </div>
  );
};

export default Catalog;
