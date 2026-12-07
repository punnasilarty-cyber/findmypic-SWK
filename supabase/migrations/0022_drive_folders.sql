-- Drive folders the admins pull from, shared by every admin's computer. Names and folder ids only, never a token.
create table public.drive_folders (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{10,}$'),
  name text not null check (length(btrim(name)) between 1 and 80),
  added_at timestamptz not null default now()
);
alter table public.drive_folders enable row level security;
create policy drive_folders_staff on public.drive_folders for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
