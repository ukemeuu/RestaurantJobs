-- =====================================================================
-- RestaurantJobs Kenya — consolidated schema for a NEW Supabase project
-- (created 2026-12-30 after the original project's account was lost)
--
-- How to use:
--   1. Create a new Supabase project (NEW account, not the lost Google one)
--   2. Open SQL Editor → New query → paste this whole file → Run
--   3. Put the new Project URL + anon key into src/supabaseClient.js
--   4. Optional extras (run afterwards, in this order):
--        assessment_schema.sql, candidate_premium_schema.sql,
--        seed_questions.sql
-- (Recruiter programme removed 2027-01-01 — no recruiter role/tables.)
--
-- NOTE: this consolidates the FINAL column layout from the incremental
-- migrations in this folder (jobs.logo_url, employers.company_name, ...).
-- Old user/job data from the lost project cannot be recovered from here.
-- =====================================================================

create extension if not exists "uuid-ossp";

-- ---------- user_roles (must exist before jobs policies) ----------
create table if not exists public.user_roles (
  id uuid references auth.users(id) primary key,
  role text not null check (role in ('admin', 'employer', 'candidate')),
  created_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;
drop policy if exists "Users can read own role" on public.user_roles;
create policy "Users can read own role" on public.user_roles
  for select using (auth.uid() = id);
drop policy if exists "Users can insert own role" on public.user_roles;
create policy "Users can insert own role" on public.user_roles
  for insert with check (auth.uid() = id);
-- NOTE: do NOT add an "admins read all user_roles" policy — querying
-- user_roles inside its own policy causes infinite recursion in RLS.
-- Use the security-definer helper below in policies on OTHER tables.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles
                     where id = auth.uid() and role = 'admin') $$;

-- ---------- employers ----------
create table if not exists public.employers (
  id uuid references auth.users(id) primary key,
  org_name text,
  company_name text,
  logo_url text,
  branches text,
  staff_count text,
  poc_name text,
  poc_email text,
  poc_phone text,
  subscription_status text default 'free',
  created_at timestamptz not null default now()
);
alter table public.employers enable row level security;
drop policy if exists "Employers can view their own profile" on public.employers;
create policy "Employers can view their own profile" on public.employers
  for select using (auth.uid() = id);
drop policy if exists "Employers can update their own profile" on public.employers;
create policy "Employers can update their own profile" on public.employers
  for update using (auth.uid() = id);
drop policy if exists "Employers can insert their own profile" on public.employers;
create policy "Employers can insert their own profile" on public.employers
  for insert with check (true);
drop policy if exists "Admins can view all employers" on public.employers;
create policy "Admins can view all employers" on public.employers
  for select using (public.is_admin());

-- ---------- jobs ----------
create table if not exists public.jobs (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  title text not null,
  type text not null,
  location text not null,
  description text not null,
  employer_id uuid references auth.users(id),
  company_name text,
  source text default 'employer', -- 'employer' | 'internal' | 'static'
  status text default 'published', -- published | approved | pending
  logo_url text,
  salary_min integer,
  salary_max integer,
  experience_level text, -- Entry | Mid | Senior | Executive
  is_paid boolean default false,
  features jsonb default '{}'::jsonb,
  payment_ref text,
  sticky_until timestamptz
);
alter table public.jobs enable row level security;
drop policy if exists "Public jobs are viewable by everyone" on public.jobs;
create policy "Public jobs are viewable by everyone" on public.jobs
  for select using (true);
drop policy if exists "Admins and Employers can insert jobs" on public.jobs;
create policy "Admins and Employers can insert jobs" on public.jobs
  for insert with check (
    auth.uid() = employer_id
    or exists (select 1 from public.user_roles
               where id = auth.uid() and role in ('admin', 'employer'))
  );
drop policy if exists "Employers can update their own jobs" on public.jobs;
create policy "Employers can update their own jobs" on public.jobs
  for update using (
    auth.uid() = employer_id
    or exists (select 1 from public.user_roles
               where id = auth.uid() and role = 'admin')
  );
drop policy if exists "Employers and Admins can delete jobs" on public.jobs;
create policy "Employers and Admins can delete jobs" on public.jobs
  for delete using (
    auth.uid() = employer_id
    or exists (select 1 from public.user_roles
               where id = auth.uid() and role = 'admin')
  );
create index if not exists idx_jobs_sticky
  on public.jobs (sticky_until desc nulls last, created_at desc);

-- ---------- applications ----------
create table if not exists public.applications (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamptz not null default now(),
  job_id uuid references public.jobs(id),
  candidate_id uuid references auth.users(id),
  name text not null,
  email text not null,
  phone text,
  location text,
  desired_position text,
  experience text,
  position text not null,
  reason text,
  cover_letter text,
  resume_url text,
  consent_share_cv boolean not null default false,
  consent_job_alerts boolean not null default false,
  account_created boolean not null default false,
  status text default 'new'
);
alter table public.applications enable row level security;
drop policy if exists "Anyone can submit an application" on public.applications;
create policy "Anyone can submit an application" on public.applications
  for insert with check (true);
drop policy if exists "Employers can view applications for their jobs" on public.applications;
create policy "Employers can view applications for their jobs" on public.applications
  for select using (
    exists (select 1 from public.jobs
            where jobs.id = applications.job_id and jobs.employer_id = auth.uid())
  );
drop policy if exists "Candidates can view own applications" on public.applications;
create policy "Candidates can view own applications" on public.applications
  for select using (auth.uid() = candidate_id);
drop policy if exists "Admins can view all applications" on public.applications;
create policy "Admins can view all applications" on public.applications
  for select using (public.is_admin());

-- ---------- hiring_requests ----------
create table if not exists public.hiring_requests (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamptz not null default now(),
  employer_id uuid references auth.users(id),
  title text not null,
  type text,
  duration text,
  salary text,
  experience_level text,
  start_date text,
  org_name text,
  contact_name text,
  contact_email text,
  contact_phone text,
  add_ons jsonb default '[]'::jsonb,
  status text default 'new_lead'
);
alter table public.hiring_requests enable row level security;
drop policy if exists "Everyone can insert requests" on public.hiring_requests;
create policy "Everyone can insert requests" on public.hiring_requests
  for insert with check (true);
drop policy if exists "Employers can view their own requests" on public.hiring_requests;
create policy "Employers can view their own requests" on public.hiring_requests
  for select using (auth.uid() = employer_id);
drop policy if exists "Admins can view all hiring requests" on public.hiring_requests;
create policy "Admins can view all hiring requests" on public.hiring_requests
  for select using (public.is_admin());

-- ---------- saved_jobs ----------
create table if not exists public.saved_jobs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) not null,
  job_id uuid references public.jobs(id) not null,
  created_at timestamptz not null default now(),
  unique (user_id, job_id)
);
alter table public.saved_jobs enable row level security;
drop policy if exists "Users can view their own saved jobs" on public.saved_jobs;
create policy "Users can view their own saved jobs" on public.saved_jobs
  for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own saved jobs" on public.saved_jobs;
create policy "Users can insert their own saved jobs" on public.saved_jobs
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own saved jobs" on public.saved_jobs;
create policy "Users can delete their own saved jobs" on public.saved_jobs
  for delete using (auth.uid() = user_id);

-- ---------- candidate_profiles ----------
create table if not exists public.candidate_profiles (
  id uuid references auth.users(id) primary key,
  full_name text,
  email text,
  phone text,
  location text,
  resume_url text,
  created_at timestamptz not null default now()
);
alter table public.candidate_profiles enable row level security;
drop policy if exists "Candidates can manage own profile" on public.candidate_profiles;
create policy "Candidates can manage own profile" on public.candidate_profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- ---------- storage buckets ----------
-- resumes: PRIVATE (CVs only via signed URLs for admin / owning employer / candidate)
-- logos: public (company logos are shown on job cards)
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false), ('logos', 'logos', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public Access" on storage.objects;
drop policy if exists "Public Upload" on storage.objects;
drop policy if exists "Logos public read" on storage.objects;
drop policy if exists "Logos authenticated upload" on storage.objects;
drop policy if exists "Resumes upload" on storage.objects;
drop policy if exists "Resumes restricted read" on storage.objects;
create policy "Logos public read" on storage.objects
  for select using (bucket_id = 'logos');
create policy "Logos authenticated upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'logos');
create policy "Resumes upload" on storage.objects
  for insert with check (bucket_id = 'resumes');
create policy "Resumes restricted read" on storage.objects
  for select to authenticated using (
    bucket_id = 'resumes' and (
      owner = auth.uid()
      or public.is_admin()
      or exists (select 1 from public.applications a
                 left join public.jobs j on j.id = a.job_id
                 where (a.resume_url = storage.objects.name or a.resume_url = 'resumes/' || storage.objects.name)
                   and (a.candidate_id = auth.uid() or j.employer_id = auth.uid()))
    ));

-- =====================================================================
-- SEED: Pot of Jollof Kitchen opening-team jobs (Woodvale, Westlands)
-- employer_id is null until a real employer account is created for them.
-- The website de-duplicates these against src/staticJobs.js by
-- title + location, so showing both is safe.
-- =====================================================================
insert into public.jobs (title, company_name, type, location, description,
                         experience_level, status, source, features)
select * from (values
  ('Chefs – Pot of Jollof Kitchen', 'Pot of Jollof Kitchen', 'Full-time',
   'Woodvale, Westlands, Nairobi',
   'Pot of Jollof Kitchen is opening soon in Woodvale, Westlands, Nairobi, and we are hiring Chefs to join the opening team. Email your CV to applications@restaurantjobs.co.ke with the subject "Chefs – Pot of Jollof Kitchen application".',
   'Mid', 'published', 'internal', '{"highlight": true}'::jsonb),
  ('Waiters – Pot of Jollof Kitchen', 'Pot of Jollof Kitchen', 'Full-time',
   'Woodvale, Westlands, Nairobi',
   'Pot of Jollof Kitchen is opening soon in Woodvale, Westlands, Nairobi, and we are hiring Waiters to join the opening team. Email your CV to applications@restaurantjobs.co.ke with the subject "Waiters – Pot of Jollof Kitchen application".',
   'Entry', 'published', 'internal', '{"highlight": true}'::jsonb),
  ('Kitchen Assistants – Pot of Jollof Kitchen', 'Pot of Jollof Kitchen', 'Full-time',
   'Woodvale, Westlands, Nairobi',
   'Pot of Jollof Kitchen is opening soon in Woodvale, Westlands, Nairobi, and we are hiring Kitchen Assistants to join the opening team. Email your CV to applications@restaurantjobs.co.ke with the subject "Kitchen Assistants – Pot of Jollof Kitchen application".',
   'Entry', 'published', 'internal', '{"highlight": true}'::jsonb)
) as v(title, company_name, type, location, description,
        experience_level, status, source, features)
where not exists (
  select 1 from public.jobs j
  where j.title = v.title and j.location = v.location
);
