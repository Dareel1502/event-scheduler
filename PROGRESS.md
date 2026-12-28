# Project: Slotrr
Goal: an event host shows availability; clients ask an AI bot and send booking requests; host manages them.
Audience: clients on phones; one host/admin.
Stack: React + TypeScript + Vite, Vercel function for Gemini, Supabase project slotrr (akjpiypsjukkppqgmiqx).
Design: white, ink text, cobalt #3448e0 accent; Plus Jakarta Sans.
Assumptions: one event per day, Asia/Singapore, requests need host approval, placeholder name/packages.

## Tasks
- [x] Booking flow, dashboard, AI assistants, Slotrr design
- [x] Supabase tables, access rules, host password + PIN (rules tested in SQL)
- [ ] Create host account and PIN, then deploy on Vercel  <- resume here
- [ ] Email notifications

## Open bugs
- None known. Not tested: real Gemini replies from this workspace, live Vercel site, real browser sign-in against Supabase.

## Notes for the next session
- Vercel Hobby is non-commercial only.
- Booking spam limits: 3 pending per email, 30 requests per hour overall.
