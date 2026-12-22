-- ============================================================================
-- Optional Lead Fields Migration for Rohan Sain Portfolio
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor) to store structured
-- quote request fields on `public.contact_messages`.
-- ============================================================================

alter table public.contact_messages
  add column if not exists phone text check (phone is null or char_length(phone) <= 40),
  add column if not exists project_type text check (project_type is null or char_length(project_type) <= 80),
  add column if not exists timeline text check (timeline is null or char_length(timeline) <= 80),
  add column if not exists budget_range text check (budget_range is null or char_length(budget_range) <= 80);
