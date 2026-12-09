import React, { useState } from 'react';
import type { Product, ProductCategory } from '../types';
import { CATEGORIES } from '../data/initialData';
import { useApp } from '../context/AppContext';
import { X, Sparkles, Check, AlertCircle } from 'lucide-react';

interface ProductFormModalProps {
  productToEdit?: Product | null;
  onClose: () => void;
}

const PRESET_IMAGES = [
  { label: 'Cheyenne Hawk Pen', url: '/products/prod-1-cheyenne-hawk-pen.jpg' },
  { label: 'Bishop Power Wand', url: '/products/prod-2-bishop-power-wand.jpg' },
  { label: 'Cartuchos Kwadron', url: '/products/prod-3-kwadron-cartridges.jpg' },
  { label: 'Cartuchos Cheyenne', url: '/products/prod-4-cheyenne-safety-cartridges.jpg' },
  { label: 'Tinta Dynamic Black', url: '/products/prod-5-dynamic-black-ink.jpg' },
  { label: 'Set Tintas Intenze', url: '/products/prod-6-intenze-color-ink-set.jpg' },
  { label: 'Termocopiadora Ozer', url: '/products/prod-7-ozer-thermal-printer.jpg' },
  { label: 'Papel Transfer Spirit', url: '/products/prod-8-spirit-thermal-paper.jpg' },
  { label: 'Fuente Critical Atom', url: '/products/prod-9-critical-atom-xr.jpg' },
  { label: 'Dermalize Pro Film', url: '/products/prod-10-dermalize-pro.jpg' },
  { label: 'Jabón Green Soap', url: '/products/prod-11-green-soap.jpg' },
  { label: 'Camilla Tattoo 360', url: '/products/prod-12-tattoo-hydraulic-bed.jpg' },
  { label: 'Guantes Nitrilo Negro', url: '/products/prod-13-unigloves-black-nitrile.jpg' },
  { label: 'Agujas Piercing 14G', url: '/products/prod-14-piercing-needles-catheter.jpg' },
  { label: 'Dermógrafo PMU', url: '/products/prod-15-biomaser-pmu-machine.jpg' },
  { label: 'Clip Cord RCA', url: '/products/prod-16-clip-cord-rca.jpg' }
];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({ productToEdit, onClose }) => {
  const { addProduct, updateProduct, settings } = useApp();

  const [name, setName] = useState(productToEdit?.name || '');
  const [sku, setSku] = useState(productToEdit?.sku || '');
  const [barcode, setBarcode] = useState(productToEdit?.barcode || '');
  const [category, setCategory] = useState<ProductCategory>(productToEdit?.category || 'Máquinas de tatuar');
  const [brand, setBrand] = useState(productToEdit?.brand || '');
  const [description, setDescription] = useState(productToEdit?.description || '');
  const [costPrice, setCostPrice] = useState(productToEdit?.costPrice?.toString() || '0.00');
  const [price, setPrice] = useState(productToEdit?.price?.toString() || '0.00');
  const [vatRate, setVatRate] = useState(productToEdit?.vatRate?.toString() || (settings.defaultVatRate || 21).toString());
  const [stock, setStock] = useState(productToEdit?.stock?.toString() || '0');
  const [minStock, setMinStock] = useState(productToEdit?.minStock?.toString() || '3');
  const [imageUrl, setImageUrl] = useState(
    productToEdit?.imageUrl || PRESET_IMAGES[0].url
  );
  const [isFavorite, setIsFavorite] = useState(productToEdit?.isFavorite || false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Generador de SKU aleatorio
  const handleGenerateSku = () => {
    const prefix = category.substring(0, 3).toUpperCase().replace(/\s/g, 'X');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    setSku(`${prefix}-${randomNum}`);
  };

  // Generador de código de barras
  const handleGenerateBarcode = () => {
    const code = `843${Math.floor(100000000 + Math.random() * 900000000)}`;
    setBarcode(code);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsedCost = parseFloat(costPrice);
    const parsedPrice = parseFloat(price);
    const parsedVat = parseFloat(vatRate);
    const parsedStock = parseInt(stock, 10);
    const parsedMinStock = parseInt(minStock, 10);

    if (!name.trim()) {
      setErrorMessage('El nombre del producto es obligatorio.');
      return;
    }
    if (!sku.trim()) {
      setErrorMessage('El código SKU es obligatorio.');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMessage('Introduce un precio de venta válido.');
      return;
    }
    if (isNaN(parsedStock) || parsedStock < 0) {
      setErrorMessage('Introduce un stock inicial válido.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        sku: sku.trim(),
        barcode: barcode.trim() || sku.trim(),
        category,
        brand: brand.trim(),
        description: description.trim(),
        costPrice: isNaN(parsedCost) ? 0 : parsedCost,
        price: parsedPrice,
        vatRate: isNaN(parsedVat) ? 21 : parsedVat,
        stock: parsedStock,
        minStock: isNaN(parsedMinStock) ? 3 : parsedMinStock,
        imageUrl: imageUrl.trim() || PRESET_IMAGES[0].url,
        isFavorite
      };

      if (productToEdit) {
        await updateProduct({ ...payload, id: productToEdit.id });
      } else {
        await addProduct(payload);
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar el producto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-150 my-6">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#111a33] border-b border-indigo-950 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              {productToEdit ? 'Editar Producto / Suministro' : 'Nuevo Producto en Catálogo'}
            </h2>
            <p className="text-xs text-slate-400">
              {productToEdit ? 'Modifica los datos y precios del artículo' : 'Introduce los datos del nuevo material para venta y stock'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-indigo-950 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          
          {errorMessage && (
            <div className="p-3 bg-red-950/40 border border-red-800/60 rounded-xl text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Nombre y Marca */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Nombre del Producto *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Máquina Rotativa Bishop Power Wand"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Marca / Fabricante
              </label>
              <input
                type="text"
                placeholder="Ej: Bishop Rotary"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* SKU, Barcode y Categoría */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
                  Código SKU *
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSku}
                  className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-0.5"
                >
                  <Sparkles className="w-3 h-3" /> Auto
                </button>
              </div>
              <input
                type="text"
                required
                placeholder="SKU-0001"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500 uppercase"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
                  Código de Barras / EAN
                </label>
                <button
                  type="button"
                  onClick={handleGenerateBarcode}
                  className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-0.5"
                >
                  <Sparkles className="w-3 h-3" /> Generar
                </button>
              </div>
              <input
                type="text"
                placeholder="84351234..."
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Categoría *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Precios e IVA */}
          <div className="p-3.5 bg-[#111a33]/70 border border-indigo-950 rounded-xl">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide mb-3">
              Estructura de Precios e Impuestos
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Precio de Compra / Coste ({settings.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  PVP Venta con IVA ({settings.currency}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-[#0a1020] border border-purple-700/70 rounded-xl px-3 py-2 text-base font-mono font-bold text-purple-400 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Tipo de IVA (%)
                </label>
                <select
                  value={vatRate}
                  onChange={(e) => setVatRate(e.target.value)}
                  className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-purple-500"
                >
                  <option value="21">21% (General)</option>
                  <option value="10">10% (Reducido)</option>
                  <option value="4">4% (Superreducido)</option>
                  <option value="0">0% (Exento)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Stock y Stock Mínimo */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Stock Inicial en Almacén (uds) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Alerta de Stock Mínimo (uds) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-sm font-mono text-slate-300 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Imagen de producto */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
              URL de Imagen del Producto
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
              {imageUrl && (
                <div className="w-9 h-9 rounded-lg overflow-hidden border border-indigo-900 shrink-0">
                  <img src={imageUrl} alt="preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Presets rápidos de fotos */}
            <div className="mt-2">
              <span className="text-[10px] text-slate-500 block mb-1">O selecciona una imagen rápida:</span>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {PRESET_IMAGES.map((img) => (
                  <button
                    key={img.label}
                    type="button"
                    onClick={() => setImageUrl(img.url)}
                    className={`text-[10px] px-2 py-1 rounded-lg border whitespace-nowrap transition-colors ${
                      imageUrl === img.url
                        ? 'bg-purple-600/30 border-purple-500 text-white'
                        : 'bg-[#0a1020] border-indigo-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {img.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
              Descripción o Especificaciones
            </label>
            <textarea
              rows={2}
              placeholder="Detalles técnicos, calibre, medidas, compatibilidad..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Favorito Checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="fav-check"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="rounded border-indigo-900 bg-[#0a1020] text-purple-600 focus:ring-0 focus:ring-offset-0 w-4 h-4 cursor-pointer"
            />
            <label htmlFor="fav-check" className="text-xs text-slate-300 cursor-pointer select-none">
              Marcar como producto habitual o favorito (acceso rápido en TPV)
            </label>
          </div>

          {/* Botones de acción */}
          <div className="flex gap-3 pt-3 border-t border-indigo-950">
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
              className="w-2/3 py-2.5 bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:to-purple-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-950/50"
            >
              <Check className="w-4 h-4" />
              <span>{loading ? 'Guardando...' : productToEdit ? 'Guardar Cambios' : 'Crear Producto'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
