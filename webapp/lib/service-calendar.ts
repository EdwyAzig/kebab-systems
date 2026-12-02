import type { Settings } from './catalog.ts';
import { businessSettings } from './business-settings.ts';
import type { ServiceWindow } from './business-settings.ts';

export function serviceDate(date: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date).map(p => [p.type, p.value]));
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  return { day, time: `${parts.hour}:${parts.minute}`, weekday: (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7 };
}
export function serviceWindows(settings: Settings, date: Date): ServiceWindow[] {
  const config = businessSettings(settings).schedule;
  if (!config.enabled) return [settings.serviceHours];
  const day = serviceDate(date);
  return config.exceptions.find(item => item.date === day.day)?.windows ?? config.week[day.weekday];
}
export function serviceOpen(settings: Settings, date = new Date(), durationMinutes = 0) {
  const start = serviceDate(date);
  const end = serviceDate(new Date(date.getTime() + durationMinutes * 60000));
  if (start.day !== end.day) return false;
  return serviceWindows(settings, date).some(window => start.time >= window.open && start.time < window.close && end.time <= window.close);
}
