-- ============================================================================
-- FitPro — ارتقای پنل مدیریت (0018)
-- اجرا: Supabase → SQL Editor → کل فایل را پیست و Run کن.
-- پیش‌نیاز: 0001, 0004, 0005, 0006, 0009, 0011, 0012, 0013, 0016, 0017
--
-- چه چیزی اضافه می‌کند؟
--   • ستون تصویر برای رژیم‌ها + پیوست پیام‌های گفتگو
--   • باکت‌های ذخیره‌سازی برای آپلود تصویر پنل و فایل‌های گفتگو
--   • دسترسی دانش‌آموز به گفتگوی خودش با مربی (چت داشبورد کاربر)
--   • اجازه‌ی نوشتن ادمین/مربی برای برنامه‌ها، روزها، حرکات و وعده‌ها
--   • رمز پنل قابل تغییر (جدول admin_gate)
--   • دانش‌آموزان نمونه با خرید برنامه، جلسات تمرین و گزارش هفتگی
-- ============================================================================

-- ---------------------------------------------------------------------------
-- ۱) ستون‌های تازه
-- ---------------------------------------------------------------------------
alter table public.diet_plans
  add column if not exists cover_url text;

alter table public.admin_messages
  add column if not exists attachment_url  text,
  add column if not exists attachment_name text,
  add column if not exists attachment_type text;

-- پیام فقط-فایل هم مجاز باشد
alter table public.admin_messages alter column body drop not null;

-- در صورت اجرا نشدن 0016، درشت‌مغذی‌ها را بساز
alter table public.diet_meal_items add column if not exists protein_g smallint;
alter table public.diet_meal_items add column if not exists carb_g    smallint;
alter table public.diet_meal_items add column if not exists fat_g     smallint;

-- ---------------------------------------------------------------------------
-- ۲) رمز پنل قابل تغییر (هش SHA-256؛ مقدار اولیه از ADMIN_PASSWORD یا ۱۳۷۹)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_gate (
  id            integer primary key default 1 check (id = 1),
  password_hash text not null,
  updated_at    timestamptz not null default now()
);

alter table public.admin_gate enable row level security;

drop policy if exists "admin_gate_staff" on public.admin_gate;
create policy "admin_gate_staff" on public.admin_gate
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- ۳) باکت‌های ذخیره‌سازی
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('admin-media', 'admin-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('chat-files', 'chat-files', true)
on conflict (id) do nothing;

do $storage$
begin
  -- خواندن عمومی تصاویر پنل و فایل‌های گفتگو
  drop policy if exists "admin_media_read" on storage.objects;
  create policy "admin_media_read" on storage.objects
    for select using (bucket_id = 'admin-media');

  drop policy if exists "chat_files_read" on storage.objects;
  create policy "chat_files_read" on storage.objects
    for select using (bucket_id = 'chat-files');

  -- نوشتن تصاویر پنل فقط برای ادمین/مربی
  drop policy if exists "admin_media_write" on storage.objects;
  create policy "admin_media_write" on storage.objects
    for all to authenticated
    using (bucket_id = 'admin-media' and public.is_admin())
    with check (bucket_id = 'admin-media' and public.is_admin());

  -- هر کاربر فقط داخل پوشه‌ی شناسه‌ی خودش فایل گفتگو می‌گذارد
  drop policy if exists "chat_files_insert" on storage.objects;
  create policy "chat_files_insert" on storage.objects
    for insert to authenticated
    with check (
      bucket_id = 'chat-files'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    );

  drop policy if exists "chat_files_delete" on storage.objects;
  create policy "chat_files_delete" on storage.objects
    for delete to authenticated
    using (
      bucket_id = 'chat-files'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    );
exception
  when others then
    raise notice 'storage policy skipped: %', sqlerrm;
end
$storage$;

-- ---------------------------------------------------------------------------
-- ۴) دسترسی دانش‌آموز به گفتگوی خودش (چت داشبورد کاربر)
-- ---------------------------------------------------------------------------
create or replace function public.owns_conversation(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_conversations c
    where c.id = cid and c.student_id = auth.uid()
  );
$$;

revoke all on function public.owns_conversation(uuid) from public;
grant execute on function public.owns_conversation(uuid) to authenticated;

drop policy if exists "admin_conversations_own" on public.admin_conversations;
create policy "admin_conversations_own" on public.admin_conversations
  for select to authenticated using (student_id = (select auth.uid()));

drop policy if exists "admin_conversations_own_insert" on public.admin_conversations;
create policy "admin_conversations_own_insert" on public.admin_conversations
  for insert to authenticated with check (student_id = (select auth.uid()));

-- دانش‌آموز بتواند زمان آخرین پیام و شمارنده‌ی خوانده‌نشده‌ی گفتگوی خودش را به‌روز کند
drop policy if exists "admin_conversations_own_update" on public.admin_conversations;
create policy "admin_conversations_own_update" on public.admin_conversations
  for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

drop policy if exists "admin_messages_own" on public.admin_messages;
create policy "admin_messages_own" on public.admin_messages
  for select to authenticated using (public.owns_conversation(conversation_id));

drop policy if exists "admin_messages_own_insert" on public.admin_messages;
create policy "admin_messages_own_insert" on public.admin_messages
  for insert to authenticated
  with check (
    public.owns_conversation(conversation_id)
    and author_role = 'student'
    and author_id = (select auth.uid())
  );

-- ---------------------------------------------------------------------------
-- ۵) نوشتن ادمین/مربی برای برنامه‌ها و رژیم‌ها
-- ---------------------------------------------------------------------------
do $policies$
declare
  t text;
begin
  foreach t in array array[
    'programs',
    'program_days',
    'program_exercises',
    'diet_plans',
    'diet_days',
    'diet_meals',
    'diet_meal_items',
    'user_programs'
  ]
  loop
    if to_regclass('public.' || t) is not null and to_regprocedure('public.is_admin()') is not null then
      execute format('drop policy if exists "%s_staff_write" on public.%I', t, t);
      execute format(
        'create policy "%s_staff_write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
        t, t
      );
    end if;
  end loop;
end
$policies$;

-- ---------------------------------------------------------------------------
-- ۶) دانش‌آموزان نمونه + خرید برنامه + تمرین + گزارش + گفتگو
--    رمز ورود همه: Fitpro1234
-- ---------------------------------------------------------------------------
do $seed$
declare
  r            record;
  v_id         uuid;
  v_hash       text;
  v_p1         uuid;
  v_t1         text;
  v_p2         uuid;
  v_t2         text;
  v_day        uuid;
  v_conv       uuid;
  w            int;
  d            int;
  v_date       date;
  v_week       int;
  v_start      date;
  v_weight     numeric(5,1);
  v_dur        int;
begin
  perform set_config('search_path', 'public, extensions, pg_temp', true);

  -- برنامه‌ی تمرینی موجود را بردار (اگر نبود، دو نمونه بساز)
  select id, title into v_p1, v_t1 from public.programs order by created_at asc limit 1;
  select id, title into v_p2, v_t2 from public.programs order by created_at asc offset 1 limit 1;

  if v_p1 is null then
    insert into public.programs (slug, title, description, coach_name, goal, level, duration_weeks, sessions_count, price_toman, is_published)
    values ('sample-full-body', 'برنامه‌ی تمام‌بدن مبتدی', 'سه جلسه در هفته برای شروع قدرتی.', 'مهدی رضایی', 'fit', 'beginner', 4, 12, 490000, true)
    returning id, title into v_p1, v_t1;

    insert into public.program_days (program_id, week_no, day_of_week, label, focus, duration_min, est_calories)
    values (v_p1, 1, 0, 'شنبه', 'بالاتنه', 45, 320)
    returning id into v_day;
    insert into public.program_exercises (program_day_id, position, name, sets, reps, rest_seconds)
    values (v_day, 1, 'پرس سینه دمبل', 3, '۱۰', 60),
           (v_day, 2, 'زیربغل سیم‌کش', 3, '۱۲', 60),
           (v_day, 3, 'پلانک', 3, '۴۵ ثانیه', 45);
  end if;

  for r in
    select * from (values
      ('sara.ahmadi@fitpro.demo',    'سارا احمدی',     '09121110001', 'تهران',  'female', 'lose',   26),
      ('reza.karimi@fitpro.demo',    'رضا کریمی',      '09121110002', 'اصفهان', 'male',   'muscle', 54),
      ('niloofar.tm@fitpro.demo',    'نیلوفر تیموری',  '09121110003', 'شیراز',  'female', 'fit',    12),
      ('amir.hosseini@fitpro.demo',  'امیر حسینی',     '09121110004', 'تبریز',  'male',   'health', 80),
      ('mahsa.rahimi@fitpro.demo',   'مهسا رحیمی',     '09121110005', 'کرج',    'female', 'lose',    6)
    ) as t(email, full_name, phone, city, gender, goal, days_ago)
  loop
    select id into v_id from auth.users where email = r.email limit 1;

    if v_id is null then
      v_id := gen_random_uuid();
      begin
        v_hash := crypt('Fitpro1234', gen_salt('bf', 10));
      exception when others then
        v_hash := null;
      end;

      if v_hash is null then
        raise notice 'pgcrypto در دسترس نیست؛ دانش‌آموز % ساخته نشد.', r.email;
        continue;
      end if;

      begin
        insert into auth.users (
          instance_id, id, aud, role, email, encrypted_password,
          email_confirmed_at, created_at, updated_at,
          raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
        ) values (
          '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
          r.email, v_hash, now(), now(), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false, false
        );
      exception when others then
        raise notice 'ساخت کاربر % ناموفق: %', r.email, sqlerrm;
        continue;
      end;

      begin
        if exists (
          select 1 from information_schema.columns
          where table_schema = 'auth' and table_name = 'identities' and column_name = 'provider_id'
        ) then
          execute 'insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
                   values ($1, $2, $3, ''email'', now(), now(), now())'
            using v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', r.email);
        else
          execute 'insert into auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
                   values ($1, $2, $3, ''email'', now(), now(), now())'
            using v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', r.email);
        end if;
      exception when others then
        raise notice 'identity % ساخته نشد: %', r.email, sqlerrm;
      end;
    end if;

    insert into public.profiles (id, full_name, phone, city, gender, goal, weekly_days, onboarded, role, created_at)
    values (v_id, r.full_name, r.phone, r.city, r.gender, r.goal, 4, true, 'user', now() - (r.days_ago || ' days')::interval)
    on conflict (id) do update
      set full_name = excluded.full_name,
          phone     = excluded.phone,
          city      = excluded.city,
          gender    = excluded.gender,
          goal      = excluded.goal,
          onboarded = true,
          role      = coalesce(profiles.role, 'user');

    -- خرید برنامه (یکی یا دو تا)
    if not exists (select 1 from public.user_programs up where up.user_id = v_id and up.program_id = v_p1) then
      insert into public.user_programs (user_id, program_id, title, coach_name, goal, status, started_on, ends_on, adherence_pct)
      values (v_id, v_p1, v_t1, 'مهدی رضایی', r.goal, 'active', current_date - 9, current_date + 19, 62 + floor(random() * 30)::int);
    end if;

    if v_p2 is not null
       and (r.goal in ('muscle', 'fit'))
       and not exists (select 1 from public.user_programs up where up.user_id = v_id and up.program_id = v_p2) then
      insert into public.user_programs (user_id, program_id, title, coach_name, goal, status, started_on, ends_on, adherence_pct)
      values (v_id, v_p2, v_t2, 'مهدی رضایی', r.goal, 'active', current_date - 30, current_date - 2, 55 + floor(random() * 30)::int);
    end if;

    insert into public.orders (user_id, code, kind, title, payment_method, price_toman, status, placed_on)
    select v_id, 'FP-' || upper(substr(replace(v_id::text, '-', ''), 1, 8)), 'course', v_t1,
           'online', 490000, 'done', current_date - 9
    where not exists (select 1 from public.orders o where o.user_id = v_id and o.title = v_t1);

    -- جلسات تمرین ۸ هفته‌ی گذشته تا نمودارها صفر نباشند
    for w in 0..7 loop
      for d in 0..6 loop
        v_date := current_date - (w * 7 + (6 - d));
        if (w + d) % 2 = 0 or (w * 7 + d) % 3 = 0 then
          if not exists (
            select 1 from public.workout_sessions s
            where s.user_id = v_id and s.scheduled_on = v_date
          ) then
            v_dur := 30 + floor(random() * 40)::int;
            insert into public.workout_sessions
              (user_id, scheduled_on, started_at, finished_at, duration_min, calories_burned, status)
            values (
              v_id, v_date,
              v_date::timestamptz + time '18:00',
              v_date::timestamptz + time '18:00' + (v_dur || ' minutes')::interval,
              v_dur, v_dur * 6,
              case when random() < 0.82 then 'done' else 'skipped' end
            );
          end if;
        end if;
      end loop;
    end loop;

    -- گزارش هفتگی چهار هفته‌ی اخیر
    v_weight := 62 + floor(random() * 25);
    for v_week in 1..4 loop
      v_start := date_trunc('week', current_date)::date - (v_week * 7);
      insert into public.weekly_reports
        (user_id, week_no, week_started_on, weight_kg, adherence_pct, avg_calories, note, published_at)
      values (
        v_id, 5 - v_week, v_start,
        v_weight - (v_week * 0.3),
        55 + floor(random() * 40)::int,
        1700 + floor(random() * 500)::int,
        'گزارش خودکار نمونه',
        now() - (v_week * 7 || ' days')::interval
      )
      on conflict (user_id, week_started_on) do nothing;
    end loop;

    -- گفتگوی نمونه برای سه نفر اول
    if r.email in ('sara.ahmadi@fitpro.demo', 'reza.karimi@fitpro.demo', 'niloofar.tm@fitpro.demo') then
      select id into v_conv from public.admin_conversations where student_id = v_id limit 1;
      if v_conv is null then
        insert into public.admin_conversations (student_id, subject, last_message_at, unread_for_coach)
        values (v_id, 'پیگیری برنامه', now() - interval '2 hours', 1)
        returning id into v_conv;

        insert into public.admin_messages (conversation_id, author_id, author_role, body, created_at)
        values
          (v_conv, v_id, 'student', 'سلام، برای جلسه‌ی امروز باید وزنه‌ها را سنگین‌تر کنم؟', now() - interval '3 hours'),
          (v_conv, null, 'coach', 'سلام! هفته‌ی اول همان وزنه را تکرار کن و تمرکزت روی فرم باشد.', now() - interval '2 hours');
      end if;
    end if;
  end loop;

  raise notice 'دانش‌آموزان نمونه آماده شدند (رمز: Fitpro1234).';
end
$seed$;
