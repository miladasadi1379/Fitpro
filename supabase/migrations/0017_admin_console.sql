-- ============================================================================
-- FitPro — داده‌های پنل ادمین/مربی (0017)
-- اجرا: Supabase → SQL Editor → کل فایل را پیست و Run کن.
-- پیش‌نیاز: 0001_init.sql و 0004_features.sql (ستون profiles.role و is_admin)
--
-- چه چیزی می‌سازد؟
--   • admin_conversations: گفتگوهای مربی با هر دانش‌آموز (یک رشته برای هر نفر)
--   • admin_messages: پیام‌های همان گفتگو
--   • admin_notes: یادداشت‌های ادمین برای کارت پایین داشبورد
-- همه‌ی جدول‌ها فقط برای ادمین/مربی (public.is_admin) باز هستند.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- ۱) گفتگوها
-- ---------------------------------------------------------------------------
create table if not exists public.admin_conversations (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references auth.users (id) on delete cascade,
  subject          text,
  last_message_at  timestamptz not null default now(),
  unread_for_coach smallint not null default 0 check (unread_for_coach >= 0),
  created_at       timestamptz not null default now(),
  unique (student_id)
);

create index if not exists admin_conversations_last_idx
  on public.admin_conversations (last_message_at desc);

create table if not exists public.admin_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.admin_conversations (id) on delete cascade,
  author_id       uuid references auth.users (id) on delete set null,
  author_role     text not null default 'coach'
                  check (author_role in ('coach', 'student')),
  body            text not null,
  created_at      timestamptz not null default now()
);

create index if not exists admin_messages_conversation_idx
  on public.admin_messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- ۲) یادداشت‌های ادمین
-- ---------------------------------------------------------------------------
create table if not exists public.admin_notes (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid references auth.users (id) on delete set null,
  body       text not null,
  pinned     boolean not null default false,
  created_at timestamptz not null default now()
);

-- شمارنده‌ی بازدید مطالب کتابخانه (برای جدول مدیریت محتوا)
alter table public.fitness_contents
  add column if not exists views integer not null default 0;

-- ---------------------------------------------------------------------------
-- ۳) دسترسی‌ها (فقط ادمین/مربی)
-- ---------------------------------------------------------------------------
alter table public.admin_conversations enable row level security;
alter table public.admin_messages      enable row level security;
alter table public.admin_notes         enable row level security;

do $mig$
begin
  if to_regprocedure('public.is_admin()') is not null then
    execute 'drop policy if exists "admin_conversations_staff" on public.admin_conversations';
    execute 'create policy "admin_conversations_staff" on public.admin_conversations
               for all to authenticated
               using (public.is_admin()) with check (public.is_admin())';

    execute 'drop policy if exists "admin_messages_staff" on public.admin_messages';
    execute 'create policy "admin_messages_staff" on public.admin_messages
               for all to authenticated
               using (public.is_admin()) with check (public.is_admin())';

    execute 'drop policy if exists "admin_notes_staff" on public.admin_notes';
    execute 'create policy "admin_notes_staff" on public.admin_notes
               for all to authenticated
               using (public.is_admin()) with check (public.is_admin())';
  else
    raise notice 'is_admin() پیدا نشد؛ 0004_features.sql را اجرا کن.';
  end if;
end
$mig$;

-- ---------------------------------------------------------------------------
-- ۴) داده‌ی شروع (idempotent): یک گفتگو برای چند دانش‌آموز + یک یادداشت
-- ---------------------------------------------------------------------------
insert into public.admin_conversations (student_id, subject, last_message_at, unread_for_coach)
select p.id, 'پیگیری برنامه‌ی تمرین و تغذیه',
       now() - (row_number() over (order by p.created_at desc))::int * interval '3 hours', 1
from public.profiles p
where coalesce(p.role, 'user') = 'user'
order by p.created_at desc
limit 6
on conflict (student_id) do nothing;

insert into public.admin_messages (conversation_id, author_id, author_role, body, created_at)
select c.id, c.student_id, 'student',
       'سلام مربی، این هفته تمرین‌ها را طبق برنامه انجام دادم. برای وعده‌های غذایی هم سوال داشتم.',
       c.last_message_at - interval '20 minutes'
from public.admin_conversations c
where not exists (
  select 1 from public.admin_messages m where m.conversation_id = c.id
);

insert into public.admin_notes (body, pinned)
select 'افزایش عضلات، کاهش کیلو وزن و ارتقای استقامت — هدف اصلی این هفته‌ی دانش‌آموزان است.', true
where not exists (select 1 from public.admin_notes);
