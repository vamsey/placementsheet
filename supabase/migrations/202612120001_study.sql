begin;
create table if not exists public.study_entries (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 entry_key text not null check (length(entry_key) between 1 and 250),
 value text not null check (length(value) <= 16000),
 primary key(user_id,entry_key)
);
create table if not exists public.premium_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 expires_at timestamptz not null
);
alter table public.study_entries enable row level security;
alter table public.premium_access enable row level security;
revoke all on public.study_entries, public.premium_access from anon, authenticated;
grant select, insert, update on public.study_entries to authenticated;
grant select on public.premium_access to authenticated;
create policy own_study on public.study_entries for all to authenticated
 using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_premium on public.premium_access for select to authenticated
 using (user_id = (select auth.uid()) and expires_at > now());
commit;
