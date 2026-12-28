import { useEffect, useState } from 'react';
import { MONTHS_AHEAD, statusOf, todayISO } from '../shared/schedule';

const LABEL = { available: 'open', booked: 'booked', blocked: 'host unavailable', past: 'past', 'too-far': 'not yet open' };

export default function Calendar({ selected, onSelect }: { selected: string; onSelect: (iso: string) => void }) {
  const today = todayISO();
  const [offset, setOffset] = useState(0);

  // Show the month of a date chosen elsewhere (form or chat).
  useEffect(() => {
    if (!selected) return;
    const months =
      (Number(selected.slice(0, 4)) - Number(today.slice(0, 4))) * 12 +
      Number(selected.slice(5, 7)) - Number(today.slice(5, 7));
    if (months >= 0 && months <= MONTHS_AHEAD) setOffset(months);
  }, [selected, today]);

  const first = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1));
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const title = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <section className="card" aria-labelledby="cal-title">
      <div className="cal-head">
        <button type="button" onClick={() => setOffset(offset - 1)} disabled={offset === 0} aria-label="Previous month">‹</button>
        <h2 id="cal-title" aria-live="polite">{title}</h2>
        <button type="button" onClick={() => setOffset(offset + 1)} disabled={offset === MONTHS_AHEAD} aria-label="Next month">›</button>
      </div>
      <div className="grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <span key={d} className="dow" aria-hidden="true">{d}</span>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`gap${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const iso = new Date(Date.UTC(year, month, i + 1)).toISOString().slice(0, 10);
          const status = statusOf(iso, today);
          return (
            <button
              key={iso}
              type="button"
              className={`day ${status}`}
              disabled={status !== 'available'}
              aria-pressed={selected === iso}
              aria-label={`${i + 1} ${title}, ${LABEL[status]}`}
              onClick={() => onSelect(iso)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="legend">Outlined days are open. Struck-through days are taken.</p>
    </section>
  );
}
