# Slotrr

Slotrr is an event scheduling application for clients and organizers. It includes
client booking, organizer dashboards, Supabase-backed accounts and scheduling,
and an optional Gemini-powered chat assistant.

## Features

- Three-step client booking flow
- Per-organizer booking links and calendars
- Client and organizer dashboards
- Platform administration
- Supabase authentication and database integration
- Gemini chat API in local development and Vercel deployment

## Tech stack

- React 19 and TypeScript
- Vite
- Supabase
- Gemini API
- Vercel serverless functions

## Getting started

Requirements:

- Node.js and npm
- A Supabase project
- A Gemini API key for AI chat

Install dependencies:

```bash
npm install
```

Create `.env.local` in the project root:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

`GEMINI_MODEL` is optional. Start the app:

```bash
npm run dev
```

## Routes

- `/` - client landing page
- `/#organizers` - organizer landing page
- `/#o/<slug>` - organizer booking page
- `/#dashboard` - client or organizer dashboard
- `/#admin` - platform administration

## Database setup

Apply the SQL files in `supabase/migrations/` to the Supabase project in numeric
order. In Supabase Authentication settings, enable new user sign-ups and disable
email confirmation if that matches your development flow.

To grant platform-admin access:

1. Create the account in Supabase Authentication.
2. Run the following in the SQL Editor, replacing the email:

   ```sql
   insert into public.admins
   select id from auth.users where email = 'you@example.com';
   ```

3. Open `/#admin` and create a PIN.

## Commands

```bash
npm run dev
npm test
npm run build
npm run preview
```

## Documentation

Additional project documentation is available in [docs/](docs/README.md):

- [Local setup](docs/setup.md)
- [Architecture](docs/architecture.md)
