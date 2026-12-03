export type BillingMonth = { invoiceId: string; periodStart: number; periodEnd: number; valid: boolean; setupPaid: boolean; live: boolean };
/** Conta periodi mensili realmente pagati e distinti; esclude test e prorata. */
export function qualifyingMonths(invoices: BillingMonth[]) {
  if (!invoices.some(i => i.valid && i.live && i.setupPaid)) return 0;
  const months = invoices.filter(i => i.valid && i.live && i.periodEnd - i.periodStart >= 27 * 86400).sort((a,b) => a.periodStart - b.periodStart);
  let end = 0; let count = 0; const seen = new Set<string>();
  for (const month of months) { if (seen.has(month.invoiceId) || month.periodStart < end) continue; seen.add(month.invoiceId); end = month.periodEnd; count++; }
  return count;
}
