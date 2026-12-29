import { useCallback, useEffect, useState } from 'react';
import type { Booking, RequestStatus } from '../shared/schedule';
import { supabase } from './supabase';

const OFFLINE = 'Could not reach the database. Check your connection and try again.';
// Only messages our own database rules raise (P0001) are safe to show.
const friendly = (error: { code?: string; message: string }) => (error.code === 'P0001' ? error.message : OFFLINE);

export interface Organizer {
  id: string;
  name: string;
  slug: string;
  status: 'pending' | 'approved' | 'suspended';
}
const ORGANIZER = 'id:user_id,name:business_name,slug,status';

type State = 'loading' | 'ready' | 'error';

/** Runs a query, then again when the window regains focus. */
function useQuery<T>(run: () => Promise<T>, empty: T, key: string) {
  const [data, setData] = useState<T>(empty);
  const [state, setState] = useState<State>('loading');
  const refresh = useCallback(async () => {
    try {
      setData(await run());
      setState('ready');
    } catch {
      setState('error');
    }
  }, [key]);
  useEffect(() => {
    setState('loading');
    refresh();
    addEventListener('focus', refresh);
    return () => removeEventListener('focus', refresh);
  }, [refresh]);
  return { data, state, refresh };
}

function unwrap<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error || data === null) throw error ?? new Error('No data');
  return data;
}

export const useOrganizers = () =>
  useQuery<Organizer[]>(
    async () => unwrap(await supabase!.from('organizers').select(ORGANIZER).eq('status', 'approved').order('business_name')) as unknown as Organizer[],
    [],
    'organizers',
  );

export const useAvailability = (slug: string) =>
  useQuery<string[]>(async () => unwrap(await supabase!.rpc('org_unavailable', { org_slug: slug })) as string[], [], slug);

export async function sendRequest(organizerId: string, date: string, packageId: string, notes: string) {
  if (!supabase) return OFFLINE;
  const { error } = await supabase.from('reservations').insert({ organizer_id: organizerId, date, package_id: packageId, notes });
  return error ? friendly(error) : '';
}

export interface MyBooking {
  id: string;
  date: string;
  packageId: string;
  status: RequestStatus;
  organizer: { name: string } | null;
}

export const useMyBookings = (clientId: string) =>
  useQuery<MyBooking[]>(
    async () =>
      unwrap(
        await supabase!
          .from('reservations')
          .select('id,date,packageId:package_id,status,organizer:organizers(name:business_name)')
          .eq('client_id', clientId)
          .order('date'),
      ) as unknown as MyBooking[],
    [],
    clientId,
  );

interface Desk {
  organizer: Organizer | null;
  bookings: Booking[];
  blocked: string[];
}

/** An organizer's own profile, requests and blocked days. */
export function useDesk(userId: string) {
  const query = useQuery<Desk>(
    async () => {
      const [organizer, bookings, blocked] = await Promise.all([
        supabase!.from('organizers').select(ORGANIZER).eq('user_id', userId).single(),
        supabase!.from('reservations').select('id,name:client_name,email:client_email,date,packageId:package_id,notes,status').eq('organizer_id', userId).order('date').limit(1000),
        supabase!.from('organizer_blocks').select('date').eq('organizer_id', userId),
      ]);
      return {
        organizer: unwrap(organizer) as unknown as Organizer,
        bookings: unwrap(bookings) as unknown as Booking[],
        blocked: (unwrap(blocked) as { date: string }[]).map((b) => b.date),
      };
    },
    { organizer: null, bookings: [], blocked: [] },
    userId,
  );
  const { data, refresh } = query;

  // Check for new requests while the dashboard is open.
  useEffect(() => {
    const timer = setInterval(refresh, 30_000);
    return () => clearInterval(timer);
  }, [refresh]);

  /** Returns an error message, or '' on success. */
  async function setStatus(id: string, status: RequestStatus) {
    const { data: rows, error } = await supabase!.from('reservations').update({ status }).eq('id', id).select('id');
    await refresh();
    if (error) return error.code === '23505' ? 'That date already has a confirmed booking.' : friendly(error);
    return rows.length ? '' : 'Not saved. Reload the page and try again.';
  }

  async function toggleBlocked(date: string) {
    const table = supabase!.from('organizer_blocks');
    const { error } = data.blocked.includes(date)
      ? await table.delete().eq('organizer_id', userId).eq('date', date)
      : await table.insert({ date });
    await refresh();
    return error ? friendly(error) : '';
  }

  return { ...query, setStatus, toggleBlocked };
}
