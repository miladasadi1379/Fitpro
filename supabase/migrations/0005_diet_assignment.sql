-- ============================================================================
-- FitPro — تخصیص رژیم غذایی به کاربر (0005)
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن.
-- پیش‌نیاز: 0001_init.sql
-- ============================================================================

create table if not exists public.user_diet_plans (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  diet_plan_id  uuid not null references public.diet_plans (id) on delete cascade,
  title         text not null,
  started_on    date not null default current_date,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, diet_plan_id)
);

create index if not exists user_diet_plans_user_idx
  on public.user_diet_plans (user_id, is_active);

alter table public.user_diet_plans enable row level security;

drop policy if exists "user_diet_plans_all_own" on public.user_diet_plans;
create policy "user_diet_plans_all_own" on public.user_diet_plans
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop trigger if exists user_diet_plans_set_updated_at on public.user_diet_plans;
create trigger user_diet_plans_set_updated_at
  before update on public.user_diet_plans
  for each row execute function public.set_updated_at();

-- دسترسی ادمین/مربی برای مشاهده‌ی همه‌ی تخصیص‌ها
drop policy if exists "user_diet_plans_select_admin" on public.user_diet_plans;
create policy "user_diet_plans_select_admin" on public.user_diet_plans
  for select to authenticated using (public.is_admin());
