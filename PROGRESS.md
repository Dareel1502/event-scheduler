# Project: Event Scheduler
Goal: an event host shows availability; clients ask an AI bot and send booking requests; host manages them.
Audience: clients on phones; one host/admin.
Stack: React + TypeScript + Vite, Vercel function for Gemini, Supabase (milestone 2).
Design: ink on warm paper, plum accent, marigold highlights; Fraunces + Karla.
Assumptions: one event per day, Asia/Singapore, requests need host approval, placeholder name/packages.

## Tasks
- [x] M1: calendar, booking form, AI booking bot
- [x] UX: 3-step booking, floating chat
- [x] Admin (demo mode): approve/decline/cancel, block dates, copy reply, host assistant
- [ ] M2: Supabase (tables + RLS), server-side booking validation, admin login, server reads availability  <- resume here
- [ ] M3: deploy to Vercel, email notifications

## Open bugs
- None known. Not tested: real Gemini replies (no key yet), Vercel deploy.
- To decide: same-day requests are currently allowed.

## Notes for the next session
- Gemini free tier uses prompts to improve Google products: never send client names/contacts to it.
- Demo data lives in src/store.ts; replace with Supabase in M2. Hide the dashboard link from clients then.
