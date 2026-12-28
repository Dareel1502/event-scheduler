import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, isRealDate, statusOf, todayISO, validateBooking } from '../shared/schedule';
import { fallbackReply, handleChat, redact } from '../server/chat';

const today = '2026-12-28';
const good = { name: 'Ana', email: 'ana@example.com', date: '2026-12-29', packageId: 'basic', notes: '' };

test('dates', () => {
  assert.equal(todayISO(new Date('2026-12-27T17:00:00Z')), '2026-12-28');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(isRealDate('2027-02-30'), false);
  assert.equal(statusOf('2026-12-27', today), 'past');
  assert.equal(statusOf(addDays(today, 5), today, [addDays(today, 5)]), 'taken');
});

test('booking validation', () => {
  assert.deepEqual(validateBooking(good, today), {});
  const bad = validateBooking({ name: ' ', email: 'x', date: addDays(today, 5), packageId: 'no', notes: 'a'.repeat(501) }, today, [addDays(today, 5)]);
  assert.equal(Object.keys(bad).length, 5);
});

test('chat guards', async () => {
  delete process.env.GEMINI_API_KEY;
  assert.equal((await handleChat('GET', '', 'a')).status, 405);
  assert.equal((await handleChat('POST', 'nonsense', 'b')).status, 400);
  const long = JSON.stringify({ messages: [{ role: 'user', text: 'a'.repeat(1001) }] });
  assert.equal((await handleChat('POST', long, 'c')).status, 400);
  const ok = JSON.stringify({ messages: [{ role: 'user', text: 'hello' }] });
  assert.equal((await handleChat('POST', ok, 'd')).body.ai, false);
  for (let i = 0; i < 10; i++) await handleChat('POST', ok, 'e');
  assert.equal((await handleChat('POST', ok, 'e')).status, 429);
});

test('redaction and fallback', () => {
  assert.equal(redact('me@x.com +65 9123 4567'), '[email removed] [number removed]');
  assert.equal(redact('is 2027-02-14 free'), 'is 2027-02-14 free');
  assert.equal(fallbackReply(addDays(today, 5), today, [addDays(today, 5)]).date, '');
});

test('host assistant is refused without an unlocked host', async () => {
  const real = globalThis.fetch;
  process.env.VITE_SUPABASE_URL = 'https://db.test';
  globalThis.fetch = async () => Response.json('locked');
  const body = JSON.stringify({ mode: 'admin', messages: [{ role: 'user', text: 'hi' }] });
  try {
    assert.equal((await handleChat('POST', body, 'f')).status, 401);
    assert.equal((await handleChat('POST', body, 'g', 'Bearer stolen')).status, 401);
  } finally {
    globalThis.fetch = real;
    delete process.env.VITE_SUPABASE_URL;
  }
});

test('landing guide answers without the database or a key', async () => {
  delete process.env.GEMINI_API_KEY;
  const body = JSON.stringify({ mode: 'guide', messages: [{ role: 'user', text: 'hi' }] });
  const result = await handleChat('POST', body, 'h');
  assert.equal(result.status, 200);
  assert.match(String(result.body.reply), /Book a date/);
});
