import {
  BUSINESS, PACKAGES, MONTHS_AHEAD,
  addDays, isRealDate, statusOf, todayISO,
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

type Slot = { date: string; packageId: string; status: string };
type Input = { turns: Turn[]; admin: boolean; guide: boolean; unavailable: string[]; schedule: Slot[] };

// The browser supplies demo availability, so every value is checked before use.
function parseInput(raw: string): Input | null {
  try {
    const { messages, mode, unavailable, schedule } = JSON.parse(raw);
    if (!Array.isArray(messages) || messages.length === 0) return null;
    const turns = messages.slice(-8);
    const ok = turns.every(
      (m) =>
        (m?.role === 'user' || m?.role === 'bot') &&
        typeof m.text === 'string' && m.text.trim() && m.text.length <= 1000,
    );
    if (!ok || turns[turns.length - 1].role !== 'user') return null;
    const validDate = (d: unknown): d is string => typeof d === 'string' && isRealDate(d);
    return {
      turns,
      admin: mode === 'admin',
      guide: mode === 'guide',
      unavailable: Array.isArray(unavailable) ? unavailable.filter(validDate).slice(0, 400) : [],
      schedule: Array.isArray(schedule)
        ? schedule
            .filter((s) => validDate(s?.date) && PACKAGES.some((p) => p.id === s.packageId) && ['pending', 'confirmed', 'declined'].includes(s.status))
            .slice(0, 200)
            .map((s) => ({ date: s.date, packageId: s.packageId, status: s.status }))
        : [],
    };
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

const GUIDE = [
  'You are Amir, the friendly puffer fish assistant of Slotrr, an event scheduling website.',
  'Today clients can: see open dates, choose a package, send a booking request, and ask you about dates.',
  'Today the organizer can: log in with password and PIN, block dates, approve or decline requests, and copy a reply.',
  'Coming soon, not available yet: organizer sign-up, choosing an organizer, client accounts, reminders.',
  'On this page you cannot see calendars. For dates, send the client to "Book a date".',
  'Do not invent features, prices or policies. Do not ask for personal details. Reply briefly, in plain text, in the user\'s language.',
  'Answer as JSON: {"reply": string, "date": ""}.',
].join('\n');

function systemPrompt(input: Input, today: string): string {
  if (input.guide) return GUIDE;
  const facts = [
    `Today is ${today} (${BUSINESS.timeZone}).`,
    `Bookings are one event per day, from today up to ${addDays(today, MONTHS_AHEAD * 30)}.`,
    `UNAVAILABLE dates: ${input.unavailable.join(', ') || 'none'}. All other dates in range are open.`,
    `Packages: ${PACKAGES.map((p) => `${p.id} = ${p.name}: ${p.detail}`).join('; ')}.`,
  ];
  const role = input.admin
    ? [
        `You help the host of ${BUSINESS.name} review their schedule. Client names are hidden from you.`,
        `Upcoming requests: ${JSON.stringify(input.schedule)}.`,
        'You cannot change anything; tell the host to use the dashboard buttons.',
      ]
    : [
        `You are the booking assistant for ${BUSINESS.name}, an event host.`,
        'Guide the client through the 3 steps on this page: date, package, details.',
        'A request is not a confirmed booking; the host must approve it.',
        'Do not ask for names, emails or phone numbers.',
      ];
  return [
    ...role, ...facts,
    'Do not invent prices, discounts, policies or contact details. Reply briefly, in plain text, in the user\'s language.',
    'Answer as JSON: {"reply": string, "date": "YYYY-MM-DD" or ""}. Put a date only if you suggest one open date.',
  ].join('\n');
}

/** Used when there is no API key or Gemini fails: answers date questions only. */
export function fallbackReply(text: string, today = todayISO(), unavailable: string[] = []): { reply: string; date: string } {
  const date = text.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (date && isRealDate(date)) {
    return statusOf(date, today, unavailable) === 'available'
      ? { reply: `${date} is open. Send a request with the form and the host will confirm.`, date }
      : { reply: `${date} is not available. Please pick another date on the calendar.`, date: '' };
  }
  let next = today;
  while (statusOf(next, today, unavailable) !== 'available') next = addDays(next, 1);
  return {
    reply: `The AI assistant is offline, so I can only check dates. Type one as YYYY-MM-DD. The next open date is ${next}.`,
    date: next,
  };
}

async function askGemini(input: Input, key: string, today: string) {
  // The greeting is ours, not the model's: start the history at the first user turn.
  const turns = input.turns.slice(input.turns.findIndex((t) => t.role === 'user'));
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(input, today) }] },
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
    typeof parsed.date === 'string' && isRealDate(parsed.date) && statusOf(parsed.date, today, input.unavailable) === 'available'
      ? parsed.date
      : '';
  return { reply: parsed.reply.slice(0, 1500), date };
}

/** Calls a database function with the public key, plus the host's token if given. */
async function rpc(name: string, authorization?: string): Promise<unknown> {
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
  const response = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, ...(authorization && { Authorization: authorization }) },
    body: '{}',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Database returned ${response.status}`);
  return response.json();
}

export async function handleChat(method: string, raw: string, ip: string, authorization?: string): Promise<ChatResult> {
  if (method !== 'POST') return { status: 405, body: { error: 'Use POST' } };
  if (rateLimited(ip)) return { status: 429, body: { error: 'Too many messages. Wait a minute.' } };
  const input = raw.length <= 30_000 ? parseInput(raw) : null;
  if (!input) return { status: 400, body: { error: 'Invalid message' } };

  if (process.env.VITE_SUPABASE_URL && !input.guide) {
    try {
      // The host assistant needs a signed-in, PIN-unlocked host.
      if (input.admin && (!authorization || (await rpc('pin_status', authorization)) !== 'unlocked'))
        return { status: 401, body: { error: 'Unlock the dashboard to use the host assistant.' } };
      // Never trust availability sent by the browser.
      input.unavailable = (await rpc('unavailable_dates')) as string[];
    } catch (error) {
      console.error('Database check failed:', (error as Error).message);
      return { status: 503, body: { error: 'I cannot check availability right now. Please try again.' } };
    }
  }

  const today = todayISO();
  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      return { status: 200, body: { ...(await askGemini(input, key, today)), ai: true } };
    } catch (error) {
      console.error('Gemini call failed:', (error as Error).message);
    }
  }
  if (input.guide) {
    const reply = 'My AI is offline right now. To check dates, choose "Book a date" on the client page.';
    return { status: 200, body: { reply, date: '', ai: false } };
  }
  if (input.admin) {
    const count = (status: string) => input.schedule.filter((s) => s.status === status).length;
    const reply = `The AI assistant is offline. Upcoming: ${count('pending')} waiting, ${count('confirmed')} confirmed.`;
    return { status: 200, body: { reply, date: '', ai: false } };
  }
  return { status: 200, body: { ...fallbackReply(input.turns[input.turns.length - 1].text, today, input.unavailable), ai: false } };
}
