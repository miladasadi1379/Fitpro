-- ============================================================================
--  هم‌راستا کردن جدول public.profiles با اسکیمای اصلی
--
--  این جدول از قبل (با ستون‌های کم) در دیتابیس وجود داشته و چون
--  migration اصلی از «create table if not exists» استفاده می‌کند،
--  ستون‌های جدید هرگز اضافه نشده‌اند. این فایل ستون‌های گم‌شده را
--  به‌صورت idempotent اضافه می‌کند.
--
--  یک‌بار در Supabase → SQL Editor اجرا کنید.
-- ============================================================================

alter table public.profiles
  add column if not exists phone             text,
  add column if not exists birth_date        date,
  add column if not exists city              text,
  add column if not exists gender            text,
  add column if not exists bio               text,
  add column if not exists avatar_url        text,
  add column if not exists height_cm         numeric(5,1),
  add column if not exists target_weight_kg  numeric(5,1),
  add column if not exists goal              text,
  add column if not exists activity_level    text,
  add column if not exists weekly_days       smallint,
  add column if not exists onboarded         boolean not null default false,
  add column if not exists created_at        timestamptz not null default now();

-- مقادیر پیش‌فرض برای ردیف‌های موجود
update public.profiles
set onboarded = false
where onboarded is null;

update public.profiles
set created_at = coalesce(created_at, updated_at, now())
where created_at is null;

-- محدودیت‌ها (فقط اگر از قبل وجود نداشته باشند)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_gender_check'
  ) then
    alter table public.profiles
      add constraint profiles_gender_check
      check (gender in ('male', 'female'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_goal_check'
  ) then
    alter table public.profiles
      add constraint profiles_goal_check
      check (goal in ('lose', 'muscle', 'fit', 'health'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_activity_level_check'
  ) then
    alter table public.profiles
      add constraint profiles_activity_level_check
      check (activity_level in ('low', 'medium', 'high', 'athlete'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_height_cm_check'
  ) then
    alter table public.profiles
      add constraint profiles_height_cm_check
      check (height_cm between 80 and 250);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_target_weight_kg_check'
  ) then
    alter table public.profiles
      add constraint profiles_target_weight_kg_check
      check (target_weight_kg between 25 and 400);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_weekly_days_check'
  ) then
    alter table public.profiles
      add constraint profiles_weekly_days_check
      check (weekly_days between 0 and 7);
  end if;
end $$;

-- اطمینان از وجود سیاست‌های RLS
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
