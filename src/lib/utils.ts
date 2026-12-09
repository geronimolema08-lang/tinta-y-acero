export function formatCurrency(amount: number, currency = '€'): string {
  const formatted = (amount || 0).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${formatted} ${currency}`;
}

export function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return isoString;
  }
}

export function calculateVatBreakdown(items: { price: number; quantity: number; discountPercent: number; vatRate: number }[]) {
  const breakdown: Record<number, { base: number; vatAmount: number; total: number }> = {};

  items.forEach((item) => {
    const originalTotal = item.price * item.quantity;
    const discountMultiplier = (100 - (item.discountPercent || 0)) / 100;
    const lineTotal = originalTotal * discountMultiplier;

    const rate = item.vatRate || 21;
    const base = lineTotal / (1 + rate / 100);
    const vat = lineTotal - base;

    if (!breakdown[rate]) {
      breakdown[rate] = { base: 0, vatAmount: 0, total: 0 };
    }

    breakdown[rate].base += base;
    breakdown[rate].vatAmount += vat;
    breakdown[rate].total += lineTotal;
  });

  return breakdown;
}
