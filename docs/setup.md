# Local setup

## Requirements

- Node.js and npm
- A Supabase project
- A Gemini API key for the AI chat assistant

## Install and configure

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

The Gemini model setting is optional. The application uses the configured
fallback model when it is omitted.

Apply `supabase/migrations/0001_init.sql`, `0002_admin_pin.sql`, and
`0003_accounts.sql` to the Supabase project in that order.

Start the development server:

```bash
npm run dev
```

## Verification

Run the tests and production build:

```bash
npm test
npm run build
```
