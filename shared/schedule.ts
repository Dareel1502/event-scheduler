// Edit your business name and packages here.
export const BUSINESS = { name: 'Your Event Co.', timeZone: 'Asia/Singapore' };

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

export interface BookingRequest {
  name: string;
  email: string;
  date: string;
  packageId: string;
  notes: string;
}

export type RequestStatus = 'pending' | 'confirmed' | 'declined';
export type Booking = BookingRequest & { id: string; status: RequestStatus };
export type BookingErrors = Partial<Record<keyof BookingRequest, string>>;

export function validateBooking(b: BookingRequest, today = todayISO(), unavailable: string[] = []): BookingErrors {
  const errors: BookingErrors = {};
  const name = b.name.trim();
  if (name.length < 2 || name.length > 80) errors.name = 'Enter your name (2 to 80 characters).';
  if (b.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()))
    errors.email = 'Enter a valid email address.';
  if (!isRealDate(b.date)) errors.date = 'Pick a date.';
  else if (statusOf(b.date, today, unavailable) !== 'available') errors.date = 'That date is not available.';
  if (!PACKAGES.some((p) => p.id === b.packageId)) errors.packageId = 'Choose a package.';
  if (b.notes.length > 500) errors.notes = 'Keep notes under 500 characters.';
  return errors;
}
