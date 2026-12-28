import { useState, type FormEvent } from 'react';
import { PACKAGES, validateBooking, type BookingErrors, type BookingRequest } from '../shared/schedule';

const EMPTY = { name: '', email: '', packageId: '', notes: '' };

export default function BookingForm({ date, onDateChange }: { date: string; onDateChange: (d: string) => void }) {
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [message, setMessage] = useState('');

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setFields({ ...fields, [key]: e.target.value });
    setMessage('');
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    const request: BookingRequest = { ...fields, date };
    const found = validateBooking(request);
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return;
    try {
      const saved = JSON.parse(localStorage.getItem('requests') ?? '[]');
      localStorage.setItem('requests', JSON.stringify([...saved, request]));
    } catch {
      setMessage('Could not save in this browser. Please try another browser.');
      return;
    }
    setFields(EMPTY);
    onDateChange('');
    setMessage('Demo mode: your request was saved in this browser only. It has not been sent to the host.');
  }

  const error = (key: keyof BookingRequest) =>
    errors[key] && <span className="error" id={`${key}-error`}>{errors[key]}</span>;
  const aria = (key: keyof BookingRequest) => ({
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `${key}-error` : undefined,
  });

  return (
    <section className="card" id="request" aria-labelledby="form-title">
      <h2 id="form-title">Request a booking</h2>
      <form onSubmit={submit} noValidate>
        <label>Event date
          <input type="date" value={date} onChange={(e) => onDateChange(e.target.value)} {...aria('date')} />
          {error('date')}
        </label>
        <label>Your name
          <input value={fields.name} onChange={set('name')} autoComplete="name" maxLength={80} {...aria('name')} />
          {error('name')}
        </label>
        <label>Email
          <input type="email" value={fields.email} onChange={set('email')} autoComplete="email" maxLength={120} {...aria('email')} />
          {error('email')}
        </label>
        <label>Package
          <select value={fields.packageId} onChange={set('packageId')} {...aria('packageId')}>
            <option value="">Choose one</option>
            {PACKAGES.map((p) => <option key={p.id} value={p.id}>{p.name}: {p.detail}</option>)}
          </select>
          {error('packageId')}
        </label>
        <label>Notes (optional)
          <textarea value={fields.notes} onChange={set('notes')} maxLength={500} rows={3} {...aria('notes')} />
          {error('notes')}
        </label>
        <button type="submit" className="primary">Send request</button>
        <p role="status">{message}</p>
      </form>
    </section>
  );
}
