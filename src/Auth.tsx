import { useState, type FormEvent } from 'react';
import { supabase } from './supabase';

export default function Auth({ role, mode }: { role: 'client' | 'organizer'; mode: 'login' | 'signup' }) {
  const [form, setForm] = useState({ name: '', business: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !supabase) return;
    setBusy(true);
    setMessage('');
    const email = form.email.trim();
    if (signup) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: form.password,
        options: { data: { role, full_name: form.name.trim(), business_name: form.business.trim() } },
      });
      if (error) setMessage(error.message);
      else if (!data.session) setMessage('Check your email to confirm your account, then log in.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password: form.password });
      if (error) setMessage('Wrong email or password, or too many tries.');
    }
    setBusy(false);
  }

  const who = role === 'client' ? 'Client' : 'Organizer';
  return (
    <main className="gate">
      <section className="card">
        <h1 className="small">{signup ? `Create your ${who.toLowerCase()} account` : `${who} log in`}</h1>
        <form onSubmit={submit}>
          {signup && <label>Your name<input autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={set('name')} /></label>}
          {signup && role === 'organizer' && <label>Business or host name<input required minLength={2} maxLength={80} value={form.business} onChange={set('business')} /></label>}
          <label>Email<input type="email" autoComplete="email" required maxLength={120} value={form.email} onChange={set('email')} /></label>
          <label>Password<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 8 : 1} maxLength={72} value={form.password} onChange={set('password')} />
            {signup && <span className="hint">At least 8 characters.</span>}
          </label>
          <button type="submit" className="primary full" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
        </form>
        <p role="alert" className="error">{message}</p>
        <p className="meta">
          {signup ? 'Already have an account? ' : 'New to Slotrr? '}
          <a href={`#${role}-${signup ? 'login' : 'signup'}`}>{signup ? 'Log in' : 'Create an account'}</a>
        </p>
      </section>
    </main>
  );
}
