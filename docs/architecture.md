# Architecture

## Frontend

The React application is in `src/`. The entry point renders the application
shell, and feature components handle landing pages, booking, dashboards,
authentication, calendars, and chat.

The browser client talks to Supabase using the publishable key configured by
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## API

Vite development middleware and the Vercel serverless function both use
`server/chat.ts` to handle chat requests. This keeps local development and
production behavior aligned.

The Gemini API key remains server-side. Browser code does not receive it.

## Database

Supabase migrations in `supabase/migrations/` define the scheduling, account,
and administration schema. Shared scheduling types and logic live in `shared/`.

## Testing

Tests use Node's test runner through `tsx`. Scheduling behavior tests are in
`tests/`.
