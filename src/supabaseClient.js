import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// ⚠️ DEAD PROJECT: the URL below belonged to a Supabase account signed in
// with a lost Google account. The subdomain no longer resolves, so auth and
// DB-backed jobs fail. The site now degrades gracefully to the static
// listings in src/staticJobs.js (Pot of Jollof Kitchen).
//
// TO MOVE TO A NEW DATABASE (see NEW_DATABASE_SETUP.md):
// 1. Create a NEW Supabase account/project (do NOT use the lost Google login)
// 2. Run supabase/NEW_PROJECT_SETUP.sql in the new project's SQL Editor
// 3. Replace supabaseUrl + supabaseAnonKey below with the new project's
//    Settings → API values. That single change reconnects the whole site.
const supabaseUrl = 'https://sjnfmglvaugydytncgsy.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNqbmZtZ2x2YXVneWR5dG5jZ3N5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkxOTQwNDcsImV4cCI6MjA4NDc3MDA0N30.0uieUUlo20a0Pnkj_dco2H7eUyHQwJMRWh0sH1ueNdg'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
