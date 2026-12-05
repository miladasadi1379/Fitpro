-- ============================================================================
-- FitPro — اسکیمای پایه‌ی داشبورد
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن.
-- پیش‌نیاز: پروژه‌ی Supabase با Auth فعال (ایمیل/گوگل/گیت‌هاب).
-- نکته: همه‌ی جدول‌های کاربر داده‌ی خودشان را با auth.uid() می‌بینند (RLS).
--       جدول‌های کاتالوگ (برنامه/رژیم/محصول) فقط با سرویس‌رول نوشته می‌شوند.
-- ============================================================================

-- بررسی نسخه‌ی سرور (در تب Messages همین SQL Editor چاپ می‌شود)
do $$
begin
  raise notice 'Postgres server_version = %', current_setting('server_version');
end;
$$;

-- ---------------------------------------------------------------------------
-- ۰) تابع مشترک updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===========================================================================
-- ۱) پروفایل و تنظیمات  (صفحه‌ی /dashboard/profile)
-- ===========================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS weight_kg numeric(5,1)
  CHECK (weight_kg BETWEEN 25 AND 400);
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  full_name         text,
  phone             text,
  birth_date        date,
  city              text,
  gender            text check (gender in ('male', 'female')),
  bio               text,
  avatar_url        text,
  height_cm         numeric(5,1) check (height_cm between 80 and 250),
  weight_kg         numeric(5,1) check (weight_kg between 25 and 400),
  target_weight_kg  numeric(5,1) check (target_weight_kg between 25 and 400),
  goal              text check (goal in ('lose', 'muscle', 'fit', 'health')),
  activity_level    text check (activity_level in ('low', 'medium', 'high', 'athlete')),
  weekly_days       smallint check (weekly_days between 0 and 7),
  onboarded         boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on table public.profiles is 'اطلاعات شخصی و اهداف کاربر — یک ردیف به ازای هر auth.users';
comment on column public.profiles.weight_kg is 'آخرین وزن ثبت‌شده؛ تاریخچه در body_measurements';

create table if not exists public.notification_settings (
  user_id            uuid primary key references auth.users (id) on delete cascade,
  workout_reminder   boolean not null default true,
  nutrition_reminder boolean not null default true,
  weekly_report      boolean not null default true,
  sms                boolean not null default false,
  reminder_hour      smallint not null default 19 check (reminder_hour between 0 and 23),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- اندازه‌گیری‌های بدن  (تب «اهداف و بدن» + صفحه‌ی /dashboard/progress)
create table if not exists public.body_measurements (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  measured_on   date not null default current_date,
  weight_kg     numeric(5,1) check (weight_kg between 25 and 400),
  body_fat_pct  numeric(4,1) check (body_fat_pct between 1 and 70),
  waist_cm      numeric(5,1),
  chest_cm      numeric(5,1),
  arm_cm        numeric(5,1),
  thigh_cm      numeric(5,1),
  hip_cm        numeric(5,1),
  note          text,
  created_at    timestamptz not null default now(),
  unique (user_id, measured_on)
);

comment on table public.body_measurements is 'تاریخچه‌ی وزن، درصد چربی و دورها؛ هر کاربر روزی یک ردیف';

-- ===========================================================================
-- ۲) برنامه‌های تمرینی  (صفحه‌ی /dashboard/workouts)
-- ===========================================================================

-- کاتالوگ برنامه‌ها (نوشتن فقط با service_role)
create table if not exists public.programs (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  title          text not null,
  description    text,
  coach_name     text,
  goal           text check (goal in ('lose', 'muscle', 'fit', 'health')),
  level          text check (level in ('beginner', 'intermediate', 'advanced')),
  duration_weeks smallint check (duration_weeks > 0),
  sessions_count smallint check (sessions_count > 0),
  price_toman    integer not null default 0 check (price_toman >= 0),
  cover_url      text,
  is_published   boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.program_days (
  id             uuid primary key default gen_random_uuid(),
  program_id     uuid not null references public.programs (id) on delete cascade,
  week_no        smallint not null default 1 check (week_no > 0),
  day_of_week    smallint not null check (day_of_week between 0 and 6), -- 0=شنبه … 6=جمعه
  label          text not null,                                        -- «شنبه»
  focus          text not null,                                        -- «پا و باسن»
  duration_min   smallint check (duration_min >= 0),
  est_calories   smallint check (est_calories >= 0),
  is_rest        boolean not null default false,
  unique (program_id, week_no, day_of_week)
);

create table if not exists public.program_exercises (
  id               uuid primary key default gen_random_uuid(),
  program_day_id   uuid not null references public.program_days (id) on delete cascade,
  position         smallint not null default 1,
  name             text not null,
  sets             smallint check (sets > 0),
  reps             text,                     -- «۱۰» یا «۴۵ ثانیه» یا «۲۰ دقیقه»
  rest_seconds     smallint check (rest_seconds >= 0),
  note             text,
  unique (program_day_id, position)
);

-- برنامه‌ی خریداری/تخصیص‌یافته به کاربر
create table if not exists public.user_programs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  program_id        uuid references public.programs (id) on delete set null,
  title             text not null,          -- عنوان آزاد برای برنامه‌ی اختصاصی مربی
  coach_name        text,
  goal              text,
  status            text not null default 'active'
                    check (status in ('active', 'completed', 'cancelled')),
  started_on        date not null default current_date,
  ends_on           date,
  adherence_pct     smallint check (adherence_pct between 0 and 100),
  result_note       text,                   -- «۳.۲ کیلوگرم کاهش وزن»
  coach_note        text,
  coach_note_at     timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (ends_on is null or ends_on >= started_on)
);

create index if not exists user_programs_user_status_idx
  on public.user_programs (user_id, status);

-- ===========================================================================
-- ۳) جلسات تمرین و لاگ حرکات  (/dashboard و /dashboard/workouts)
-- ===========================================================================

create table if not exists public.workout_sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  user_program_id  uuid references public.user_programs (id) on delete set null,
  program_day_id   uuid references public.program_days (id) on delete set null,
  scheduled_on     date not null default current_date,
  started_at       timestamptz,
  finished_at      timestamptz,
  duration_min     smallint check (duration_min >= 0),
  calories_burned  smallint check (calories_burned >= 0),
  status           text not null default 'planned'
                   check (status in ('planned', 'in_progress', 'done', 'skipped')),
  note             text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, scheduled_on, program_day_id)
);

create index if not exists workout_sessions_user_date_idx
  on public.workout_sessions (user_id, scheduled_on desc);

-- تیک هر حرکت (منبع تیک‌های صفحه‌ی هفته)
create table if not exists public.exercise_logs (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references public.workout_sessions (id) on delete cascade,
  user_id             uuid not null references auth.users (id) on delete cascade,
  program_exercise_id uuid references public.program_exercises (id) on delete set null,
  exercise_name       text not null,
  set_no              smallint not null default 1 check (set_no > 0),
  reps                smallint check (reps >= 0),
  weight_kg           numeric(6,2) check (weight_kg >= 0),
  is_done             boolean not null default true,
  done_at             timestamptz not null default now(),
  unique (session_id, exercise_name, set_no)
);

create index if not exists exercise_logs_session_idx
  on public.exercise_logs (session_id);

-- رکوردهای شخصی (ردیف‌های «رکوردهای من» در progress)
create table if not exists public.personal_records (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  exercise_name  text not null,
  value          numeric(7,2) not null,
  unit           text not null default 'kg' check (unit in ('kg', 'reps', 'sec')),
  previous_value numeric(7,2),
  achieved_on    date not null default current_date,
  created_at     timestamptz not null default now()
);

create index if not exists personal_records_user_idx
  on public.personal_records (user_id, achieved_on desc);

-- ===========================================================================
-- ۴) تغذیه  (صفحه‌ی /dashboard/nutrition)
-- ===========================================================================

create table if not exists public.diet_plans (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  title             text not null,
  description       text,
  nutritionist_name text,
  kind              text check (kind in ('cut', 'bulk', 'maintain')),
  target_calories   smallint check (target_calories > 0),
  protein_pct       smallint check (protein_pct between 0 and 100),
  carb_pct          smallint check (carb_pct between 0 and 100),
  fat_pct           smallint check (fat_pct between 0 and 100),
  is_published      boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table if not exists public.diet_days (
  id               uuid primary key default gen_random_uuid(),
  diet_plan_id     uuid not null references public.diet_plans (id) on delete cascade,
  day_of_week      smallint not null check (day_of_week between 0 and 6),
  target_calories  smallint not null check (target_calories > 0),
  note             text,
  unique (diet_plan_id, day_of_week)
);

create table if not exists public.diet_meals (
  id            uuid primary key default gen_random_uuid(),
  diet_day_id   uuid not null references public.diet_days (id) on delete cascade,
  position      smallint not null default 1,
  title         text not null,                          -- «صبحانه»
  meal_time     time,
  calories      smallint not null default 0 check (calories >= 0),
  macro_primary text check (macro_primary in ('protein', 'carb', 'fat')),
  unique (diet_day_id, position)
);

create table if not exists public.diet_meal_items (
  id          uuid primary key default gen_random_uuid(),
  meal_id     uuid not null references public.diet_meals (id) on delete cascade,
  position    smallint not null default 1,
  name        text not null,                            -- «املت سه‌تخم‌مرغ»
  amount_text text,                                     -- «۳ عدد» / «۵۰ گرم»
  calories    smallint not null default 0 check (calories >= 0),
  unique (meal_id, position)
);

-- تیک‌خوردن آیتم‌های وعده (هر کاربر روز خودش)
create table if not exists public.meal_logs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  logged_on        date not null default current_date,
  diet_meal_id     uuid references public.diet_meals (id) on delete set null,
  diet_item_id     uuid references public.diet_meal_items (id) on delete set null,
  item_name        text not null,
  calories         smallint not null default 0 check (calories >= 0),
  is_done          boolean not null default true,
  done_at          timestamptz not null default now(),
  unique (user_id, logged_on, diet_item_id)
);

create index if not exists meal_logs_user_date_idx
  on public.meal_logs (user_id, logged_on desc);

-- مصرف آب (لیوان‌های صفحه‌ی تغذیه و کارت داشبورد)
create table if not exists public.water_logs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  logged_on    date not null default current_date,
  glasses      smallint not null default 0 check (glasses between 0 and 30),
  target_glasses smallint not null default 8 check (target_glasses between 1 and 30),
  updated_at   timestamptz not null default now(),
  unique (user_id, logged_on)
);

-- ===========================================================================
-- ۵) خرید و سفارش‌ها  (صفحه‌ی /dashboard/mycart)
-- ===========================================================================

create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  code           text not null unique,                    -- «FP-1024»
  kind           text not null check (kind in ('course', 'supplement', 'service')),
  title          text not null,
  payment_method text,
  price_toman    bigint not null default 0 check (price_toman >= 0),
  status         text not null default 'active'
                 check (status in ('active', 'waiting', 'done', 'cancelled')),
  note           text,
  tracking_code  text,
  placed_on      date not null default current_date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists orders_user_date_idx
  on public.orders (user_id, placed_on desc);

create table if not exists public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  program_id       uuid references public.programs (id) on delete set null,
  title            text not null,
  quantity         smallint not null default 1 check (quantity > 0),
  unit_price_toman bigint not null default 0 check (unit_price_toman >= 0)
);

-- ===========================================================================
-- ۶) گزارش‌های هفتگی  (ردیف‌های «گزارش‌های هفته» در /dashboard/progress)
-- ===========================================================================

create table if not exists public.weekly_reports (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  user_program_id  uuid references public.user_programs (id) on delete set null,
  week_no          smallint not null check (week_no > 0),
  week_started_on  date not null,
  weight_kg        numeric(5,1),
  adherence_pct    smallint check (adherence_pct between 0 and 100),
  avg_calories     smallint check (avg_calories >= 0),
  note             text,
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  unique (user_id, week_started_on)
);

create index if not exists weekly_reports_user_idx
  on public.weekly_reports (user_id, week_started_on desc);

-- ===========================================================================
-- ۷) تریگرها
-- ===========================================================================

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists notification_settings_set_updated_at on public.notification_settings;
create trigger notification_settings_set_updated_at
  before update on public.notification_settings
  for each row execute function public.set_updated_at();

drop trigger if exists programs_set_updated_at on public.programs;
create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function public.set_updated_at();

drop trigger if exists user_programs_set_updated_at on public.user_programs;
create trigger user_programs_set_updated_at
  before update on public.user_programs
  for each row execute function public.set_updated_at();

drop trigger if exists workout_sessions_set_updated_at on public.workout_sessions;
create trigger workout_sessions_set_updated_at
  before update on public.workout_sessions
  for each row execute function public.set_updated_at();

drop trigger if exists diet_plans_set_updated_at on public.diet_plans;
create trigger diet_plans_set_updated_at
  before update on public.diet_plans
  for each row execute function public.set_updated_at();

drop trigger if exists water_logs_set_updated_at on public.water_logs;
create trigger water_logs_set_updated_at
  before update on public.water_logs
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ساخت خودکار پروفایل و تنظیمات اعلان هنگام ثبت‌نام
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '')
  )
  on conflict (id) do nothing;

  insert into public.notification_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- در بعضی پروژه‌های Supabase نقش postgres مالک auth.users نیست و ساخت تریگر روی
-- آن با خطای 42501 (must be owner of relation users) شکست می‌خورد. بلوک زیر آن خطا
-- را می‌گیرد و فقط اخطار می‌دهد تا بقیه‌ی اسکیما حتماً ساخته شود.
do $$
begin
  drop trigger if exists on_auth_user_created on auth.users;
  create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();
exception
  when others then
    raise notice 'on_auth_user_created ساخته نشد [%]: %', sqlstate, sqlerrm;
end;
$$;

-- پر کردن پروفایل/تنظیمات برای کاربرانی که قبل از ساخت تریگر ثبت‌نام کرده‌اند
do $$
begin
  insert into public.profiles (id, full_name)
  select
    u.id,
    nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), '')
  from auth.users u
  on conflict (id) do nothing;

  insert into public.notification_settings (user_id)
  select u.id from auth.users u
  on conflict (user_id) do nothing;
exception
  when insufficient_privilege then
    raise notice 'پرکردن پروفایل کاربران موجود انجام نشد: %', sqlerrm;
end;
$$;

-- ===========================================================================
-- ۸) RLS — هر کاربر فقط داده‌ی خودش
-- ===========================================================================

alter table public.profiles             enable row level security;
alter table public.notification_settings enable row level security;
alter table public.body_measurements    enable row level security;
alter table public.programs             enable row level security;
alter table public.program_days         enable row level security;
alter table public.program_exercises    enable row level security;
alter table public.user_programs        enable row level security;
alter table public.workout_sessions     enable row level security;
alter table public.exercise_logs        enable row level security;
alter table public.personal_records     enable row level security;
alter table public.diet_plans           enable row level security;
alter table public.diet_days            enable row level security;
alter table public.diet_meals           enable row level security;
alter table public.diet_meal_items      enable row level security;
alter table public.meal_logs            enable row level security;
alter table public.water_logs           enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.weekly_reports       enable row level security;

-- پروفایل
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

-- تنظیمات اعلان
drop policy if exists "notification_settings_all_own" on public.notification_settings;
create policy "notification_settings_all_own" on public.notification_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- جدول‌های ساده‌ی «مالک user_id»
do $$
declare
  t text;
begin
  foreach t in array array[
    'body_measurements',
    'user_programs',
    'workout_sessions',
    'exercise_logs',
    'personal_records',
    'meal_logs',
    'water_logs',
    'orders'
  ]
  loop
    execute format('drop policy if exists "%1$s_all_own" on public.%1$I;', t);
    execute format(
      'create policy "%1$s_all_own" on public.%1$I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()));', t);
  end loop;
end;
$$;

-- آیتم‌های سفارش از طریق سفارش مالک
drop policy if exists "order_items_all_own" on public.order_items;
create policy "order_items_all_own" on public.order_items
  for all to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = (select auth.uid())
  ));

-- گزارش‌های هفتگی فقط خواندنی برای کاربر
drop policy if exists "weekly_reports_select_own" on public.weekly_reports;
create policy "weekly_reports_select_own" on public.weekly_reports
  for select to authenticated using (user_id = (select auth.uid()));

-- کاتالوگ‌ها: خواندن برنامه‌های منتشرشده، نوشتن فقط با service_role
drop policy if exists "programs_select_published" on public.programs;
create policy "programs_select_published" on public.programs
  for select to authenticated using (is_published);

drop policy if exists "program_days_select_published" on public.program_days;
create policy "program_days_select_published" on public.program_days
  for select to authenticated using (exists (
    select 1 from public.programs p
    where p.id = program_days.program_id and p.is_published
  ));

drop policy if exists "program_exercises_select_published" on public.program_exercises;
create policy "program_exercises_select_published" on public.program_exercises
  for select to authenticated using (exists (
    select 1
    from public.program_days d
    join public.programs p on p.id = d.program_id
    where d.id = program_exercises.program_day_id and p.is_published
  ));

drop policy if exists "diet_plans_select_published" on public.diet_plans;
create policy "diet_plans_select_published" on public.diet_plans
  for select to authenticated using (is_published);

drop policy if exists "diet_days_select_published" on public.diet_days;
create policy "diet_days_select_published" on public.diet_days
  for select to authenticated using (exists (
    select 1 from public.diet_plans p
    where p.id = diet_days.diet_plan_id and p.is_published
  ));

drop policy if exists "diet_meals_select_published" on public.diet_meals;
create policy "diet_meals_select_published" on public.diet_meals
  for select to authenticated using (exists (
    select 1
    from public.diet_days d
    join public.diet_plans p on p.id = d.diet_plan_id
    where d.id = diet_meals.diet_day_id and p.is_published
  ));

drop policy if exists "diet_meal_items_select_published" on public.diet_meal_items;
create policy "diet_meal_items_select_published" on public.diet_meal_items
  for select to authenticated using (exists (
    select 1
    from public.diet_meals m
    join public.diet_days d on d.id = m.diet_day_id
    join public.diet_plans p on p.id = d.diet_plan_id
    where m.id = diet_meal_items.meal_id and p.is_published
  ));

-- ===========================================================================
-- ۹) نمای خلاصه‌ی امروز (کارت‌های بالای /dashboard)
-- ===========================================================================
create or replace view public.v_daily_activity
with (security_invoker = true)
as
select
  u.id as user_id,
  current_date as day,
  coalesce((select sum(ws.calories_burned)
            from public.workout_sessions ws
            where ws.user_id = u.id
              and ws.scheduled_on = current_date
              and ws.status = 'done'), 0)::int as burned_calories,
  coalesce((select sum(ws.duration_min)
            from public.workout_sessions ws
            where ws.user_id = u.id
              and ws.scheduled_on = current_date
              and ws.status = 'done'), 0)::int as workout_minutes,
  coalesce((select sum(ml.calories)
            from public.meal_logs ml
            where ml.user_id = u.id
              and ml.logged_on = current_date
              and ml.is_done), 0)::int as consumed_calories,
  coalesce((select w.glasses from public.water_logs w
            where w.user_id = u.id and w.logged_on = current_date), 0)::int as water_glasses,
  coalesce((select w.target_glasses from public.water_logs w
            where w.user_id = u.id and w.logged_on = current_date), 8)::int as water_target
from public.profiles u;

comment on view public.v_daily_activity is 'خلاصه‌ی امروز هر کاربر برای کارت‌های داشبورد (با RLS کاربر اجرا می‌شود)';
