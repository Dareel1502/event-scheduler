import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export interface Account {
  id: string;
  role: 'client' | 'organizer' | null; // null: an admin-only account
  name: string;
}

/** undefined while loading, null when logged out. */
export function useAccount() {
  const [account, setAccount] = useState<Account | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    let current = 0;
    const load = async (id: string | undefined) => {
      const mine = ++current;
      if (!id) return setAccount(null);
      const { data } = await supabase!.from('profiles').select('role,full_name').eq('user_id', id).maybeSingle();
      if (mine === current) setAccount({ id, role: data?.role ?? null, name: data?.full_name ?? '' });
    };
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Query outside the auth callback to avoid a client-library deadlock.
      setTimeout(() => load(session?.user.id), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return account;
}
