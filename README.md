# Slotrr

Smart event scheduling: 3-step client booking, host dashboard and AI assistants.

- Landing: `/` (clients) and `/#organizers`
- Booking link per organizer: `/#o/<slug>`
- Client and organizer dashboard: `/#dashboard`
- Platform admin: `/#admin` (password, then PIN)

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Gemini key and the two Supabase values.
3. `npm run dev`

## Supabase settings
Authentication > Sign In / Providers: turn ON "Allow new users to sign up" and turn OFF "Confirm email".

## Make the admin
1. Create the account under Authentication > Users.
2. SQL Editor: `insert into public.admins select id from auth.users where email = 'you@example.com';`
3. Open `/#admin` and create your PIN.

## Database
The SQL is in `supabase/migrations/`. Package ids are also listed in the `reservations` table rule.

## Commands
`npm test`, `npm run build`
