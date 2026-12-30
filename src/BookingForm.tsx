import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PACKAGES, packageName, prettyDate, statusOf, todayISO } from '../shared/schedule';
import type { Account } from './account';
import Calendar from './Calendar';
import Icon from './Icon';
import { sendRequest, useAvailability, type Organizer } from './store';

const STEPS = ['Date', 'Package', 'Send'];

/** Kept while the client goes off to log in. */
function draftFor(slug: string): { date: string; packageId: string; notes: string } {
  try {
    const saved = JSON.parse(sessionStorage.getItem(`draft:${slug}`) ?? 'null');
    if (saved) return saved;
  } catch {
    /* ignore */
  }
  return { date: '', packageId: '', notes: '' };
}

interface Props {
  organizer: Organizer;
  account: Account | null;
  date: string;
  onDateChange: (d: string) => void;
}

export default function BookingForm({ organizer, account, date, onDateChange }: Props) {
  const { data: unavailable, state, refresh } = useAvailability(organizer.slug);
  const [draft] = useState(() => draftFor(organizer.slug));
  const [packageId, setPackageId] = useState(draft.packageId);
  const [notes, setNotes] = useState(draft.notes);
  const [step, setStep] = useState(draft.date && draft.packageId ? 2 : 0);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  const [sent, setSent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (draft.date) onDateChange(draft.date);
  }, []);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step, sent]);
  useEffect(() => {
    if (sent) return;
    try {
      sessionStorage.setItem(`draft:${organizer.slug}`, JSON.stringify({ date, packageId, notes }));
    } catch {
      /* ignore */
    }
  }, [date, packageId, notes, sent]);

  const go = (next: number) => {
    moved.current = true;
    setStep(next);
  };
  const dateOk = state === 'ready' && date !== '' && statusOf(date, todayISO(), unavailable) === 'available';

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    if (!dateOk) return go(0);
    setSending(true);
    setFailure('');
    const error = await sendRequest(organizer.id, date, packageId, notes);
    setSending(false);
    refresh();
    if (error) return setFailure(error);
    sessionStorage.removeItem(`draft:${organizer.slug}`);
    moved.current = true;
    setSent(true);
  }

  if (sent)
    return (
      <section className="card done">
        <div className="check" aria-hidden="true"><Icon name="check" size={28} /></div>
        <h2 ref={heading} tabIndex={-1}>Request sent</h2>
        <p><strong>{prettyDate(date)}</strong><br />{packageName(packageId)} with {organizer.name}</p>
        <p className="notice">The date is not confirmed until the organizer approves it.</p>
        <a className="cta" href="#dashboard">View my bookings</a>
      </section>
    );

  return (
    <div className="booking">
      <section className="card" aria-labelledby="step-title">
        <ol className="steps">
          {STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} className={i < step ? 'complete' : ''}>{s}</li>)}
        </ol>

        {step === 0 && (
          <>
            <h2 id="step-title" ref={heading} tabIndex={-1}>When is your event?</h2>
            {state === 'loading' && <p role="status">Loading open dates…</p>}
            {state === 'error' && <p role="alert" className="error">Could not load open dates. <button type="button" onClick={refresh}>Try again</button></p>}
            <Calendar
              selected={date}
              onSelect={onDateChange}
              legend="Outlined days are open. Struck-through days are taken."
              day={(iso) => {
                const status = statusOf(iso, todayISO(), unavailable);
                return { className: status, disabled: state !== 'ready' || status !== 'available', label: status === 'available' ? 'open' : 'not available' };
              }}
            />
            <div className="actions">
              <p role="status">{dateOk ? prettyDate(date) : 'No date chosen yet'}</p>
              <button type="button" className="primary" disabled={!dateOk} onClick={() => go(1)}>Next: package</button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 id="step-title" ref={heading} tabIndex={-1}>Choose a package</h2>
            <fieldset>
              <legend className="sr-only">Package</legend>
              {PACKAGES.map((p) => (
                <label key={p.id} className="option">
                  <input type="radio" name="package" value={p.id} checked={packageId === p.id} onChange={() => setPackageId(p.id)} />
                  <span><strong>{p.name}</strong><br />{p.detail}</span>
                </label>
              ))}
            </fieldset>
            <div className="actions">
              <button type="button" onClick={() => go(0)}>Back</button>
              <button type="button" className="primary" disabled={!packageId} onClick={() => go(2)}>Next</button>
            </div>
          </>
        )}

        {step === 2 && (
          <form onSubmit={submit}>
            <h2 id="step-title" ref={heading} tabIndex={-1}>{account ? 'Send your request' : 'Log in to book'}</h2>
            {account?.role === 'client' ? (
              <>
                <p className="meta">Booking as {account.name}. The organizer will see your name and email.</p>
                <label>Notes (optional)
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} />
                  <span className="hint">{notes.length}/500</span>
                </label>
              </>
            ) : account ? (
              <p className="notice">Only client accounts can book. Log out and use a client account.</p>
            ) : (
              <>
                <p>You need a client account to send a request. Your choices are kept.</p>
                <div className="row">
                  <a className="cta" href="#client-login">Log in</a>
                  <a href="#client-signup">Create an account</a>
                </div>
              </>
            )}
            {failure && <p role="alert" className="error">{failure}</p>}
            <div className="actions">
              <button type="button" onClick={() => go(1)}>Back</button>
              {account?.role === 'client' && <button type="submit" className="primary" disabled={sending}>{sending ? 'Sending…' : 'Send request'}</button>}
            </div>
          </form>
        )}
      </section>
      <aside className="card aside" aria-label="Your booking summary">
        <h2>Your booking</h2>
        <dl>
          <div><dt>Organizer</dt><dd>{organizer.name}</dd></div>
          <div><dt>Date</dt><dd>{dateOk ? prettyDate(date) : 'Not chosen'}</dd></div>
          <div><dt>Package</dt><dd>{packageId ? packageName(packageId) : 'Not chosen'}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
