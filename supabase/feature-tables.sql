-- Additional application data for Campus Crush.
-- Run against the project database after reviewing compatibility with your existing schema.
alter table public.profiles add column if not exists profile_prompts jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists created_at timestamptz;
alter table public.profiles alter column created_at set default now();
alter table public.profile_photos add column if not exists position integer default 0;

create table if not exists public.campus_blocks (
  blocker_id text not null,
  blocked_id text not null,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
create table if not exists public.campus_reports (
  id bigint generated always as identity primary key,
  reporter_id text not null,
  reported_id text not null,
  reason text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.campus_verification_requests (
  student_id text primary key,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create table if not exists public.campus_reactions (
  message_id text not null,
  user_id text not null,
  emoji text not null,
  match_id text not null,
  primary key (message_id, user_id)
);
create table if not exists public.campus_receipts (
  message_id text not null,
  reader_id text not null,
  match_id text not null,
  read_at timestamptz not null default now(),
  primary key (message_id, reader_id)
);
