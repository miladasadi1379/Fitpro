-- ============================================================================
-- FitPro — قابلیت‌های تکمیلی (0004)
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن.
-- پیش‌نیاز: 0001_init.sql، 0002_avatars_bucket.sql، 0003_profiles_columns.sql
-- همه‌ی عبارات idempotent هستند.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- ۱) نقش کاربر (پنل مربی/ادمین)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists role text not null default 'user';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_check') then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('user', 'coach', 'admin'));
  end if;
end $$;

-- آیا کاربر جاری ادمین/مربی است؟ (security definer برای جلوگیری از بازگشتی بودن RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'coach')
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- ۲) اعلان‌های درون‌برنامه‌ای
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null default 'info'
             check (kind in ('info', 'workout', 'nutrition', 'progress', 'weekly_report', 'order', 'support', 'program')),
  title      text not null,
  body       text,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "notifications_all_own" on public.notifications;
create policy "notifications_all_own" on public.notifications
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- ۳) سیستم تیکت پشتیبانی
-- ---------------------------------------------------------------------------
create table if not exists public.support_tickets (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  code       text not null unique,
  subject    text not null,
  category   text not null default 'حساب'
             check (category in ('تمرین', 'تغذیه', 'پرداخت', 'حساب')),
  status     text not null default 'open' check (status in ('open', 'pending', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_tickets_user_idx
  on public.support_tickets (user_id, created_at desc);

create table if not exists public.support_ticket_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.support_tickets (id) on delete cascade,
  author_id   uuid references auth.users (id) on delete set null,
  author_role text not null default 'user' check (author_role in ('user', 'support')),
  body        text not null,
  created_at  timestamptz not null default now()
);

create index if not exists support_ticket_messages_ticket_idx
  on public.support_ticket_messages (ticket_id, created_at asc);

drop trigger if exists support_tickets_set_updated_at on public.support_tickets;
create trigger support_tickets_set_updated_at
  before update on public.support_tickets
  for each row execute function public.set_updated_at();

alter table public.support_tickets enable row level security;
alter table public.support_ticket_messages enable row level security;

-- تیکت: مالک + ادمین/مربی
drop policy if exists "support_tickets_select_own" on public.support_tickets;
create policy "support_tickets_select_own" on public.support_tickets
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "support_tickets_insert_own" on public.support_tickets;
create policy "support_tickets_insert_own" on public.support_tickets
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "support_tickets_update_own" on public.support_tickets;
create policy "support_tickets_update_own" on public.support_tickets
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "support_tickets_delete_own" on public.support_tickets;
create policy "support_tickets_delete_own" on public.support_tickets
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- پیام‌های تیکت: دسترسی از طریق مالکیت تیکت
drop policy if exists "support_messages_select" on public.support_ticket_messages;
create policy "support_messages_select" on public.support_ticket_messages
  for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = support_ticket_messages.ticket_id
      and (t.user_id = (select auth.uid()) or public.is_admin())
  ));

drop policy if exists "support_messages_insert" on public.support_ticket_messages;
create policy "support_messages_insert" on public.support_ticket_messages
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = support_ticket_messages.ticket_id
        and (t.user_id = (select auth.uid()) or public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- ۴) عکس‌های پیشرفت + bucket storage
-- ---------------------------------------------------------------------------
create table if not exists public.progress_photos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  photo_url    text not null,
  storage_path text not null,
  taken_on     date not null default current_date,
  note         text,
  created_at   timestamptz not null default now()
);

create index if not exists progress_photos_user_idx
  on public.progress_photos (user_id, taken_on desc);

alter table public.progress_photos enable row level security;

drop policy if exists "progress_photos_all_own" on public.progress_photos;
create policy "progress_photos_all_own" on public.progress_photos
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public)
values ('progress-photos', 'progress-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "progress_photos_public_read" on storage.objects;
create policy "progress_photos_public_read" on storage.objects
  for select using (bucket_id = 'progress-photos');

drop policy if exists "progress_photos_owner_insert" on storage.objects;
create policy "progress_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "progress_photos_owner_update" on storage.objects;
create policy "progress_photos_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "progress_photos_owner_delete" on storage.objects;
create policy "progress_photos_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- ---------------------------------------------------------------------------
-- ۵) پنل مربی/ادمین — دسترسی‌های اضافه
-- ---------------------------------------------------------------------------

-- پروفایل
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
  for select to authenticated using (public.is_admin());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- برنامه‌های کاربر
drop policy if exists "user_programs_admin" on public.user_programs;
create policy "user_programs_admin" on public.user_programs
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- کاتالوگ برنامه‌ها: ادمین نوشتن دارد
drop policy if exists "programs_admin_write" on public.programs;
create policy "programs_admin_write" on public.programs
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "program_days_admin_write" on public.program_days;
create policy "program_days_admin_write" on public.program_days
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "program_exercises_admin_write" on public.program_exercises;
create policy "program_exercises_admin_write" on public.program_exercises
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- کاتالوگ رژیم: ادمین نوشتن دارد
drop policy if exists "diet_plans_admin_write" on public.diet_plans;
create policy "diet_plans_admin_write" on public.diet_plans
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- سفارش‌ها: ادمین مدیریت دارد
drop policy if exists "orders_admin" on public.orders;
create policy "orders_admin" on public.orders
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items_admin" on public.order_items;
create policy "order_items_admin" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- گزارش هفتگی: ادمین می‌خواند/منتشر می‌کند
drop policy if exists "weekly_reports_select_admin" on public.weekly_reports;
create policy "weekly_reports_select_admin" on public.weekly_reports
  for select to authenticated using (public.is_admin());

-- جلسات/لاگ‌ها: ادمین می‌خواند
drop policy if exists "workout_sessions_select_admin" on public.workout_sessions;
create policy "workout_sessions_select_admin" on public.workout_sessions
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- ۶) گزارش هفتگی خودکار + اعلان
-- ---------------------------------------------------------------------------
create or replace function public.generate_weekly_report(
  p_user_id uuid,
  p_week_started_on date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_week_end   date := p_week_started_on + 6;
  v_program    record;
  v_started    date;
  v_scheduled  int := 0;
  v_done       int := 0;
  v_adherence  int;
  v_avg_cal    numeric;
  v_weight     numeric;
  v_week_no    int;
  v_report_id  uuid;
begin
  if p_user_id <> auth.uid() and not public.is_admin() then
    raise exception 'forbidden';
  end if;

  select * into v_program
  from public.user_programs up
  where up.user_id = p_user_id and up.status = 'active'
  order by up.started_on desc
  limit 1;

  v_started := coalesce(v_program.started_on, p_week_started_on);

  if v_program.id is not null and v_program.program_id is not null then
    select count(*) into v_scheduled
    from public.program_days pd
    where pd.program_id = v_program.program_id
      and pd.week_no = 1
      and not pd.is_rest;
  end if;

  select count(*) into v_done
  from public.workout_sessions ws
  where ws.user_id = p_user_id
    and ws.status = 'done'
    and ws.scheduled_on between p_week_started_on and v_week_end;

  if v_scheduled > 0 then
    v_adherence := least(100, round(v_done::numeric / v_scheduled * 100))::int;
  else
    v_adherence := null;
  end if;

  select avg(daily) into v_avg_cal
  from (
    select sum(ml.calories)::numeric as daily
    from public.meal_logs ml
    where ml.user_id = p_user_id
      and ml.is_done
      and ml.logged_on between p_week_started_on and v_week_end
    group by ml.logged_on
  ) d;

  select bm.weight_kg into v_weight
  from public.body_measurements bm
  where bm.user_id = p_user_id
    and bm.weight_kg is not null
    and bm.measured_on <= v_week_end
  order by bm.measured_on desc
  limit 1;

  v_week_no := greatest(1, ((p_week_started_on - v_started) / 7) + 1);

  insert into public.weekly_reports (
    user_id, user_program_id, week_no, week_started_on,
    weight_kg, adherence_pct, avg_calories, note, published_at
  )
  values (
    p_user_id, v_program.id, v_week_no, p_week_started_on,
    v_weight, v_adherence, round(v_avg_cal)::int, 'گزارش خودکار هفته', now()
  )
  on conflict (user_id, week_started_on) do update set
    user_program_id = excluded.user_program_id,
    week_no         = excluded.week_no,
    weight_kg       = excluded.weight_kg,
    adherence_pct   = excluded.adherence_pct,
    avg_calories    = excluded.avg_calories,
    note            = excluded.note,
    published_at    = now()
  returning id into v_report_id;

  if v_program.id is not null and v_adherence is not null then
    update public.user_programs
    set adherence_pct = v_adherence
    where id = v_program.id;
  end if;

  if exists (
    select 1 from public.notification_settings ns
    where ns.user_id = p_user_id and ns.weekly_report
  ) or not exists (select 1 from public.notification_settings ns where ns.user_id = p_user_id) then
    insert into public.notifications (user_id, kind, title, body, link)
    values (
      p_user_id, 'weekly_report', 'گزارش هفتگی جدید',
      'گزارش هفته‌ی ' || v_week_no::text || ' آماده شد.',
      '/dashboard/progress'
    );
  end if;

  return v_report_id;
end;
$$;

revoke all on function public.generate_weekly_report(uuid, date) from public;
grant execute on function public.generate_weekly_report(uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- ۷) حذف حساب کاربری (security definer — حذف auth.users مالک)
-- ---------------------------------------------------------------------------
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------------------
-- ۸) گزارش هفتگی خودکار برای همه + زمان‌بندی pg_cron (اگر افزونه فعال باشد)
-- ---------------------------------------------------------------------------
create or replace function public.generate_all_weekly_reports(p_week_started_on date default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_week_start date;
begin
  v_week_start := coalesce(
    p_week_started_on,
    ((current_date - 7) - (((extract(dow from (current_date - 7))::int + 1) % 7)))
  );

  for v_user_id in select p.id from public.profiles p loop
    perform public.generate_weekly_report(v_user_id, v_week_start);
  end loop;
end;
$$;

revoke all on function public.generate_all_weekly_reports(date) from public;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'fitpro-weekly-reports',
      '0 3 * * 0',  -- یکشنبه ساعت ۳ صبح (UTC) → برای هفته‌ی گذشته
      'select public.generate_all_weekly_reports()'
    );
  end if;
exception
  when others then
    raise notice 'pg_cron schedule skipped: %', sqlerrm;
end $$;
