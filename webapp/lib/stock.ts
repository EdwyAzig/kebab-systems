export function soldOutToday(soldOutOn?: string, now = new Date()) {
  return soldOutOn === new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
