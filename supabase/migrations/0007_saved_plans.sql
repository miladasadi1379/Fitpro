-- ============================================================================
-- FitPro — برنامه‌های مختصر ذخیره‌شده‌ی کاربر (0007)
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن.
-- پیش‌نیاز: 0001_init.sql
--
-- کاربرد: دکمه‌ی «شروع» در صفحه‌ی «برنامه‌های من» برای هر دوره‌ی خریداری‌شده
-- یک برنامه‌ی مختصر می‌سازد و کاربر می‌تواند آن را همین‌جا ذخیره کند.
-- ============================================================================

create table if not exists public.saved_plans (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null,                                  -- تیتر دوره
  focus      text,                                           -- «پا و باسن»
  items      jsonb not null default '[]'::jsonb,              -- [{name, sets, reps, restSeconds}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, title)
);

comment on table public.saved_plans is
  'برنامه‌های مختصری که کاربر از دوره‌های خریداری‌شده ساخته و ذخیره کرده است';
comment on column public.saved_plans.items is
  'آرایه‌ی حرکات: name، sets، reps، restSeconds';

create index if not exists saved_plans_user_idx
  on public.saved_plans (user_id, created_at desc);

drop trigger if exists saved_plans_set_updated_at on public.saved_plans;
create trigger saved_plans_set_updated_at
  before update on public.saved_plans
  for each row execute function public.set_updated_at();

alter table public.saved_plans enable row level security;

drop policy if exists "saved_plans_all_own" on public.saved_plans;
create policy "saved_plans_all_own" on public.saved_plans
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
