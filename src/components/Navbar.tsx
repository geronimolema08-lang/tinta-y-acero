import React, { useState } from 'react';
import { 
  Boxes, 
  Receipt, 
  Settings, 
  ArrowLeftRight,
  ShoppingBag,
  Vault,
  Database,
  LayoutDashboard
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CashRegisterModal } from './CashRegisterModal';
import { formatCurrency } from '../lib/utils';

export type ActiveTab = 'tpv' | 'inventory' | 'catalog' | 'sales' | 'movements' | 'settings';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { cart, products, heldCarts, currentRegister, syncStatus, settings } = useApp();
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  const totalCartUnits = cart.reduce((acc, item) => acc + item.quantity, 0);
  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  return (
    <>
      <header className="bg-[#0d1324] border-b border-indigo-950/80 sticky top-0 z-40 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Identidad de marca */}
          <div 
            onClick={() => setActiveTab('tpv')}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
            <div className="h-11 w-11 rounded-xl overflow-hidden bg-[#080c1a] flex items-center justify-center shadow-lg shadow-purple-950/60 border border-purple-500/40 group-hover:scale-105 transition-transform shrink-0">
              <img
                src="/logo-tinta-y-acero.jpg"
                alt="Tinta y Acero Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-wider text-base text-slate-100 uppercase">
                  TINTA Y <span className="text-purple-400">ACERO</span>
                </span>
                <span className="text-[10px] bg-blue-950/90 text-purple-300 border border-purple-600/50 px-2 py-0.5 rounded-full font-semibold">
                  TPV PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">Tattoo Shop Point of Sale</p>
            </div>
          </div>

          {/* Navegación por pestañas */}
          <nav className="flex items-center gap-1.5 bg-[#111a33] p-1 rounded-xl border border-indigo-950/80 overflow-x-auto">
            <button
              onClick={() => setActiveTab('tpv')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all relative ${
                activeTab === 'tpv'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-indigo-950/60'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Terminal TPV</span>
              {totalCartUnits > 0 && (
                <span className="bg-white text-purple-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full ml-1">
                  {totalCartUnits}
                </span>
              )}
              {heldCarts.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse absolute top-1 right-1" title="Ventas en espera" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'inventory'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-indigo-950/60'
              }`}
            >
              <Boxes className="w-4 h-4" />
              <span>Almacén e Inventario</span>
              {lowStockCount > 0 && (
                <span className="bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-bold px-1.5 rounded-full">
                  {lowStockCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('catalog')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'catalog'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-indigo-950/60'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Gestión Catálogo</span>
            </button>

            <button
              onClick={() => setActiveTab('sales')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'sales'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-indigo-950/60'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Historial Tiques</span>
            </button>

            <button
              onClick={() => setActiveTab('movements')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'movements'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-indigo-950/60'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Movimientos</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'settings'
                  ? 'bg-gradient-to-r from-blue-900 to-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-indigo-950/60'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Configuración</span>
            </button>
          </nav>

          {/* Quick status bar: Caja y Supabase */}
          <div className="hidden lg:flex items-center gap-2.5">
            {/* Botón rápido de arqueo de caja */}
            <button
              onClick={() => setShowRegisterModal(true)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                currentRegister
                  ? 'bg-[#111a33] border-indigo-950/80 hover:border-purple-500/50 text-slate-200'
                  : 'bg-red-950/30 border-red-800/50 text-red-300'
              }`}
              title="Click para ver arqueo o cerrar caja"
            >
              <Vault className={`w-3.5 h-3.5 ${currentRegister ? 'text-emerald-400' : 'text-red-400'}`} />
              <span className="font-mono font-bold">
                {currentRegister ? formatCurrency(currentRegister.expectedCash, settings.currency) : 'Caja Cerrada'}
              </span>
            </button>

            {/* Estado Supabase */}
            <div 
              onClick={() => setActiveTab('settings')}
              className="flex items-center gap-2 bg-[#111a33] px-3 py-1.5 rounded-xl border border-indigo-950/80 text-xs cursor-pointer hover:border-purple-500/50 transition-colors"
              title={syncStatus.connected ? 'Conexión con Supabase activa' : 'Modo local (configura Supabase en Ajustes)'}
            >
              <Database className={`w-3.5 h-3.5 ${syncStatus.connected ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className={`w-2 h-2 rounded-full ${syncStatus.connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-slate-300 font-mono text-[11px]">
                {syncStatus.connected ? 'Supabase' : 'Offline'}
              </span>
            </div>
          </div>

        </div>
      </header>

      {/* Modal de Caja desde la cabecera */}
      {showRegisterModal && (
        <CashRegisterModal onClose={() => setShowRegisterModal(false)} />
      )}
    </>
  );
};
