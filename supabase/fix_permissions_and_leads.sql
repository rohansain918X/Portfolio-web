-- ============================================================================
-- One-shot fix for:
-- 1) `permission denied for table chat_sessions` (explicit service_role grants)
-- 2) `column contact_messages.phone does not exist` (lead fields migration)
--
-- Paste and Run inside Supabase Dashboard -> SQL Editor -> New Query.
-- Safe to run multiple times (idempotent). Keeps public/anon locked out.
-- ============================================================================

alter table public.contact_messages
  add column if not exists phone text check (phone is null or char_length(phone) <= 40),
  add column if not exists project_type text check (project_type is null or char_length(project_type) <= 80),
  add column if not exists timeline text check (timeline is null or char_length(timeline) <= 80),
  add column if not exists budget_range text check (budget_range is null or char_length(budget_range) <= 80);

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

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
