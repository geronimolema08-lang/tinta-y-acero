import React, { useRef } from 'react';
import type { Sale, ShopSettings } from '../types';
import { Printer, Download, X, CheckCircle, RotateCcw } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface TicketModalProps {
  sale: Sale;
  settings: ShopSettings;
  onClose: () => void;
  onRefund?: (saleId: string) => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({
  sale,
  settings,
  onClose,
  onRefund
}) => {
  const ticketRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!ticketRef.current) return;
    try {
      const canvas = await html2canvas(ticketRef.current, {
        scale: 2,
        backgroundColor: '#ffffff'
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, Math.max(160, canvas.height * 80 / canvas.width)]
      });
      const imgHeight = (canvas.height * 76) / canvas.width;
      pdf.addImage(imgData, 'PNG', 2, 2, 76, imgHeight);
      pdf.save(`Tique_${sale.ticketNumber}.pdf`);
    } catch (err) {
      console.error('Error al generar PDF:', err);
    }
  };

  const formattedDate = new Date(sale.date).toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#0d1324] border border-indigo-950 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header bar */}
        <div className="px-5 py-4 border-b border-indigo-950 flex items-center justify-between bg-[#111a33]">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-500" />
            <h3 className="text-slate-100 font-bold text-base">Tique Comercial Generado</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-indigo-950 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="p-4 bg-[#0f172a] border-b border-indigo-950 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-900 to-purple-600 hover:from-blue-800 hover:to-purple-500 text-white font-semibold rounded-lg text-xs shadow-md shadow-purple-900/30 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Tique (80mm)</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 px-3.5 py-2 bg-[#162040] hover:bg-[#1e2c56] text-slate-200 font-medium rounded-lg text-xs border border-indigo-900 transition-all active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>Descargar PDF</span>
            </button>
          </div>

          {onRefund && sale.status !== 'DEVUELTA' && (
            <button
              onClick={() => onRefund(sale.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-medium transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Devolver Venta</span>
            </button>
          )}
        </div>

        {/* Printable Ticket Preview Area */}
        <div className="p-6 flex justify-center bg-[#0d0e11] max-h-[65vh] overflow-y-auto">
          <div
            id="printable-ticket"
            ref={ticketRef}
            className="bg-white text-zinc-950 font-mono text-xs w-[76mm] p-5 shadow-2xl rounded-sm leading-tight border border-zinc-300"
            style={{ fontFamily: "'Courier New', Courier, monospace" }}
          >
            {/* Ticket Header */}
            <div className="text-center pb-3 border-b border-dashed border-zinc-400">
              <div className="mx-auto w-14 h-14 mb-2 rounded-lg overflow-hidden border border-zinc-300 bg-[#080c1a]">
                <img
                  src={settings.logoUrl || '/logo-tinta-y-acero.jpg'}
                  alt={settings.tradeName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="font-extrabold text-sm tracking-wider uppercase mb-1">
                {settings.tradeName}
              </div>
              <div className="text-[10px] text-zinc-700">{settings.storeName}</div>
              <div className="text-[10px] text-zinc-700">CIF: {settings.cifNif}</div>
              <div className="text-[10px] text-zinc-700">{settings.address}</div>
              <div className="text-[10px] text-zinc-700">{settings.postalCode} - {settings.city}</div>
              <div className="text-[10px] text-zinc-700">Tel: {settings.phone}</div>
              <div className="text-[10px] text-zinc-700">{settings.email}</div>
            </div>

            {/* Ticket Meta */}
            <div className="py-2.5 border-b border-dashed border-zinc-400 space-y-1 text-[11px]">
              <div className="flex justify-between font-bold">
                <span>TIQUE SIMPLIFICADO:</span>
                <span>{sale.ticketNumber}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>FECHA:</span>
                <span>{formattedDate}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>MÉTODO DE PAGO:</span>
                <span className="font-bold text-zinc-900">{sale.paymentMethod.toUpperCase()}</span>
              </div>
              {sale.customerName && (
                <div className="flex justify-between text-zinc-600">
                  <span>CLIENTE:</span>
                  <span>{sale.customerName} {sale.customerNif ? `(${sale.customerNif})` : ''}</span>
                </div>
              )}
              {sale.status === 'DEVUELTA' && (
                <div className="bg-red-100 text-red-700 text-center font-bold py-1 my-1 border border-red-300">
                  *** VENTA DEVUELTA / ANULADA ***
                </div>
              )}
            </div>

            {/* Line Items Table */}
            <div className="py-3 border-b border-dashed border-zinc-400">
              <div className="grid grid-cols-12 font-bold pb-1 text-[10px] border-b border-zinc-300">
                <span className="col-span-6">CONCEPTO</span>
                <span className="col-span-2 text-center">UDS</span>
                <span className="col-span-2 text-right">PVP</span>
                <span className="col-span-2 text-right">TOT</span>
              </div>
              <div className="pt-1.5 space-y-1.5">
                {sale.items.map((item, idx) => (
                  <div key={idx} className="text-[10px]">
                    <div className="font-semibold truncate">{item.productName}</div>
                    <div className="grid grid-cols-12 text-zinc-600">
                      <span className="col-span-6 text-[9px] text-zinc-500">Ref: {item.sku}</span>
                      <span className="col-span-2 text-center">{item.quantity}</span>
                      <span className="col-span-2 text-right">{item.unitPrice.toFixed(2)}€</span>
                      <span className="col-span-2 text-right font-medium text-zinc-900">{item.total.toFixed(2)}€</span>
                    </div>
                    {item.discountPercent > 0 && (
                      <div className="text-[9px] text-red-600">
                        Desc. aplicado: -{item.discountPercent}%
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Totals & Tax Breakdown */}
            <div className="py-2.5 border-b border-dashed border-zinc-400 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Base Imponible:</span>
                <span>{sale.subtotal.toFixed(2)}€</span>
              </div>
              {sale.totalDiscount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Descuentos totales:</span>
                  <span>-{sale.totalDiscount.toFixed(2)}€</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>IVA (21% inc.):</span>
                <span>{sale.totalVat.toFixed(2)}€</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold pt-1.5 border-t border-zinc-300 text-zinc-950">
                <span>TOTAL A PAGAR:</span>
                <span>{sale.total.toFixed(2)}€</span>
              </div>

              {/* Payment Details */}
              <div className="pt-2 text-[10px] text-zinc-600 space-y-0.5">
                <div className="flex justify-between">
                  <span>Entregado ({sale.paymentMethod}):</span>
                  <span>{sale.amountReceived.toFixed(2)}€</span>
                </div>
                {sale.paymentMethod === 'Efectivo' && (
                  <div className="flex justify-between font-bold text-zinc-900">
                    <span>Cambio Devuelto:</span>
                    <span>{sale.changeGiven.toFixed(2)}€</span>
                  </div>
                )}
                {sale.paymentBreakdown && (
                  <div className="pt-1 text-[9px] text-zinc-500">
                    {sale.paymentBreakdown.cash ? `Efectivo: ${sale.paymentBreakdown.cash.toFixed(2)}€ ` : ''}
                    {sale.paymentBreakdown.card ? `Tarjeta: ${sale.paymentBreakdown.card.toFixed(2)}€ ` : ''}
                    {sale.paymentBreakdown.bizum ? `Bizum: ${sale.paymentBreakdown.bizum.toFixed(2)}€` : ''}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Notice */}
            <div className="pt-3 text-center space-y-1.5">
              <p className="text-[9px] text-zinc-600 leading-tight">
                {settings.ticketFooterMessage}
              </p>
              <div className="text-[8px] text-zinc-400 font-sans tracking-widest pt-1 uppercase">
                *** GRACIAS POR SU VISITA ***
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#131518] border-t border-zinc-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg transition-colors"
          >
            Cerrar Ventana
          </button>
        </div>

      </div>
    </div>
  );
};
