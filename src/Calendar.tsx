import { useEffect, useState } from 'react';
import { MONTHS_AHEAD, todayISO } from '../shared/schedule';
import Icon from './Icon';

export interface Day {
  className: string;
  label: string;
  disabled?: boolean;
}

interface Props {
  selected: string;
  onSelect: (iso: string) => void;
  day: (iso: string) => Day;
  legend: string;
}

export default function Calendar({ selected, onSelect, day, legend }: Props) {
  const today = todayISO();
  const monthsFromNow = (iso: string) =>
    (Number(iso.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(iso.slice(5, 7)) - Number(today.slice(5, 7));
  const [offset, setOffset] = useState(0);

  // Show the month of a date chosen elsewhere (for example from the chat).
  useEffect(() => {
    if (!selected) return;
    const months = monthsFromNow(selected);
    if (months >= 0 && months <= MONTHS_AHEAD) setOffset(months);
  }, [selected]);

  const first = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1));
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const title = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <div>
      <div className="cal-head">
        <button type="button" onClick={() => setOffset(offset - 1)} disabled={offset === 0} aria-label="Previous month"><Icon name="left" /></button>
        <h3 aria-live="polite">{title}</h3>
        <button type="button" onClick={() => setOffset(offset + 1)} disabled={offset === MONTHS_AHEAD} aria-label="Next month"><Icon name="right" /></button>
      </div>
      <div className="grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="dow" aria-hidden="true">{d}</span>)}
        {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`gap${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const iso = new Date(Date.UTC(year, month, i + 1)).toISOString().slice(0, 10);
          const info = day(iso);
          return (
            <button
              key={iso}
              type="button"
              data-date={iso}
              className={`day ${info.className}`}
              disabled={info.disabled}
              aria-pressed={selected === iso}
              aria-label={`${i + 1} ${title}, ${info.label}`}
              onClick={() => onSelect(iso)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="hint">{legend}</p>
    </div>
  );
}
