import { useCallback, useEffect, useState } from 'react';
import type { Booking, BookingRequest, RequestStatus } from '../shared/schedule';
import { supabase } from './supabase';

export interface Data {
  bookings: Booking[];
  blocked: string[];
}

const OFFLINE = 'Could not reach the database. Check your connection and try again.';
// Only messages our own database rules raise (P0001) are safe to show.
const friendly = (error: { code?: string; message: string }) => (error.code === 'P0001' ? error.message : OFFLINE);

/** Dates clients cannot book. Holds no client details. */
export function useAvailability() {
  const [dates, setDates] = useState<string[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const refresh = useCallback(async () => {
    if (!supabase) return setState('error');
    const { data, error } = await supabase.rpc('unavailable_dates');
    if (error) return setState('error');
    setDates(data as string[]);
    setState('ready');
  }, []);

  useEffect(() => {
    refresh();
    addEventListener('focus', refresh);
    return () => removeEventListener('focus', refresh);
  }, [refresh]);

  return { dates, state, refresh };
}

export async function sendRequest(r: BookingRequest): Promise<{ reference: string } | { error: string }> {
  if (!supabase) return { error: OFFLINE };
  const id = crypto.randomUUID();
  const { error } = await supabase
    .from('bookings')
    .insert({ id, name: r.name, email: r.email, date: r.date, package_id: r.packageId, notes: r.notes });
  return error ? { error: friendly(error) } : { reference: id.slice(0, 8).toUpperCase() };
}

/** Host only: the database returns nothing without password and PIN. */
export function useAdminData() {
  const [data, setData] = useState<Data>({ bookings: [], blocked: [] });
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [bookings, blocked] = await Promise.all([
      supabase.from('bookings').select('id,name,email,date,notes,status,packageId:package_id').order('date').limit(1000),
      supabase.from('blocked_dates').select('date'),
    ]);
    setLoading(false);
    if (bookings.error || blocked.error) return setProblem(OFFLINE);
    setProblem('');
    setData({ bookings: bookings.data as unknown as Booking[], blocked: blocked.data.map((b) => b.date as string) });
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => clearInterval(timer);
  }, [refresh]);

  /** Returns an error message, or '' on success. */
  async function setStatus(id: string, status: RequestStatus) {
    if (!supabase) return OFFLINE;
    const { data: rows, error } = await supabase.from('bookings').update({ status }).eq('id', id).select('id');
    await refresh();
    if (error) return error.code === '23505' ? 'That date already has a confirmed booking.' : friendly(error);
    return rows.length ? '' : 'Not saved. Your dashboard may have locked; reload the page.';
  }

  async function toggleBlocked(date: string) {
    if (!supabase) return OFFLINE;
    const table = supabase.from('blocked_dates');
    const { error } = data.blocked.includes(date) ? await table.delete().eq('date', date) : await table.insert({ date });
    await refresh();
    return error ? friendly(error) : '';
  }

  return { data, loading, problem, refresh, setStatus, toggleBlocked };
}
