import { useEffect, useRef, useState, type FormEvent } from 'react';

type Message = { role: 'user' | 'bot'; text: string; date?: string };

const HELLO: Message = { role: 'bot', text: 'Hi! Which date do you have in mind for your event?' };

export default function ChatBot({ onPickDate }: { onPickDate: (iso: string) => void }) {
  const [messages, setMessages] = useState<Message[]>([HELLO]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [messages, busy]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: 'user', text }];
    setMessages(next);
    setInput('');
    setBusy(true);
    let reply: Message;
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-8).map((m) => ({ role: m.role, text: m.text.slice(0, 1000) })) }),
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
    <section className="card chat" aria-labelledby="chat-title">
      <h2 id="chat-title">Booking assistant</h2>
      <div className="log" ref={log} role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text}
            {m.date && (
              <button type="button" onClick={() => onPickDate(m.date!)}>Use {m.date}</button>
            )}
          </div>
        ))}
        {busy && <div className="bubble bot">Checking…</div>}
      </div>
      <form onSubmit={send} className="chat-input">
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} aria-label="Message the assistant" placeholder="Is 14 Feb free?" />
        <button type="submit" className="primary" disabled={busy || !input.trim()}>Send</button>
      </form>
      <p className="legend">AI answers can be wrong. Please don't type personal details here.</p>
    </section>
  );
}
