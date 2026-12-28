# Slotrr

Smart event scheduling: 3-step client booking, host dashboard and AI assistants.

- Booking page: `/`
- Host dashboard: `/#admin` (email, password, then 6-digit PIN)

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Gemini key and the two Supabase values.
3. `npm run dev`

## Create the host account
1. Supabase dashboard > Authentication > Users > Add user (tick Auto Confirm).
2. In the SQL Editor run, with your email:
   `insert into public.admins select id from auth.users where email = 'you@example.com';`
3. Authentication > Sign In / Providers: turn off "Allow new users to sign up".
4. Open `/#admin` straight away and create your PIN.

Forgot the PIN? In the SQL Editor: `delete from private.admin_pins;` then set a new one.

## Database
The SQL is in `supabase/migrations/`. Package ids are also listed in the `bookings` table rule.

## Commands
`npm test`, `npm run build`
