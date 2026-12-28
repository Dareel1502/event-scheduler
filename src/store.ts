// Demo data kept in this browser. Supabase replaces this file in the next milestone.
import { useSyncExternalStore } from 'react';
import { addDays, todayISO, type Booking, type BookingRequest, type RequestStatus } from '../shared/schedule';

export interface Data {
  bookings: Booking[];
  blocked: string[];
}

const KEY = 'event-scheduler-v2';

function sample(): Data {
  const today = todayISO();
  const make = (n: number, status: RequestStatus, days: number, packageId: string): Booking => ({
    id: `sample-${n}`, status, packageId, date: addDays(today, days),
    name: `Sample Client ${n}`, email: `client${n}@example.com`, notes: '',
  });
  return {
    bookings: [make(1, 'confirmed', 5, 'full'), make(2, 'confirmed', 12, 'basic'), make(3, 'pending', 9, 'basic'), make(4, 'pending', 20, 'custom')],
    blocked: [addDays(today, 19)],
  };
}

function load(): Data {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(saved?.bookings) && Array.isArray(saved?.blocked)) return saved;
  } catch {
    /* storage unavailable or damaged: start from samples */
  }
  return sample();
}

let data = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function save(next: Data) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* keep working in memory */
  }
  emit();
}

// Keep a second tab (for example the admin page) in step.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    data = load();
    emit();
  }
});

export const useData = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => data);

export const unavailableOf = (d: Data) => [
  ...new Set([...d.blocked, ...d.bookings.filter((b) => b.status === 'confirmed').map((b) => b.date)]),
];

export function addRequest(request: BookingRequest): Booking {
  const booking: Booking = { ...request, id: Date.now().toString(36), status: 'pending' };
  save({ ...data, bookings: [...data.bookings, booking] });
  return booking;
}

/** Returns false when the date is already taken. */
export function setStatus(id: string, status: RequestStatus): boolean {
  const target = data.bookings.find((b) => b.id === id);
  if (!target || (status === 'confirmed' && unavailableOf(data).includes(target.date))) return false;
  save({ ...data, bookings: data.bookings.map((b) => (b.id === id ? { ...b, status } : b)) });
  return true;
}

export function toggleBlocked(date: string) {
  const blocked = data.blocked.includes(date) ? data.blocked.filter((d) => d !== date) : [...data.blocked, date];
  save({ ...data, blocked });
}

export const resetDemo = () => save(sample());
