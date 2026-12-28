import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PACKAGES, prettyDate, statusOf, todayISO, validateBooking, type BookingErrors } from '../shared/schedule';
import Calendar from './Calendar';
import { sendRequest, useAvailability } from './store';

const EMPTY = { name: '', email: '', notes: '' };
const STEPS = ['Date', 'Package', 'Details'];

interface Props {
  date: string;
  onDateChange: (d: string) => void;
  availability: ReturnType<typeof useAvailability>;
}

export default function BookingForm({ date, onDateChange, availability }: Props) {
  const { dates: unavailable, state, refresh } = availability;
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  const [step, setStep] = useState(0);
  const [packageId, setPackageId] = useState('');
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [sent, setSent] = useState<{ reference: string; date: string; packageId: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move focus to the new step's heading (not on first load).
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step, sent]);

  // A date picked in the chat brings the client back to step 1 to see it.
  useEffect(() => {
    if (date) {
      setSent(null);
      setStep(0);
    }
  }, [date]);

  const go = (next: number) => {
    moved.current = true;
    setStep(next);
  };

  const dateOk = state === 'ready' && date !== '' && statusOf(date, todayISO(), unavailable) === 'available';
  const chosen = PACKAGES.find((p) => p.id === packageId);
  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setFields({ ...fields, [key]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    setFailure('');
    const request = { ...fields, name: fields.name.trim(), email: fields.email.trim(), date, packageId };
    const found = validateBooking(request, todayISO(), unavailable);
    setErrors(found);
    if (found.date) return go(0);
    if (Object.keys(found).length) return;
    setSending(true);
    const result = await sendRequest(request);
    setSending(false);
    refresh();
    if ('error' in result) return setFailure(result.error);
    moved.current = true;
    setSent({ reference: result.reference, date, packageId });
    setFields(EMPTY);
    setPackageId('');
    setStep(0);
    onDateChange('');
  }

  const error = (key: 'name' | 'email' | 'notes') =>
    errors[key] && <span className="error" id={`${key}-error`}>{errors[key]}</span>;
  const aria = (key: 'name' | 'email' | 'notes') => ({
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `${key}-error` : undefined,
  });

  if (sent)
    return (
      <section className="card done">
        <div className="check" aria-hidden="true">✓</div>
        <h2 ref={heading} tabIndex={-1}>Request sent</h2>
        <p><strong>{prettyDate(sent.date)}</strong><br />{PACKAGES.find((p) => p.id === sent.packageId)?.name}</p>
        <p>Reference: <strong>{sent.reference}</strong></p>
        <p className="notice">The date is not confirmed yet. The host will reply to you by email.</p>
        <button type="button" className="primary" onClick={() => { setSent(null); go(0); }}>Make another request</button>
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
          {state === 'error' && (
            <p role="alert" className="error">Could not load open dates. <button type="button" onClick={refresh}>Try again</button></p>
          )}
          <Calendar
            selected={date}
            onSelect={onDateChange}
            legend="Outlined days are open. Struck-through days are taken."
            day={(iso) => {
              const status = statusOf(iso, todayISO(), unavailable);
              return { className: status, disabled: state !== 'ready' || status !== 'available', label: status === 'available' ? 'open' : 'not available' };
            }}
          />
          {errors.date && <p className="error" role="alert">{errors.date}</p>}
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
            <button type="button" className="primary" disabled={!chosen} onClick={() => go(2)}>Next: your details</button>
          </div>
        </>
      )}

      {step === 2 && (
        <form onSubmit={submit} noValidate>
          <h2 id="step-title" ref={heading} tabIndex={-1}>Your details</h2>
          <label>Your name
            <input value={fields.name} onChange={set('name')} autoComplete="name" maxLength={80} {...aria('name')} />
            {error('name')}
          </label>
          <label>Email
            <input type="email" value={fields.email} onChange={set('email')} autoComplete="email" maxLength={120} {...aria('email')} />
            {error('email')}
          </label>
          <label>Notes (optional)
            <textarea value={fields.notes} onChange={set('notes')} maxLength={500} rows={3} {...aria('notes')} />
            <span className="hint">{fields.notes.length}/500</span>
            {error('notes')}
          </label>
          <p className="hint">Your name and email are used only to reply about this booking.</p>
          {failure && <p role="alert" className="error">{failure}</p>}
          <div className="actions">
            <button type="button" onClick={() => go(1)}>Back</button>
            <button type="submit" className="primary" disabled={sending}>{sending ? 'Sending…' : 'Send request'}</button>
          </div>
        </form>
      )}
    </section>
    <aside className="card aside" aria-label="Your booking summary">
      <h2>Your booking</h2>
      <dl>
        <div><dt>Date</dt><dd>{dateOk ? prettyDate(date) : 'Not chosen'}</dd></div>
        <div><dt>Package</dt><dd>{chosen?.name ?? 'Not chosen'}</dd></div>
      </dl>
      <h3>What happens next</h3>
      <ul>
        <li>Your request is reviewed by the host.</li>
        <li>The date is yours only after it is confirmed.</li>
      </ul>
    </aside>
    </div>
  );
}
