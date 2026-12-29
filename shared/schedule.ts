// Edit your business name and packages here.
export const BUSINESS = { name: 'Slotrr', timeZone: 'Asia/Singapore' };

export const PACKAGES = [
  { id: 'basic', name: 'Basic hosting', detail: 'Up to 3 hours (placeholder)' },
  { id: 'full', name: 'Full program', detail: 'Up to 6 hours (placeholder)' },
  { id: 'custom', name: 'Custom', detail: 'Tell us what you need' },
];

export const MONTHS_AHEAD = 12;
export type DayStatus = 'available' | 'taken' | 'past' | 'too-far';

/** Today's date (YYYY-MM-DD) where the business is, not where the server is. */
export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timeZone }).format(now);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isRealDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

export function prettyDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

export function statusOf(iso: string, today = todayISO(), unavailable: string[] = []): DayStatus {
  if (iso < today) return 'past';
  if (iso > addDays(today, MONTHS_AHEAD * 30)) return 'too-far';
  return unavailable.includes(iso) ? 'taken' : 'available';
}

export type RequestStatus = 'pending' | 'confirmed' | 'declined';

export interface Booking {
  id: string;
  name: string;
  email: string;
  date: string;
  packageId: string;
  notes: string;
  status: RequestStatus;
}

export const packageName = (id: string) => PACKAGES.find((p) => p.id === id)?.name ?? id;
