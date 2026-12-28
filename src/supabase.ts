import { createClient } from '@supabase/supabase-js';

// Both values are public by design. Access is enforced by the database rules.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// sessionStorage: closing the tab signs the host out.
export const supabase = url && key ? createClient(url, key, { auth: { storage: window.sessionStorage } }) : null;
