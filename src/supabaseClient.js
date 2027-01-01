import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// Live Supabase project (created 2027-01-01 after the original project's
// Google account was lost — see NEW_DATABASE_SETUP.md). Schema was applied
// from supabase/NEW_PROJECT_SETUP.sql. The site also degrades gracefully to
// the static listings in src/staticJobs.js if this project is unavailable.
const supabaseUrl = 'https://zxmfdvenehhqwlosmdxb.supabase.co'
const supabaseAnonKey = 'sb_publishable_XX-g878q5WrqYqfmfNV0xQ_xQgo83oM'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
