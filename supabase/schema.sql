-- ============================================================================
-- Rohan Sain Portfolio — Supabase Schema
-- Run this entire script inside the Supabase SQL Editor (Dashboard -> SQL Editor).
--
-- Security model:
-- * Row Level Security (RLS) is ENABLED on EVERY table with NO public policies.
-- * All database reads/writes execute strictly in Next.js API routes using
--   `SUPABASE_SERVICE_ROLE_KEY` (server-only).
-- * Live visitor updates use Supabase Realtime Broadcast on an unguessable
--   per-session channel (`chat:<session_id>:<random>`), so the public `anon`
--   key can NEVER query other visitors' chat messages or contact submissions.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Chat sessions
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique,
  token_hash text not null,
  realtime_channel text not null unique,
  mode text not null default 'ai' check (mode in ('ai', 'human', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create index if not exists idx_chat_sessions_last_message_at
  on public.chat_sessions (last_message_at desc);

create index if not exists idx_chat_sessions_short_code
  on public.chat_sessions (short_code);

-- 2. Chat messages
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  sender text not null check (sender in ('visitor', 'ai', 'rohan', 'system')),
  content text not null check (char_length(content) <= 4000),
  telegram_message_id bigint,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_session_created
  on public.chat_messages (session_id, created_at asc);

-- 3. Telegram message ID -> session lookup for reliable native replies
create table if not exists public.telegram_message_links (
  telegram_message_id bigint primary key,
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_telegram_message_links_session
  on public.telegram_message_links (session_id);

-- 4. Contact form submissions (read via password-protected /admin)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 120),
  email text not null check (char_length(email) <= 200),
  message text not null check (char_length(message) <= 3000),
  is_read boolean not null default false,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created_at
  on public.contact_messages (created_at desc);

-- 5. Serverless-safe rate limit buckets
create table if not exists public.rate_limits (
  bucket_key text not null,
  window_start timestamptz not null,
  count integer not null default 1,
  primary key (bucket_key, window_start)
);

-- Keep updated_at current on chat_sessions updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_chat_sessions_updated_at on public.chat_sessions;
create trigger trg_chat_sessions_updated_at
  before update on public.chat_sessions
  for each row execute function public.set_updated_at();

-- Atomic fixed-window rate limiter callable via service role RPC
create or replace function public.check_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  if p_window_seconds <= 0 or p_max_requests <= 0 then
    return false;
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.rate_limits (bucket_key, window_start, count)
  values (p_bucket_key, v_window_start, 1)
  on conflict (bucket_key, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  -- Occasional opportunistic cleanup of stale buckets (> 24h)
  if random() < 0.02 then
    delete from public.rate_limits
    where window_start < now() - interval '24 hours';
  end if;

  return v_count <= p_max_requests;
end;
$$;

-- Restrict RPC execution strictly to service_role
revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- Explicit table grants strictly to service_role (newer Supabase projects tighten default grants)
grant usage on schema public to service_role;
revoke all on table
  public.chat_sessions,
  public.chat_messages,
  public.telegram_message_links,
  public.contact_messages,
  public.rate_limits
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.chat_sessions,
  public.chat_messages,
  public.telegram_message_links,
  public.contact_messages,
  public.rate_limits
to service_role;

-- Enforce RLS with zero anon/authenticated policies (deny-by-default)
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.telegram_message_links enable row level security;
alter table public.contact_messages enable row level security;
alter table public.rate_limits enable row level security;
