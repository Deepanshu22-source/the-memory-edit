-- Optional Supabase Schema for Production Cloud Persistence
-- Run this in the Supabase SQL Editor when connecting NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY

create table if not exists public.tme_store_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.tme_store_state enable row level security;

-- Service role key bypasses RLS for Next.js server routes.
-- Also optionally create a public storage bucket named "magazine-covers" for admin image uploads.
