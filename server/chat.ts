import {
  BUSINESS, PACKAGES, MONTHS_AHEAD,
  addDays, isRealDate, statusOf, todayISO, unavailableDates,
} from '../shared/schedule.js';

type Turn = { role: 'user' | 'bot'; text: string };
export type ChatResult = { status: number; body: Record<string, unknown> };

const hits = new Map<string, number[]>();

// Best effort only: resets when the server restarts.
function rateLimited(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

function parseTurns(raw: string): Turn[] | null {
  try {
    const { messages } = JSON.parse(raw);
    if (!Array.isArray(messages) || messages.length === 0) return null;
    const turns = messages.slice(-8);
    const ok = turns.every(
      (m) =>
        (m?.role === 'user' || m?.role === 'bot') &&
        typeof m.text === 'string' && m.text.trim() && m.text.length <= 1000,
    );
    return ok && turns[turns.length - 1].role === 'user' ? turns : null;
  } catch {
    return null;
  }
}

/** Removes emails and phone numbers before text leaves for Google. */
export function redact(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email removed]')
    .replace(/\+?\d[\d ()]{6,}\d/g, '[number removed]');
}

function systemPrompt(today: string): string {
  return [
    `You are the booking assistant for ${BUSINESS.name}, an event host.`,
    `Today is ${today} (${BUSINESS.timeZone}).`,
    `Bookings are one event per day, from today up to ${addDays(today, MONTHS_AHEAD * 30)}.`,
    `UNAVAILABLE dates: ${unavailableDates(today).join(', ')}. All other dates in range are open.`,
    `Packages: ${PACKAGES.map((p) => `${p.name}: ${p.detail}`).join('; ')}.`,
    'Guide the client: find a date, choose a package, then send the request with the form on this page.',
    'A request is not a confirmed booking; the host must approve it.',
    'Do not invent prices, discounts, policies or contact details. If unsure, say the host will confirm.',
    'Do not ask for names, emails or phone numbers. Reply briefly, in plain text, in the client\'s language.',
    'Answer as JSON: {"reply": string, "date": "YYYY-MM-DD" or ""}. Put a date only if you suggest one open date.',
  ].join('\n');
}

/** Used when there is no API key or Gemini fails: answers date questions only. */
export function fallbackReply(text: string, today = todayISO()): { reply: string; date: string } {
  const date = text.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (date && isRealDate(date)) {
    return statusOf(date, today) === 'available'
      ? { reply: `${date} is open. Send a request with the form and the host will confirm.`, date }
      : { reply: `${date} is not available. Please pick another date on the calendar.`, date: '' };
  }
  let next = today;
  while (statusOf(next, today) !== 'available') next = addDays(next, 1);
  return {
    reply: `The AI assistant is offline, so I can only check dates. Type one as YYYY-MM-DD. The next open date is ${next}.`,
    date: next,
  };
}

async function askGemini(turns: Turn[], key: string, today: string) {
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(today) }] },
        contents: turns.map((t) => ({
          role: t.role === 'bot' ? 'model' : 'user',
          parts: [{ text: redact(t.text) }],
        })),
        generationConfig: { responseMimeType: 'application/json' },
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const data = await response.json();
  const parsed = JSON.parse(data.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? '').join(''));
  if (typeof parsed.reply !== 'string' || !parsed.reply) throw new Error('Empty reply');
  // Never trust a date from the model without checking it.
  const date =
    typeof parsed.date === 'string' && isRealDate(parsed.date) && statusOf(parsed.date, today) === 'available'
      ? parsed.date
      : '';
  return { reply: parsed.reply.slice(0, 1500), date };
}

export async function handleChat(method: string, raw: string, ip: string): Promise<ChatResult> {
  if (method !== 'POST') return { status: 405, body: { error: 'Use POST' } };
  if (rateLimited(ip)) return { status: 429, body: { error: 'Too many messages. Wait a minute.' } };
  const turns = raw.length <= 20_000 ? parseTurns(raw) : null;
  if (!turns) return { status: 400, body: { error: 'Invalid message' } };

  const today = todayISO();
  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      return { status: 200, body: { ...(await askGemini(turns, key, today)), ai: true } };
    } catch (error) {
      console.error('Gemini call failed:', (error as Error).message);
    }
  }
  return { status: 200, body: { ...fallbackReply(turns[turns.length - 1].text, today), ai: false } };
}
