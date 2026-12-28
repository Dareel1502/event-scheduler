// Sample data. Replace with your real packages; dates move to Supabase in milestone 2.
export const BUSINESS = { name: 'Your Event Co.', timeZone: 'Asia/Singapore' };

export const PACKAGES = [
  { id: 'basic', name: 'Basic hosting', detail: 'Up to 3 hours (placeholder)' },
  { id: 'full', name: 'Full program', detail: 'Up to 6 hours (placeholder)' },
  { id: 'custom', name: 'Custom', detail: 'Tell us what you need' },
];

export type DayStatus = 'available' | 'booked' | 'blocked' | 'past' | 'too-far';

export const MONTHS_AHEAD = 12;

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

// Demo bookings are relative to today so the calendar always has examples.
const BOOKED_OFFSETS = [5, 12, 13, 26, 40];
const BLOCKED_OFFSETS = [19, 33];

export function statusOf(iso: string, today = todayISO()): DayStatus {
  if (iso < today) return 'past';
  if (iso > addDays(today, MONTHS_AHEAD * 30)) return 'too-far';
  if (BOOKED_OFFSETS.some((n) => addDays(today, n) === iso)) return 'booked';
  if (BLOCKED_OFFSETS.some((n) => addDays(today, n) === iso)) return 'blocked';
  return 'available';
}

export function unavailableDates(today = todayISO()): string[] {
  return [...BOOKED_OFFSETS, ...BLOCKED_OFFSETS]
    .sort((a, b) => a - b)
    .map((n) => addDays(today, n));
}

export interface BookingRequest {
  name: string;
  email: string;
  date: string;
  packageId: string;
  notes: string;
}

export type BookingErrors = Partial<Record<keyof BookingRequest, string>>;

export function validateBooking(b: BookingRequest, today = todayISO()): BookingErrors {
  const errors: BookingErrors = {};
  const name = b.name.trim();
  if (name.length < 2 || name.length > 80) errors.name = 'Enter your name (2 to 80 characters).';
  if (b.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()))
    errors.email = 'Enter a valid email address.';
  if (!isRealDate(b.date)) errors.date = 'Pick a date.';
  else if (statusOf(b.date, today) !== 'available') errors.date = 'That date is not available.';
  if (!PACKAGES.some((p) => p.id === b.packageId)) errors.packageId = 'Choose a package.';
  if (b.notes.length > 500) errors.notes = 'Keep notes under 500 characters.';
  return errors;
}
