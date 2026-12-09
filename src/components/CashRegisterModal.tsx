import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDate } from '../lib/utils';
import { 
  Vault, 
  X, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  CheckCircle2, 
  AlertTriangle, 
  History,
  Coins,
  Receipt,
  CreditCard,
  Smartphone
} from 'lucide-react';

interface CashRegisterModalProps {
  onClose: () => void;
}

export const CashRegisterModal: React.FC<CashRegisterModalProps> = ({ onClose }) => {
  const { 
    currentRegister, 
    cashRegisters, 
    cashMovements, 
    openCashRegister, 
    closeCashRegister, 
    addCashMovement,
    settings 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'status' | 'movement' | 'close' | 'history'>('status');

  // Estado para apertura de caja si estuviese cerrada
  const [initialCashInput, setInitialCashInput] = useState<string>('150.00');
  const [openNotes, setOpenNotes] = useState<string>('Apertura de turno');

  // Estado para movimiento manual
  const [movementType, setMovementType] = useState<'ENTRY' | 'WITHDRAWAL'>('ENTRY');
  const [movementAmount, setMovementAmount] = useState<string>('');
  const [movementReason, setMovementReason] = useState<string>('');
  const [movementSuccess, setMovementSuccess] = useState<string | null>(null);

  // Estado para cierre de caja
  const [countedCashInput, setCountedCashInput] = useState<string>(
    currentRegister ? currentRegister.expectedCash.toFixed(2) : '0.00'
  );
  const [closeNotes, setCloseNotes] = useState<string>('');
  const [isClosing, setIsClosing] = useState<boolean>(false);

  // Cálculos de cierre
  const countedCash = parseFloat(countedCashInput) || 0;
  const expectedCash = currentRegister ? currentRegister.expectedCash : 0;
  const cashDifference = countedCash - expectedCash;

  const handleOpenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(initialCashInput);
    if (isNaN(amount) || amount < 0) {
      alert('Introduce un importe inicial válido.');
      return;
    }
    await openCashRegister(amount, openNotes);
    setActiveTab('status');
  };

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(movementAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Introduce un importe superior a 0.');
      return;
    }
    if (!movementReason.trim()) {
      alert('Indica el motivo del movimiento.');
      return;
    }

    try {
      await addCashMovement(movementType, amount, movementReason.trim());
      setMovementAmount('');
      setMovementReason('');
      setMovementSuccess(
        movementType === 'ENTRY'
          ? `Ingreso de ${formatCurrency(amount, settings.currency)} registrado con éxito.`
          : `Retirada de ${formatCurrency(amount, settings.currency)} registrada con éxito.`
      );
      setTimeout(() => setMovementSuccess(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Error al registrar movimiento');
    }
  };

  const handleConfirmClose = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsClosing(true);
    try {
      await closeCashRegister(countedCash, closeNotes.trim());
      setActiveTab('history');
    } catch (err: any) {
      alert(err.message || 'Error al cerrar caja');
    } finally {
      setIsClosing(false);
    }
  };

  const currentMovements = currentRegister 
    ? cashMovements.filter((m) => m.registerId === currentRegister.id)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#111a33] border-b border-indigo-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              currentRegister 
                ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/50' 
                : 'bg-red-950/40 text-red-400 border-red-800/50'
            }`}>
              <Vault className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-100">Control de Caja y Arqueo</h2>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  currentRegister 
                    ? 'bg-emerald-950/60 text-emerald-400 border-emerald-700/50' 
                    : 'bg-red-950/60 text-red-400 border-red-700/50'
                }`}>
                  {currentRegister ? 'TURNO ABIERTO' : 'CAJA CERRADA'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {currentRegister 
                  ? `Abierta el ${formatDate(currentRegister.openedAt)}`
                  : 'No hay turno activo. Abre la caja para comenzar a operar.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-indigo-950 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-indigo-950 bg-[#0f172a] px-6">
          <button
            onClick={() => setActiveTab('status')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'status'
                ? 'border-purple-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Estado del Turno
          </button>
          {currentRegister && (
            <>
              <button
                onClick={() => setActiveTab('movement')}
                className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
                  activeTab === 'movement'
                    ? 'border-purple-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Entrada / Retirada
              </button>
              <button
                onClick={() => {
                  setCountedCashInput(currentRegister.expectedCash.toFixed(2));
                  setActiveTab('close');
                }}
                className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
                  activeTab === 'close'
                    ? 'border-purple-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Cerrar Caja / Arqueo
              </button>
            </>
          )}
          <button
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'history'
                ? 'border-purple-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Historial de Cierres
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          
          {/* TAB 1: STATUS / APERTURA */}
          {activeTab === 'status' && (
            <div>
              {currentRegister ? (
                <div className="space-y-5">
                  {/* Total in Drawer Banner */}
                  <div className="bg-gradient-to-r from-blue-950/90 to-[#162040] border border-purple-700/40 rounded-xl p-5 flex items-center justify-between">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-slate-300 font-semibold block mb-1">
                        Efectivo Teórico en Cajón
                      </span>
                      <span className="text-3xl font-black font-mono text-emerald-400">
                        {formatCurrency(currentRegister.expectedCash, settings.currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Fondo inicial</span>
                      <span className="font-mono text-sm text-slate-300 font-medium">
                        {formatCurrency(currentRegister.initialCash, settings.currency)}
                      </span>
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-[#111a33] border border-indigo-950 rounded-xl p-3.5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                        <Coins className="w-3.5 h-3.5 text-amber-400" />
                        <span>Ventas Efectivo</span>
                      </div>
                      <span className="text-lg font-bold font-mono text-slate-100">
                        {formatCurrency(currentRegister.totalSalesCash, settings.currency)}
                      </span>
                    </div>

                    <div className="bg-[#111a33] border border-indigo-950 rounded-xl p-3.5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                        <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                        <span>Ventas Tarjeta</span>
                      </div>
                      <span className="text-lg font-bold font-mono text-slate-100">
                        {formatCurrency(currentRegister.totalSalesCard, settings.currency)}
                      </span>
                    </div>

                    <div className="bg-[#111a33] border border-indigo-950 rounded-xl p-3.5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Ventas Bizum</span>
                      </div>
                      <span className="text-lg font-bold font-mono text-slate-100">
                        {formatCurrency(currentRegister.totalSalesBizum, settings.currency)}
                      </span>
                    </div>

                    <div className="bg-[#111a33] border border-indigo-950 rounded-xl p-3.5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                        <Receipt className="w-3.5 h-3.5 text-purple-400" />
                        <span>Total Turno</span>
                      </div>
                      <span className="text-lg font-bold font-mono text-white">
                        {formatCurrency(
                          currentRegister.totalSalesCash + 
                          currentRegister.totalSalesCard + 
                          currentRegister.totalSalesBizum, 
                          settings.currency
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Cash movements during current shift */}
                  <div className="bg-[#111a33]/60 border border-indigo-950 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                        Movimientos de Efectivo del Turno ({currentMovements.length})
                      </h4>
                      <button
                        onClick={() => setActiveTab('movement')}
                        className="text-xs text-purple-400 hover:text-purple-300 font-medium"
                      >
                        + Nuevo movimiento
                      </button>
                    </div>

                    {currentMovements.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-3 text-center">
                        No se han registrado entradas ni retiradas manuales en este turno.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {currentMovements.map((m) => (
                          <div 
                            key={m.id}
                            className="flex items-center justify-between text-xs py-1.5 px-3 bg-zinc-900/80 rounded-lg border border-zinc-800"
                          >
                            <div className="flex items-center gap-2">
                              {m.type === 'ENTRY' ? (
                                <ArrowDownCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <ArrowUpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                              )}
                              <div>
                                <span className="font-semibold text-zinc-200">{m.reason}</span>
                                <span className="text-[10px] text-zinc-500 block">{formatDate(m.date)}</span>
                              </div>
                            </div>
                            <span className={`font-mono font-bold ${
                              m.type === 'ENTRY' ? 'text-emerald-400' : 'text-amber-400'
                            }`}>
                              {m.type === 'ENTRY' ? '+' : '-'}{formatCurrency(m.amount, settings.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Formulario de Apertura de Caja */
                <form onSubmit={handleOpenRegister} className="space-y-5">
                  <div className="p-4 bg-amber-950/20 border border-amber-800/50 rounded-xl text-xs text-amber-300 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                    <div>
                      <p className="font-semibold">La caja está actualmente cerrada.</p>
                      <p className="text-amber-400/80 mt-1">
                        Para registrar ventas y cobrar en el terminal TPV, indica el importe de cambio inicial para abrir el turno.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5 uppercase tracking-wide">
                      Fondo de Cambio Inicial ({settings.currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={initialCashInput}
                      onChange={(e) => setInitialCashInput(e.target.value)}
                      className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-4 py-3 text-lg font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">
                      Observaciones / Responsable
                    </label>
                    <input
                      type="text"
                      value={openNotes}
                      onChange={(e) => setOpenNotes(e.target.value)}
                      className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-purple-950/50 transition-all text-sm uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Abrir Turno de Caja</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: MANUAL ENTRY / WITHDRAWAL */}
          {activeTab === 'movement' && currentRegister && (
            <form onSubmit={handleAddMovement} className="space-y-4">
              {movementSuccess && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{movementSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase tracking-wide">
                  Tipo de Movimiento
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMovementType('ENTRY')}
                    className={`py-3 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                      movementType === 'ENTRY'
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-950/40'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    <ArrowDownCircle className="w-4 h-4 text-emerald-400" />
                    <span>Ingreso de Efectivo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('WITHDRAWAL')}
                    className={`py-3 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                      movementType === 'WITHDRAWAL'
                        ? 'bg-amber-600/20 border-amber-500 text-amber-300 shadow-md shadow-amber-950/40'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4 text-amber-400" />
                    <span>Retirada de Efectivo</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1 uppercase tracking-wide">
                  Importe ({settings.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={movementAmount}
                  onChange={(e) => setMovementAmount(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1 uppercase tracking-wide">
                  Motivo o Justificación
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Pago mensajería, anticipo cambio, etc."
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-blue-900 to-purple-600 hover:from-blue-800 hover:to-purple-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all"
                >
                  Registrar Movimiento en Caja
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: CLOSE REGISTER & ARQUEO */}
          {activeTab === 'close' && currentRegister && (
            <form onSubmit={handleConfirmClose} className="space-y-4">
              <div className="bg-[#111a33] border border-indigo-950 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Efectivo Teórico Esperado:</span>
                  <span className="font-mono font-bold text-slate-200">
                    {formatCurrency(expectedCash, settings.currency)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Total Ventas Tarjeta (datafono):</span>
                  <span className="font-mono text-slate-300">
                    {formatCurrency(currentRegister.totalSalesCard, settings.currency)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Total Ventas Bizum:</span>
                  <span className="font-mono text-slate-300">
                    {formatCurrency(currentRegister.totalSalesBizum, settings.currency)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                  Efectivo Real Contado en Cajón ({settings.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={countedCashInput}
                  onChange={(e) => setCountedCashInput(e.target.value)}
                  className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-4 py-3 text-2xl font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Difference Badge */}
              <div className={`p-4 rounded-xl border flex items-center justify-between ${
                Math.abs(cashDifference) < 0.01
                  ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                  : cashDifference > 0
                  ? 'bg-blue-950/30 border-blue-800/50 text-blue-300'
                  : 'bg-red-950/30 border-red-800/50 text-red-300'
              }`}>
                <div>
                  <span className="text-xs uppercase tracking-wide font-semibold block">
                    {Math.abs(cashDifference) < 0.01
                      ? 'Arqueo Cuadrado Exacto'
                      : cashDifference > 0
                      ? 'Sobrante en Cajón'
                      : 'Faltante (Descuadre Negativo)'}
                  </span>
                  <span className="text-[11px] opacity-80">
                    {Math.abs(cashDifference) < 0.01 
                      ? 'El dinero en cajón coincide con las ventas y movimientos.'
                      : `Diferencia de ${formatCurrency(Math.abs(cashDifference), settings.currency)}.`}
                  </span>
                </div>
                <span className="text-xl font-mono font-bold">
                  {cashDifference > 0 ? '+' : ''}{formatCurrency(cashDifference, settings.currency)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wide">
                  Observaciones de Cierre (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Cierre de jornada tarde, todo conforme."
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  className="w-full bg-[#0a1020] border border-indigo-900 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <button
                type="submit"
                disabled={isClosing}
                className="w-full py-3.5 bg-gradient-to-r from-blue-900 via-indigo-700 to-purple-600 hover:from-blue-800 hover:to-purple-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-950/50"
              >
                {isClosing ? 'Cerrando turno...' : 'Confirmar Cierre de Caja y Guardar Arqueo'}
              </button>
            </form>
          )}

          {/* TAB 4: HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              {cashRegisters.filter((r) => r.status === 'CLOSED').length === 0 ? (
                <div className="text-center py-8 text-zinc-500 text-xs">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No hay cierres de caja registrados en el historial todavía.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {cashRegisters
                    .filter((r) => r.status === 'CLOSED')
                    .map((reg) => (
                      <div
                        key={reg.id}
                        className="p-3.5 bg-zinc-900/80 border border-zinc-800 rounded-xl text-xs space-y-2"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-zinc-200">
                            Cierre: {reg.closedAt ? formatDate(reg.closedAt) : 'N/A'}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            (reg.difference || 0) === 0
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : (reg.difference || 0) > 0
                              ? 'bg-blue-950 text-blue-400 border border-blue-800'
                              : 'bg-red-950 text-red-400 border border-red-800'
                          }`}>
                            {(reg.difference || 0) === 0 ? 'CUADRADO' : `DIF: ${formatCurrency(reg.difference || 0, settings.currency)}`}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-zinc-400 font-mono text-[11px] pt-1 border-t border-zinc-800/60">
                          <div>Esperado: <strong className="text-zinc-200">{formatCurrency(reg.expectedCash, settings.currency)}</strong></div>
                          <div>Contado: <strong className="text-zinc-200">{formatCurrency(reg.countedCash || 0, settings.currency)}</strong></div>
                          <div>Ventas Total: <strong className="text-emerald-400">{formatCurrency(reg.totalSalesCash + reg.totalSalesCard + reg.totalSalesBizum, settings.currency)}</strong></div>
                        </div>
                        {reg.notes && (
                          <p className="text-[11px] text-zinc-400 italic">Notas: {reg.notes}</p>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
