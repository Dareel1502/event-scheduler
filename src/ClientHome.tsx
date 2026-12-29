import { useState } from 'react';
import type { Account } from './account';
import { packageName, prettyDate } from '../shared/schedule';
import { useMyBookings, useOrganizers } from './store';

function MyBookings({ clientId }: { clientId: string }) {
  const { data, state } = useMyBookings(clientId);
  return (
    <section className="card">
      <h2>My bookings</h2>
      {state === 'loading' && <p role="status">Loading…</p>}
      {state === 'error' && <p role="alert" className="error">Could not load your bookings.</p>}
      {state === 'ready' && data.length === 0 && <p className="empty">No bookings yet. Choose an organizer to start.</p>}
      <ul className="rows">
        {data.map((b) => (
          <li key={b.id}>
            <div>
              <strong>{prettyDate(b.date)}</strong>
              <p className="meta">{b.organizer?.name ?? 'Organizer unavailable'} · {packageName(b.packageId)}</p>
            </div>
            <span className={`badge ${b.status}`}>{b.status}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ClientHome({ account }: { account: Account | null }) {
  const { data, state, refresh } = useOrganizers();
  const [search, setSearch] = useState('');
  const found = data.filter((o) => o.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <main className="page">
      <h1 className="small">{account ? `Hi, ${account.name}` : 'Find your organizer'}</h1>
      {account?.role === 'client' && <MyBookings clientId={account.id} />}
      <section className="card">
        <h2>Choose an organizer</h2>
        <label>Search by name<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. Host Test" /></label>
        {state === 'loading' && <p role="status">Loading…</p>}
        {state === 'error' && <p role="alert" className="error">Could not load organizers. <button type="button" onClick={refresh}>Try again</button></p>}
        {state === 'ready' && found.length === 0 && <p className="empty">{search ? 'No organizer matches that name.' : 'No organizers are available yet.'}</p>}
        <ul className="rows">
          {found.map((o) => (
            <li key={o.id}>
              <strong>{o.name}</strong>
              <a className="cta" href={`#o/${o.slug}`}>See calendar</a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
