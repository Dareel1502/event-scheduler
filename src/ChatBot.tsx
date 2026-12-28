import { useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase } from './supabase';

type Message = { role: 'user' | 'bot'; text: string; date?: string };

interface Props {
  title: string;
  hello: string;
  suggestions: string[];
  context: Record<string, unknown>;
  onPickDate?: (iso: string) => void;
  host?: boolean;
}

export default function ChatBot({ title, hello, suggestions, context, onPickDate, host }: Props) {
  const [messages, setMessages] = useState<Message[]>([{ role: 'bot', text: hello }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [messages, busy]);

  async function send(value: string) {
    const text = value.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: 'user', text }];
    setMessages(next);
    setInput('');
    setBusy(true);
    let reply: Message;
    try {
      const token = host ? (await supabase?.auth.getSession())?.data.session?.access_token : undefined;
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify({ ...context, messages: next.slice(-8).map((m) => ({ role: m.role, text: m.text.slice(0, 1000) })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      reply = { role: 'bot', text: data.reply, date: data.date || undefined };
    } catch (error) {
      reply = { role: 'bot', text: (error as Error).message || 'Something went wrong. Please try again.' };
    }
    setMessages([...next, reply]);
    setBusy(false);
  }

  return (
    <div className="chat">
      <h2>{title}</h2>
      <div className="log" ref={log} role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text}
            {m.date && onPickDate && <button type="button" onClick={() => onPickDate(m.date!)}>Use {m.date}</button>}
          </div>
        ))}
        {busy && <div className="bubble bot">Checking…</div>}
      </div>
      <div className="chips">
        {suggestions.map((s) => <button key={s} type="button" disabled={busy} onClick={() => send(s)}>{s}</button>)}
      </div>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); send(input); }} className="chat-input">
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} aria-label="Message the assistant" placeholder="Type a question" />
        <button type="submit" className="primary" disabled={busy || !input.trim()}>Send</button>
      </form>
      <p className="hint">AI answers can be wrong. Please don't type personal details here.</p>
    </div>
  );
}
