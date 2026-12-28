# Event Scheduler

Availability calendar, booking request form and AI booking assistant for an event host.

**Demo mode:** booking requests are saved in the visitor's browser only. The host does not receive them until milestone 2 (Supabase).

## Run it in VS Code
1. Install Node.js 22 or newer.
2. Unzip, then in VS Code choose File > Open Folder > `event-scheduler`.
3. Open Terminal > New Terminal and run `npm install`.
4. Get a free key at https://aistudio.google.com/apikey
5. Copy `.env.example` to `.env.local` and paste the key after `GEMINI_API_KEY=`.
6. Run `npm run dev` and open the address it prints.

Without a key the assistant still checks dates, but does not use AI.

## Commands
- `npm test` runs the tests
- `npm run build` type-checks and builds

## Customize
Business name, packages and sample booked dates are in `shared/schedule.ts`.
The name also appears in the page title in `index.html`.
