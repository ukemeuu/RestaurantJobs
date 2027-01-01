# New database (Supabase) — setup after losing the old account

> **DONE 2027-01-01:** New project created under the ManiPOS Supabase org
> (ukeme146@gmail.com): `https://zxmfdvenehhqwlosmdxb.supabase.co`
> (publishable key in `src/supabaseClient.js`). `NEW_PROJECT_SETUP.sql` has
> been applied (tables + 3 Pot of Jollof seed jobs verified via REST) and the
> live site queries it successfully (jobs 200s, auth reachable — the old
> "cant fetch" login error was the dead project URL). **Everyone must
> re-register on the new database** (same email, new password); old users,
> applications and uploaded CVs from the lost project cannot be recovered.
> To make an admin: register on the site, then set
> `update public.user_roles set role='admin' where id = '<user uuid>';`

**What happened:** the old Supabase project (`sjnfmglvaugydytncgsy`) belonged to a
Google account whose password is lost. The project subdomain no longer resolves,
so that database cannot be recovered from this codebase. Old users/jobs/applications
in it are gone unless exported from that account.

**Good news:** you do not need that account. The site now works without any database
(static listings in `src/staticJobs.js`, including the 3 Pot of Jollof Kitchen jobs),
and a brand-new Supabase project under a new account plugs in with a 2-line change.

## Create the new database (10–15 min)

1. Go to <https://supabase.com> and sign up with a **new** login you control —
   use the GitHub account that owns this repo (`ukemeuu/RestaurantJobs`) or a
   fresh email/password. **Do not** use the lost Google account.
2. **New project** → name it `restaurantjobs`, pick the closest free region
   (e.g. EU West / South Africa if offered), set a strong DB password and save it.
3. Wait for provisioning, then open **SQL Editor → New query**, paste the whole
   contents of `supabase/NEW_PROJECT_SETUP.sql`, and click **Run**.
   (This creates jobs/employers/applications/etc. and seeds the 3 Pot of Jollof jobs.)
4. Optional, only if you use those features: run, in order,
   `supabase/assessment_schema.sql`, `supabase/candidate_premium_schema.sql`,
   `supabase/seed_questions.sql`.
5. Go to **Project Settings → API** and copy:
   - Project URL (`https://<new-ref>.supabase.co`)
   - `anon` / public key
6. Edit `src/supabaseClient.js` — replace `supabaseUrl` and `supabaseAnonKey`
   with the new values (marked with the ⚠️ DEAD PROJECT comment).
7. Deploy (push to `main` on GitHub, or redeploy in Cloudflare Pages).
   Auth (Sign In / employer & candidate registration) and DB-backed jobs,
   applications and CV uploads will work again on the new project.
   Data starts empty — employers/candidates must re-register.

## Meanwhile (no database needed)

- Homepage Featured + `/jobs.html` show the Pot of Jollof Chef / Waiter /
  Kitchen Assistant listings from `src/staticJobs.js`.
- Job detail pages for those roles direct applicants to email
  `applications@restaurantjobs.co.ke` (Zoho — see `CLOUDFLARE_AND_ZOHO_SETUP.md`).
- The listing pages de-duplicate DB rows with the same title + location,
  so once the seed rows exist in the new DB there will be no duplicates.
  Later, you can delete the static copies from `src/staticJobs.js`.
