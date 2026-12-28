# Slotrr

Smart event scheduling.

3-step client booking, host dashboard and AI assistants for an event host.

- Client page: `/`
- Host dashboard: `/#admin` (no login yet)

**Demo mode:** all data is saved in one browser only. Supabase is the next milestone.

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
Business name and packages are in `shared/schedule.ts`; sample bookings are in `src/store.ts`.
The name and logo also appear in `index.html` and `src/App.tsx`.
