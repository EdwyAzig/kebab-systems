import type { Settings } from './catalog.ts';
import type { Order } from './domain.ts';
import { businessSettings } from './business-settings.ts';
import { serviceOpen, serviceWindows } from './service-calendar.ts';

export const ROME_TZ = 'Europe/Rome';

export type ServiceHours = { open: string; close: string };
export type PickupSlot = {
  startIso: string;
  label: string;
  remaining: number;
};

export type RomeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidServiceTime(value: string): boolean {
  return TIME_RE.test(value);
}

export function parseServiceMinutes(hm: string): number {
  const match = TIME_RE.exec(hm);
  if (!match) throw new Error('Orario servizio non valido.');
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatHm(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const hour = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function getRomeParts(date: Date = new Date()): RomeParts {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: ROME_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  ) as Record<string, string>;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour === '24' ? '0' : parts.hour),
    minute: Number(parts.minute),
  };
}

/** UTC instant that displays as the given wall clock in Europe/Rome. */
export function romeWallTimeToUtc(year: number, month: number, day: number, hour: number, minute: number): Date {
  let utc = Date.UTC(year, month - 1, day, hour - 1, minute);
  for (let i = 0; i < 4; i += 1) {
    const parts = getRomeParts(new Date(utc));
    const wantDay = Date.UTC(year, month - 1, day);
    const gotDay = Date.UTC(parts.year, parts.month - 1, parts.day);
    const dayDiffMinutes = (wantDay - gotDay) / 60_000;
    const want = hour * 60 + minute;
    const got = parts.hour * 60 + parts.minute;
    const delta = dayDiffMinutes + (want - got);
    if (delta === 0) break;
    utc += delta * 60_000;
  }
  return new Date(utc);
}

export function formatSlotLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: ROME_TZ,
  });
}

export function formatSlotDayLabel(iso: string, now = new Date()): string {
  const slotDay = new Intl.DateTimeFormat('it-IT', {
    timeZone: ROME_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(iso));
  const todayParts = getRomeParts(now);
  const slotParts = getRomeParts(new Date(iso));
  const isToday =
    todayParts.year === slotParts.year &&
    todayParts.month === slotParts.month &&
    todayParts.day === slotParts.day;
  const capitalized = slotDay.charAt(0).toUpperCase() + slotDay.slice(1);
  return isToday ? `Oggi · ${capitalized}` : capitalized;
}

export function countOrdersInSlot(orders: Pick<Order, 'status' | 'pickup'>[], startIso: string, slotMinutes: number): number {
  const start = new Date(startIso).getTime();
  const end = start + slotMinutes * 60_000;
  return orders.filter((order) => {
    if (order.status === 'rejected') return false;
    const pickup = new Date(order.pickup).getTime();
    return pickup >= start && pickup < end;
  }).length;
}

function earliestSlotMinutes(settings: Settings, now: Date): number {
  const parts = getRomeParts(now);
  const nowMinutes = parts.hour * 60 + parts.minute;
  const lead = nowMinutes + settings.preparationMinutes;
  const step = settings.slotMinutes;
  return Math.ceil(lead / step) * step;
}

export function listAvailableSlots(
  settings: Settings,
  orders: Pick<Order, 'status' | 'pickup'>[],
  now: Date = new Date(),
): PickupSlot[] {
  if (!settings.scheduledPickupEnabled) return [];
  const windows = serviceWindows(settings, now);
  if (!windows.length) return [];
  const open = Math.min(...windows.map(w => parseServiceMinutes(w.open)));
  const close = Math.max(...windows.map(w => parseServiceMinutes(w.close)));
  if (close <= open) return [];
  const parts = getRomeParts(now);
  let cursor = Math.max(open, earliestSlotMinutes(settings, now));
  const slots: PickupSlot[] = [];
  while (cursor + settings.slotMinutes <= close) {
    const hour = Math.floor(cursor / 60);
    const minute = cursor % 60;
    const start = romeWallTimeToUtc(parts.year, parts.month, parts.day, hour, minute);
    if (start.getTime() > now.getTime()) {
      const startIso = start.toISOString();
      const used = countOrdersInSlot(orders, startIso, settings.slotMinutes);
      const remaining = Math.max(0, settings.ordersPerSlot - used);
      if (remaining > 0 && serviceOpen(settings, start, settings.slotMinutes)) {
        slots.push({ startIso, label: formatHm(cursor), remaining });
      }
    }
    cursor += settings.slotMinutes;
  }
  return slots;
}

export function resolvePickupAt(
  settings: Settings,
  pickup: string,
  now: Date = new Date(),
): string {
  if (pickup === 'asap') {
    return new Date(now.getTime() + settings.preparationMinutes * 60_000).toISOString();
  }
  return new Date(pickup).toISOString();
}

export function validatePickupChoice(
  settings: Settings,
  pickup: string,
  orders: Pick<Order, 'status' | 'pickup'>[],
  now: Date = new Date(),
): string {
  if (pickup === 'asap') {
    if (businessSettings(settings).schedule.enabled && (!serviceOpen(settings, now) || !serviceOpen(settings, new Date(now.getTime() + settings.preparationMinutes * 60000)))) throw new Error('Il locale è chiuso o non può completare il ritiro prima della chiusura.');
    return resolvePickupAt(settings, 'asap', now);
  }
  if (!settings.scheduledPickupEnabled) {
    throw new Error('Il ritiro programmato non è disponibile.');
  }
  if (typeof pickup !== 'string' || Number.isNaN(Date.parse(pickup))) {
    throw new Error('Orario di ritiro non valido.');
  }
  const start = new Date(pickup);
  if (!serviceOpen(settings, start, settings.slotMinutes)) throw new Error('Orario fuori dai turni di apertura del locale.');
  const parts = getRomeParts(start);
  const minutes = parts.hour * 60 + parts.minute;
  if (minutes % settings.slotMinutes !== 0) {
    throw new Error('Orario di ritiro non allineato alle fasce del locale.');
  }
  const open = parseServiceMinutes(settings.serviceHours.open);
  const close = parseServiceMinutes(settings.serviceHours.close);
  if (!businessSettings(settings).schedule.enabled && (minutes < open || minutes + settings.slotMinutes > close)) {
    throw new Error('Orario fuori dalla fascia di servizio.');
  }
  const expected = romeWallTimeToUtc(parts.year, parts.month, parts.day, parts.hour, parts.minute);
  if (Math.abs(expected.getTime() - start.getTime()) > 1000) {
    throw new Error('Orario di ritiro non valido.');
  }
  const lead = new Date(now.getTime() + settings.preparationMinutes * 60_000);
  if (start.getTime() + 1000 < lead.getTime()) {
    throw new Error('Scegli un orario successivo al tempo di preparazione.');
  }
  const today = getRomeParts(now);
  if (parts.year !== today.year || parts.month !== today.month || parts.day !== today.day) {
    throw new Error('Il ritiro programmato è disponibile solo per oggi.');
  }
  const occupied = countOrdersInSlot(orders, start.toISOString(), settings.slotMinutes);
  if (occupied >= settings.ordersPerSlot) {
    throw new Error('Questa fascia oraria è piena. Scegline un’altra.');
  }
  return start.toISOString();
}

export function slotCapacityMessage(slot: PickupSlot): string {
  if (slot.remaining <= 1) return 'Ultimi posti';
  return `${slot.remaining} posti`;
}
