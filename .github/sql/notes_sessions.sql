-- Notes sync for the Bible reader (session 36h).
-- Run once in the church project (coc-bible-project, buiimjkexunoowtxwrld):
--   Supabase dashboard → SQL Editor → New query → paste this file → Run.
-- Safe to run again: everything is "if not exists" / "or replace".
--
-- One row per notes session. The reader keeps a copy on each device and syncs in the background;
-- the newest edit (updated_at) wins per session. Deleted sessions stay as rows with deleted = true
-- so every device learns about the deletion.

create table if not exists public.notes_sessions (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id          text        not null,                       -- made on the device, e.g. 'n1797812345678'
  title       text        not null default '',
  date        text        not null default '',
  translation text,
  doc         jsonb,                                       -- the Tiptap document; null once deleted
  deleted     boolean     not null default false,
  updated_at  timestamptz not null default now(),          -- time of the last edit, set by the device
  primary key (user_id, id),
  constraint notes_sessions_doc_size check (doc is null or pg_column_size(doc) < 2000000)
);

alter table public.notes_sessions enable row level security;

-- Each person sees and changes only their own notes (anonymous visitors don't sync)
drop policy if exists "notes: read own"   on public.notes_sessions;
drop policy if exists "notes: add own"    on public.notes_sessions;
drop policy if exists "notes: change own" on public.notes_sessions;
drop policy if exists "notes: remove own" on public.notes_sessions;

create policy "notes: read own" on public.notes_sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notes: add own" on public.notes_sessions
  for insert to authenticated with check (user_id = (select auth.uid()) and not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false));
create policy "notes: change own" on public.notes_sessions
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false));
create policy "notes: remove own" on public.notes_sessions
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.notes_sessions to authenticated;
revoke all on public.notes_sessions from anon;
