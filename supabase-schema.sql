create table public.tactics (
  id uuid default gen_random_uuid() primary key,
  share_id text unique not null,
  name text not null default 'My Tactic',
  players text not null,
  ball text not null,
  created_at timestamptz default now()
);

create index idx_tactics_share_id on public.tactics(share_id);
alter table public.tactics disable row level security;
