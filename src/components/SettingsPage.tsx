import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import type { ShopSettings } from '../types';
import { 
  Settings, 
  Database, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Upload, 
  RefreshCw, 
  Copy, 
  Store,
  FileCode,
  ShieldCheck
} from 'lucide-react';

const SQL_SCHEMA_TEXT = `-- TATTOO SHOP TPV - SCRIPT DDL SUPABASE (POSTGRESQL)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT,
  category TEXT NOT NULL,
  brand TEXT,
  description TEXT,
  cost_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 21.00,
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 5,
  image_url TEXT,
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cash_registers (
  id TEXT PRIMARY KEY,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  initial_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  expected_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  counted_cash NUMERIC(10, 2),
  difference NUMERIC(10, 2),
  total_sales_cash NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_sales_card NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_sales_bizum NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_cash_in NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total_cash_out NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'OPEN',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cash_movements (
  id TEXT PRIMARY KEY,
  register_id TEXT REFERENCES cash_registers(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  reason TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  ticket_number TEXT UNIQUE NOT NULL,
  register_id TEXT REFERENCES cash_registers(id) ON DELETE SET NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  subtotal NUMERIC(10, 2) NOT NULL,
  total_vat NUMERIC(10, 2) NOT NULL,
  total_discount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  total NUMERIC(10, 2) NOT NULL,
  payment_method TEXT NOT NULL,
  payment_breakdown JSONB,
  amount_received NUMERIC(10, 2) NOT NULL,
  change_given NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'COMPLETADA',
  customer_name TEXT,
  customer_nif TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  vat_rate NUMERIC(5, 2) NOT NULL,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  subtotal NUMERIC(10, 2) NOT NULL,
  vat_amount NUMERIC(10, 2) NOT NULL,
  total NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  type TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  previous_stock INTEGER NOT NULL,
  new_stock INTEGER NOT NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reason TEXT NOT NULL,
  reference_ticket TEXT
);

CREATE TABLE IF NOT EXISTS shop_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  store_name TEXT NOT NULL,
  trade_name TEXT,
  cif_nif TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  ticket_footer_message TEXT,
  logo_url TEXT,
  default_vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 21.00,
  currency TEXT NOT NULL DEFAULT '€',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon all on products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on cash_registers" ON cash_registers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on cash_movements" ON cash_movements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on sales" ON sales FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on sale_items" ON sale_items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on stock_movements" ON stock_movements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon all on shop_settings" ON shop_settings FOR ALL USING (true) WITH CHECK (true);
`;

export const SettingsPage: React.FC = () => {
  const { 
    settings, 
    updateSettings, 
    syncStatus, 
    checkSupabaseConnection, 
    syncAllWithSupabase, 
    fetchFromSupabase,
    products,
    sales,
    stockMovements,
    cashRegisters,
    cashMovements
  } = useApp();

  const [formData, setFormData] = useState<ShopSettings>({ ...settings });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (field: keyof ShopSettings, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      // Guardar primero para probar con las credenciales introducidas
      await updateSettings(formData);
      const res = await checkSupabaseConnection();
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Error al conectar' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      const res = await syncAllWithSupabase();
      alert(res.message);
    } catch (err: any) {
      alert(`Error en la sincronización: ${err.message || err}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleFetchFromSupabase = async () => {
    if (window.confirm('¿Deseas descargar y reemplazar el catálogo con los datos guardados en Supabase?')) {
      const success = await fetchFromSupabase();
      if (success) {
        alert('Productos descargados y actualizados desde Supabase.');
      } else {
        alert('No se encontraron productos en Supabase o no hay conexión.');
      }
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SQL_SCHEMA_TEXT);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  // Descargar Copia de Seguridad JSON
  const handleDownloadBackup = () => {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings: formData,
      products,
      sales,
      stockMovements,
      cashRegisters,
      cashMovements
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Backup_TattooTPV_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Restaurar Copia de Seguridad JSON
  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.products && Array.isArray(json.products)) {
          if (window.confirm('¿Confirmas restaurar la copia de seguridad? Se reemplazarán los datos locales.')) {
            localStorage.setItem('tattoo_tpv_products', JSON.stringify(json.products));
            if (json.sales) localStorage.setItem('tattoo_tpv_sales', JSON.stringify(json.sales));
            if (json.stockMovements) localStorage.setItem('tattoo_tpv_stock_movements', JSON.stringify(json.stockMovements));
            if (json.cashRegisters) localStorage.setItem('tattoo_tpv_cash_registers', JSON.stringify(json.cashRegisters));
            if (json.cashMovements) localStorage.setItem('tattoo_tpv_cash_movements', JSON.stringify(json.cashMovements));
            if (json.settings) localStorage.setItem('tattoo_tpv_settings', JSON.stringify(json.settings));
            alert('Copia de seguridad restaurada correctamente. La página se recargará.');
            window.location.reload();
          }
        } else {
          alert('El archivo no contiene un formato de copia de seguridad válido.');
        }
      } catch {
        alert('Error al leer el archivo JSON de copia de seguridad.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      
      {/* Cabecera */}
      <div className="bg-[#0d1324] border border-indigo-950/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <h1 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <Settings className="w-5 h-5 text-purple-400" />
            <span>Configuración General y Supabase</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Ajusta los datos fiscales del estudio, el pie de tique de garantía y la sincronización con la nube.
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-xl animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Configuración guardada</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        
        {/* ========================================================
            SECCIÓN 1: CONEXIÓN CON SUPABASE
            ======================================================== */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-indigo-950">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-950/40 text-emerald-400 border border-emerald-800/40">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Base de Datos Supabase (PostgreSQL)</h3>
                <p className="text-xs text-slate-400">Sincronización en tiempo real de inventario, ventas y arqueo de caja</p>
              </div>
            </div>

            {/* Status indicator */}
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${syncStatus.connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-xs font-semibold text-slate-300">
                {syncStatus.connected ? 'Conectado a Supabase' : 'Modo Local / Sin Conexión'}
              </span>
            </div>
          </div>

          {/* Test result message */}
          {testResult && (
            <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              testResult.success
                ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                : 'bg-red-950/40 border-red-800 text-red-300'
            }`}>
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              )}
              <div>{testResult.message}</div>
            </div>
          )}

          {/* Inputs de credenciales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Supabase Project URL (o VITE_SUPABASE_URL)
              </label>
              <input
                type="text"
                placeholder="https://xyzcompany.supabase.co"
                value={formData.supabaseUrl || ''}
                onChange={(e) => handleInputChange('supabaseUrl', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Supabase Anon Key (o VITE_SUPABASE_ANON_KEY)
              </label>
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                value={formData.supabaseAnonKey || ''}
                onChange={(e) => handleInputChange('supabaseAnonKey', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Botones de acción de Supabase */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0a1020] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'Probando...' : 'Comprobar Conexión'}</span>
            </button>

            <button
              type="button"
              onClick={handleSyncAll}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isSyncing ? 'Sincronizando...' : 'Subir Todo a Supabase'}</span>
            </button>

            <button
              type="button"
              onClick={handleFetchFromSupabase}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0a1020] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar desde Supabase</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSqlModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0a1020] hover:bg-[#172347] text-slate-300 border border-indigo-950 rounded-xl text-xs font-semibold transition-all ml-auto"
            >
              <FileCode className="w-3.5 h-3.5 text-purple-400" />
              <span>Ver Script DDL SQL</span>
            </button>
          </div>
        </div>

        {/* ========================================================
            SECCIÓN 2: DATOS FISCALES DEL COMERCIO / ESTUDIO
            ======================================================== */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-950">
            <div className="p-2 rounded-xl bg-purple-950/60 text-purple-400 border border-purple-700/40">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Datos Fiscales del Comercio</h3>
              <p className="text-xs text-slate-400">Información legal que se imprimirá en todos los tiques emitidos</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Razón Social *
              </label>
              <input
                type="text"
                required
                value={formData.storeName}
                onChange={(e) => handleInputChange('storeName', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Nombre Comercial del Estudio
              </label>
              <input
                type="text"
                value={formData.tradeName}
                onChange={(e) => handleInputChange('tradeName', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                NIF / CIF Fiscal *
              </label>
              <input
                type="text"
                required
                value={formData.cifNif}
                onChange={(e) => handleInputChange('cifNif', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Teléfono de Contacto
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Dirección Fiscal
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Código Postal
              </label>
              <input
                type="text"
                value={formData.postalCode}
                onChange={(e) => handleInputChange('postalCode', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Ciudad / Población
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Email Comercial
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>
        </div>

        {/* ========================================================
            SECCIÓN 3: PIE DE TIQUE Y PARÁMETROS TPV
            ======================================================== */}
        <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-950">
            <div className="p-2 rounded-xl bg-amber-950/40 text-amber-400 border border-amber-800/40">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Parámetros del TPV y Garantías</h3>
              <p className="text-xs text-slate-400">Texto legal, condiciones de devolución y moneda de cobro</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Tipo de IVA Predeterminado (%)
              </label>
              <input
                type="number"
                value={formData.defaultVatRate}
                onChange={(e) => handleInputChange('defaultVatRate', parseFloat(e.target.value) || 21)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Símbolo de Moneda
              </label>
              <input
                type="text"
                value={formData.currency}
                onChange={(e) => handleInputChange('currency', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                Mensaje de Pie de Tique / Garantía Legal
              </label>
              <textarea
                rows={3}
                value={formData.ticketFooterMessage}
                onChange={(e) => handleInputChange('ticketFooterMessage', e.target.value)}
                className="w-full bg-[#0a1020] border border-indigo-900/60 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:via-indigo-600 hover:to-purple-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-950/50 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Configuración General</span>
            </button>
          </div>
        </div>

      </form>

      {/* ========================================================
          SECCIÓN 4: COPIAS DE SEGURIDAD (BACKUP / RESTORE)
          ======================================================== */}
      <div className="bg-[#111a33] border border-indigo-950/80 rounded-2xl p-6 shadow-xl space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-100">Copias de Seguridad del Sistema (Offline Backup)</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Exporta o restaura una copia íntegra de productos, ventas, movimientos y arqueos de caja en formato JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0a1020] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Descargar Copia de Seguridad JSON</span>
          </button>

          <input
            type="file"
            ref={backupInputRef}
            onChange={handleRestoreBackup}
            accept=".json"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0a1020] hover:bg-[#172347] text-slate-200 border border-indigo-950 rounded-xl text-xs font-semibold transition-all shadow-sm"
          >
            <Upload className="w-4 h-4 text-amber-400" />
            <span>Restaurar Copia de Seguridad desde Archivo</span>
          </button>
        </div>
      </div>

      {/* MODAL ESQUEMA SQL */}
      {showSqlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-[#111a33] border-b border-indigo-950 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-bold text-slate-100">Script SQL para Supabase (DDL)</h3>
              </div>
              <button
                onClick={() => setShowSqlModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-[#0a1020]"
              >
                Cerrar
              </button>
            </div>

            <div className="p-4 bg-[#080c1a]">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[11px] text-slate-400">
                  Copia y pega este script en el <strong>SQL Editor</strong> de tu proyecto Supabase:
                </span>
                <button
                  onClick={handleCopySql}
                  className="flex items-center gap-1 text-xs px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedSql ? '¡Copiado!' : 'Copiar SQL'}</span>
                </button>
              </div>

              <pre className="p-3 bg-[#0d1324] border border-indigo-950 rounded-xl text-[11px] font-mono text-slate-300 max-h-96 overflow-y-auto overflow-x-auto leading-relaxed">
                {SQL_SCHEMA_TEXT}
              </pre>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SettingsPage;
