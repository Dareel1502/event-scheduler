import { useState } from 'react';
import { packageName, prettyDate, statusOf, todayISO, type Booking, type RequestStatus } from '../shared/schedule';
import Calendar from './Calendar';
import ChatBot from './ChatBot';
import { useDesk } from './store';

const FILTERS: RequestStatus[] = ['pending', 'confirmed', 'declined'];
const TABS = ['Requests', 'Calendar', 'Ask Slotrr'] as const;

function replyText(b: Booking) {
  return b.status === 'confirmed'
    ? `Hi ${b.name}, your ${packageName(b.packageId)} booking on ${prettyDate(b.date)} is confirmed. Thank you!`
    : `Hi ${b.name}, sorry, I can't take your booking on ${prettyDate(b.date)}. Would another date work for you?`;
}

export default function OrganizerDashboard({ userId }: { userId: string }) {
  const { data, state, refresh, setStatus, toggleBlocked } = useDesk(userId);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Requests');
  const [filter, setFilter] = useState<RequestStatus>('pending');
  const [date, setDate] = useState('');
  const [message, setMessage] = useState('');
  const today = todayISO();
  const { organizer } = data;

  if (!organizer)
    return (
      <main className="page">
        {state === 'error' ? <p role="alert" className="error">Could not load your dashboard. <button type="button" onClick={refresh}>Try again</button></p> : <p role="status">Loading…</p>}
      </main>
    );

  if (organizer.status !== 'approved')
    return (
      <main className="gate">
        <section className="card done">
          <h1 className="small">{organizer.status === 'pending' ? 'Waiting for approval' : 'Account suspended'}</h1>
          <p>{organizer.status === 'pending' ? `Thanks for signing up. ${organizer.name} will appear to clients once the Slotrr admin approves it.` : 'Clients cannot see or book you. Please contact the Slotrr admin.'}</p>
          <button type="button" onClick={refresh}>Check again</button>
        </section>
      </main>
    );

  const link = `${location.origin}/#o/${organizer.slug}`;
  const unavailable = [...data.blocked, ...data.bookings.filter((b) => b.status === 'confirmed').map((b) => b.date)];
  const upcoming = data.bookings.filter((b) => b.date >= today);
  const of = (s: RequestStatus) => upcoming.filter((b) => b.status === s);
  const onDate = data.bookings.filter((b) => b.date === date && b.status !== 'declined');

  async function act(b: Booking, status: RequestStatus) {
    if (status === 'declined' && b.status === 'confirmed' && !window.confirm(`Cancel the booking on ${prettyDate(b.date)}?`)) return;
    setMessage((await setStatus(b.id, status)) || `${b.name}: ${status}. The client sees this in their account.`);
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(done);
    } catch {
      setMessage(text);
    }
  }

  const next = of('confirmed')[0];

  return (
    <main className="page wide-page">
      <div className="head">
        <div>
          <h1 className="small">{organizer.name}</h1>
          <p className="meta">{next ? `Next event: ${prettyDate(next.date)}, ${next.name}` : 'No upcoming events yet.'}</p>
        </div>
        <button type="button" onClick={refresh}>Refresh</button>
      </div>

      <div className="card share">
        <div><strong>Your booking link</strong><p className="meta">{link}</p></div>
        <div className="row">
          <button type="button" className="primary" onClick={() => copy(link, 'Link copied.')}>Copy link</button>
          <a href={`#o/${organizer.slug}`}>Preview</a>
        </div>
      </div>

      <dl className="stats">
        <div><dt>Waiting for you</dt><dd>{of('pending').length}</dd></div>
        <div><dt>Upcoming bookings</dt><dd>{of('confirmed').length}</dd></div>
        <div><dt>Blocked days</dt><dd>{data.blocked.filter((d) => d >= today).length}</dd></div>
      </dl>

      <div className="tabs" role="group" aria-label="Dashboard sections">
        {TABS.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <p role="status" className="hint">{message}</p>
      {state === 'error' && <p role="alert" className="error">Could not refresh. Showing the last data.</p>}

      {tab === 'Requests' && (
        <section className="card">
          <div className="chips">
            {FILTERS.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f} ({of(f).length})</button>)}
          </div>
          {of(filter).length === 0 && <p className="empty">No {filter} requests.</p>}
          <ul className="list">
            {of(filter).map((b) => (
              <li key={b.id}>
                <span className="avatar" aria-hidden="true">{b.name.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? '?'}</span>
                <div>
                  <div className="who"><strong>{b.name}</strong><span className={`badge ${b.status}`}>{b.status}</span></div>
                  <p className="meta">{prettyDate(b.date)} · {packageName(b.packageId)}</p>
                  <a href={`mailto:${b.email}`}>{b.email}</a>
                  {b.notes && <q>{b.notes}</q>}
                  <div className="row">
                    {b.status === 'pending' && (
                      <>
                        <button type="button" className="primary" disabled={unavailable.includes(b.date)} onClick={() => act(b, 'confirmed')}>Approve</button>
                        <button type="button" onClick={() => act(b, 'declined')}>Decline</button>
                        {unavailable.includes(b.date) && <span className="error">Date already taken</span>}
                      </>
                    )}
                    {b.status === 'confirmed' && <button type="button" onClick={() => act(b, 'declined')}>Cancel booking</button>}
                    {b.status !== 'pending' && <button type="button" onClick={() => copy(replyText(b), 'Reply copied.')}>Copy reply</button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'Calendar' && (
        <section className="card">
          <Calendar
            selected={date}
            onSelect={setDate}
            legend="Blue: booked. Orange dot: request waiting. Struck through: blocked."
            day={(iso) => {
              const booked = data.bookings.some((b) => b.date === iso && b.status === 'confirmed');
              const waiting = data.bookings.some((b) => b.date === iso && b.status === 'pending');
              const blocked = data.blocked.includes(iso);
              const className = [statusOf(iso, today) === 'past' ? 'past' : 'available', booked && 'booked', blocked && 'taken', waiting && 'waiting'].filter(Boolean).join(' ');
              return { className, disabled: iso < today, label: booked ? 'booked' : blocked ? 'blocked' : waiting ? 'request waiting' : 'open' };
            }}
          />
          {date && (
            <div>
              <h3>{prettyDate(date)}</h3>
              {onDate.map((b) => <p key={b.id}>{b.name} · {packageName(b.packageId)} · {b.status}</p>)}
              {onDate.some((b) => b.status === 'confirmed')
                ? <p>Booked. Cancel the booking to free this day.</p>
                : <button type="button" onClick={async () => setMessage(await toggleBlocked(date))}>{data.blocked.includes(date) ? 'Unblock this day' : 'Block this day'}</button>}
            </div>
          )}
        </section>
      )}

      {/* Stays mounted so the conversation is kept when switching tabs. */}
      <section className="card" hidden={tab !== 'Ask Slotrr'}>
        <ChatBot
          auth
          title="Ask Slotrr"
          hello="Ask me about your schedule. I see dates, packages and statuses, not client names."
          suggestions={['What is waiting for me?', 'Which weekends are free?']}
          context={{
            mode: 'organizer',
            organizer: organizer.slug,
            // Names, emails and notes are deliberately left out.
            schedule: upcoming.slice(0, 200).map(({ date, packageId, status }) => ({ date, packageId, status })),
          }}
        />
      </section>
    </main>
  );
}
