import { useState } from 'react';
import { PACKAGES, prettyDate, statusOf, todayISO, type Booking, type RequestStatus } from '../shared/schedule';
import Calendar from './Calendar';
import ChatBot from './ChatBot';
import { resetDemo, setStatus, toggleBlocked, unavailableOf, useData } from './store';

const FILTERS: RequestStatus[] = ['pending', 'confirmed', 'declined'];
const packageName = (id: string) => PACKAGES.find((p) => p.id === id)?.name ?? id;

function replyText(b: Booking) {
  return b.status === 'confirmed'
    ? `Hi ${b.name}, your ${packageName(b.packageId)} booking on ${prettyDate(b.date)} is confirmed. Thank you!`
    : `Hi ${b.name}, sorry, I can't take your booking on ${prettyDate(b.date)}. Would another date work for you?`;
}

export default function Admin() {
  const data = useData();
  const today = todayISO();
  const [filter, setFilter] = useState<RequestStatus>('pending');
  const [date, setDate] = useState('');
  const [message, setMessage] = useState('');

  const unavailable = unavailableOf(data);
  const upcoming = data.bookings.filter((b) => b.date >= today);
  const of = (s: RequestStatus) => upcoming.filter((b) => b.status === s).sort((a, b) => a.date.localeCompare(b.date));
  const onDate = data.bookings.filter((b) => b.date === date && b.status !== 'declined');
  const booked = onDate.some((b) => b.status === 'confirmed');

  function act(b: Booking, status: RequestStatus) {
    if (status === 'declined' && b.status === 'confirmed' && !window.confirm(`Cancel the booking on ${prettyDate(b.date)}?`)) return;
    setMessage(setStatus(b.id, status)
      ? `${b.name}: ${status}. The client is not notified automatically.`
      : 'That date is already taken. Decline this request or free the date first.');
  }

  async function copy(b: Booking) {
    try {
      await navigator.clipboard.writeText(replyText(b));
      setMessage('Reply copied. Paste it into your email or chat.');
    } catch {
      setMessage(replyText(b));
    }
  }

  return (
    <main className="admin">
      <p className="notice wide" role="note">Demo mode: there is no login, and this page only shows data saved in this browser.</p>

      <dl className="stats wide">
        <div><dt>Waiting for you</dt><dd>{of('pending').length}</dd></div>
        <div><dt>Upcoming bookings</dt><dd>{of('confirmed').length}</dd></div>
        <div><dt>Blocked days</dt><dd>{data.blocked.filter((d) => d >= today).length}</dd></div>
      </dl>

      <div className="column">
      <section className="card">
        <h2>Requests</h2>
        <div className="chips">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f} ({of(f).length})</button>
          ))}
        </div>
        <p role="status" className="hint">{message}</p>
        {of(filter).length === 0 && <p className="empty">No {filter} requests.</p>}
        <ul className="list">
          {of(filter).map((b) => (
            <li key={b.id}>
              <span className="avatar" aria-hidden="true">{b.name.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? '?'}</span>
              <div>
              <div className="who">
                <strong>{b.name}</strong>
                <span className={`badge ${b.status}`}>{b.status}</span>
              </div>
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
                {b.status !== 'pending' && <button type="button" onClick={() => copy(b)}>Copy reply</button>}
              </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <ChatBot
          title="Host assistant"
          hello="Ask me about your schedule. I see dates, packages and statuses, not client names."
          suggestions={['What is waiting for me?', 'Which weekends are free?']}
          context={{
            mode: 'admin',
            unavailable,
            // Names, emails and notes are deliberately left out.
            schedule: upcoming.slice(0, 200).map(({ date, packageId, status }) => ({ date, packageId, status })),
          }}
        />
      </section>
      </div>

      <section className="card">
        <h2>Calendar</h2>
        <Calendar
          selected={date}
          onSelect={setDate}
          legend="Blue: booked. Orange dot: request waiting. Struck through: blocked."
          day={(iso) => {
            const isBooked = data.bookings.some((b) => b.date === iso && b.status === 'confirmed');
            const waiting = data.bookings.some((b) => b.date === iso && b.status === 'pending');
            const blocked = data.blocked.includes(iso);
            const className = [statusOf(iso, today) === 'past' ? 'past' : 'available', isBooked && 'booked', blocked && 'taken', waiting && 'waiting'].filter(Boolean).join(' ');
            return { className, disabled: iso < today, label: isBooked ? 'booked' : blocked ? 'blocked' : waiting ? 'request waiting' : 'open' };
          }}
        />
        {date && (
          <div>
            <h3>{prettyDate(date)}</h3>
            {onDate.map((b) => <p key={b.id}>{b.name} · {packageName(b.packageId)} · {b.status}</p>)}
            {booked
              ? <p>Booked. Cancel the booking to free this day.</p>
              : <button type="button" onClick={() => toggleBlocked(date)}>{data.blocked.includes(date) ? 'Unblock this day' : 'Block this day'}</button>}
          </div>
        )}
      </section>

      <p className="wide"><button type="button" onClick={() => window.confirm('Replace all demo data with the samples?') && resetDemo()}>Reset demo data</button></p>
    </main>
  );
}
