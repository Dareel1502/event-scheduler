# Project: Slotrr
Goal: an event host shows availability; clients ask an AI bot and send booking requests; host manages them.
Audience: clients on phones; one host/admin.
Stack: React + TypeScript + Vite, Vercel function for Gemini, Supabase project slotrr (akjpiypsjukkppqgmiqx).
Design: white, ink text, blue #1f5fbf accent; mascot: gray puffer fish (two colours only) (src/Mascot.tsx), bot is named Slotrr; Plus Jakarta Sans.
Assumptions: one event per day, Asia/Singapore, requests need host approval, placeholder name/packages.

## Tasks
- [x] Landing pages, Slotrr assistant
- [x] Landing redesign, new logo
- [x] Final polish: hover, transitions, SVG icons
- [x] Client and organizer accounts, per-organizer calendars and links, dashboards, admin approval page
- [ ] User: Supabase sign-up settings, admin email, try the preview, merge redesign into main  <- resume here
- [ ] Reminders, per-organizer packages, password reset, remove old single-host tables (bookings, blocked_dates)

## Open bugs
- None known. Not tested against the live database from a browser; not tested: real Gemini replies.

## Notes for the next session
- Emails are unverified (Confirm email off) and there is no password reset yet.
- Vercel Hobby is non-commercial only.
