import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from './supabase';

type Stage = 'loading' | 'signed_out' | 'not_host' | 'no_pin' | 'locked' | 'unlocked' | 'error';
const IDLE_MS = 15 * 60_000;

/** Password, then PIN. The database enforces both; this only draws the screens. */
export default function HostGate({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<Stage>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);

  const check = useCallback(async () => {
    if (!supabase) return setStage('error');
    const { data } = await supabase.auth.getSession();
    if (!data.session) return setStage('signed_out');
    const status = await supabase.rpc('pin_status');
    setStage(status.error ? 'error' : (status.data as Stage));
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const lock = useCallback(async () => {
    await supabase?.rpc('lock_session');
    setPin('');
    check();
  }, [check]);

  const signOut = async () => {
    await supabase?.rpc('lock_session');
    await supabase?.auth.signOut();
    setPin('');
    setPassword('');
    setMessage('');
    check();
  };

  // Lock after 15 minutes without activity.
  useEffect(() => {
    if (stage !== 'unlocked') return;
    let timer = setTimeout(lock, IDLE_MS);
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(lock, IDLE_MS);
    };
    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((e) => addEventListener(e, reset));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => removeEventListener(e, reset));
    };
  }, [stage, lock]);

  async function run(e: FormEvent, action: () => Promise<string>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    setMessage(await action());
    setBusy(false);
    check();
  }

  const login = async () => {
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
    setPassword('');
    return error ? 'Wrong email or password, or too many tries.' : '';
  };

  // Creating an account gives no admin rights. Those are granted in the database only.
  const create = async () => {
    const { error } = await supabase!.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { role: 'client', full_name: 'Admin' } },
    });
    setPassword('');
    return error ? error.message : '';
  };

  const submitPin = async () => {
    if (stage === 'no_pin') {
      if (pin !== again) return 'The two PINs do not match.';
      const made = await supabase!.rpc('set_pin', { pin });
      if (made.data === 'weak') return 'Choose 6 digits that are harder to guess.';
      if (made.data !== 'ok') return 'Could not save the PIN.';
    }
    const { data } = await supabase!.rpc('unlock', { pin });
    setPin('');
    setAgain('');
    if (data === 'wait') return 'Too many wrong tries. Wait 15 minutes.';
    return data === 'ok' ? '' : 'Wrong PIN.';
  };

  if (stage === 'unlocked')
    return (
      <>
        <div className="hostbar">
          <button type="button" onClick={lock}>Lock</button>
          <button type="button" onClick={signOut}>Sign out</button>
        </div>
        {children}
      </>
    );

  const pinInput = (label: string, value: string, set: (v: string) => void) => (
    <label>{label}
      <input type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required value={value} onChange={(e) => set(e.target.value.replace(/\D/g, ''))} />
    </label>
  );

  return (
    <main className="gate">
      <section className="card">
        {stage === 'loading' && <p>Loading…</p>}
        {stage === 'error' && (<><p role="alert">Could not reach the database.</p><button type="button" onClick={check}>Try again</button></>)}
        {stage === 'signed_out' && (
          <form onSubmit={(e) => run(e, creating ? create : login)}>
            <h2>{creating ? 'Create admin account' : 'Admin sign in'}</h2>
            <label>Email<input type="email" autoComplete="username" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Password<input type="password" autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 8 : 1} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
              {creating && <span className="hint">At least 8 characters.</span>}
            </label>
            <div className="row">
              <button type="submit" className="primary" disabled={busy}>{creating ? 'Create account' : 'Sign in'}</button>
              <button type="button" onClick={() => { setCreating(!creating); setMessage(''); }}>{creating ? 'I have an account' : 'Create an account'}</button>
            </div>
          </form>
        )}
        {(stage === 'no_pin' || stage === 'locked') && (
          <form onSubmit={(e) => run(e, submitPin)}>
            <h2>{stage === 'no_pin' ? 'Create your security PIN' : 'Enter your PIN'}</h2>
            {pinInput('6-digit PIN', pin, setPin)}
            {stage === 'no_pin' && pinInput('Repeat PIN', again, setAgain)}
            <div className="row">
              <button type="submit" className="primary" disabled={busy}>Unlock</button>
              <button type="button" onClick={signOut}>Sign out</button>
            </div>
          </form>
        )}
        {stage === 'not_host' && (<><p>You are signed in, but this account does not have admin access yet. Access is granted in the database.</p><button type="button" onClick={signOut}>Sign out</button></>)}
        <p role="alert" className="error">{message}</p>
      </section>
    </main>
  );
}
