import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

interface Row {
  user_id: string;
  business_name: string;
  slug: string;
  status: 'pending' | 'approved' | 'suspended';
  contact_name: string;
  email: string;
}

/** Platform admin: organizers only. Clients and bookings are never loaded here. */
export default function Admin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState('Loading…');

  const load = useCallback(async () => {
    const { data, error } = await supabase!.rpc('admin_organizers');
    if (error) return setMessage('Could not load organizers.');
    setRows(data as Row[]);
    setMessage('');
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function change(row: Row, status: Row['status']) {
    if (status === 'suspended' && !window.confirm(`Suspend ${row.business_name}? Clients will no longer see it.`)) return;
    const { data } = await supabase!.rpc('admin_set_organizer', { org: row.user_id, new_status: status });
    await load();
    if (!data) setMessage('Not saved. Your session may have locked.');
  }

  const count = (s: Row['status']) => rows.filter((r) => r.status === s).length;

  return (
    <main className="page wide-page">
      <dl className="stats">
        <div><dt>Waiting for approval</dt><dd>{count('pending')}</dd></div>
        <div><dt>Active organizers</dt><dd>{count('approved')}</dd></div>
        <div><dt>Suspended</dt><dd>{count('suspended')}</dd></div>
      </dl>
      <section className="card">
        <div className="head"><h2>Organizers</h2><button type="button" onClick={load}>Refresh</button></div>
        <p role="status" className="hint">{message}</p>
        {!message && rows.length === 0 && <p className="empty">No organizers have signed up yet.</p>}
        <ul className="rows">
          {rows.map((r) => (
            <li key={r.user_id}>
              <div>
                <strong>{r.business_name}</strong>
                <p className="meta">{r.contact_name} · {r.email}</p>
              </div>
              <div className="row">
                <span className={`badge ${r.status}`}>{r.status}</span>
                {r.status !== 'approved' && <button type="button" className="primary" onClick={() => change(r, 'approved')}>Approve</button>}
                {r.status !== 'suspended' && <button type="button" onClick={() => change(r, 'suspended')}>Suspend</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
