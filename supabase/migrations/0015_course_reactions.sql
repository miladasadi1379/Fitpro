-- ============================================================================
-- FitPro — واکنش‌های «قلب» و «ذخیره» روی دوره‌های خریداری‌شده (0015)
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن.
-- پیش‌نیاز: 0001_init.sql (برای تابع set_updated_at و جدول orders)
--
-- کاربرد: در فهرست «دوره‌های خریداری‌شده» صفحه‌ی «برنامه‌های من» دو آیکون
-- اینستاگرامی هست: قلب (پسندیدن) و نشانک (ذخیره). وضعیت هر دو در همین جدول
-- نگه داشته می‌شود؛ هر کاربر برای هر دوره حداکثر یک ردیف دارد و با هر کلیک
-- همان ردیف به‌روز می‌شود (upsert روی user_id + course_key).
--
-- اجرای دوباره‌ی فایل خطا نمی‌دهد (idempotent).
-- ============================================================================

create table if not exists public.course_reactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  order_id     uuid references public.orders (id) on delete cascade,
  course_key   text not null,                                  -- "<order_id>:<order_item_id>"
  course_title text not null,                                  -- تیتر دوره
  liked        boolean not null default false,                 -- قلب
  saved        boolean not null default false,                 -- ذخیره / نشانک
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.course_reactions is
  'قلب و ذخیره‌ی کاربر روی دوره‌های خریداری‌شده (آیکون‌های اینستاگرامی صفحه‌ی برنامه‌های من)';
comment on column public.course_reactions.course_key is
  'کلید دوره در فهرست خریدها: شناسه‌ی سفارش + شناسه‌ی قلم سفارش';
comment on column public.course_reactions.liked is
  'true یعنی کاربر دوره را پسندیده است';
comment on column public.course_reactions.saved is
  'true یعنی کاربر دوره را ذخیره (نشانک) کرده است';

-- یک ردیف برای هر (کاربر، دوره). ایندکس یکتا، مبنای upsert اکشن‌ها است.
create unique index if not exists course_reactions_user_course_uidx
  on public.course_reactions (user_id, course_key);

-- فهرست «ذخیره‌شده‌ها» و «پسندیده‌ها» بر اساس آخرین تغییر مرتب می‌شود.
create index if not exists course_reactions_user_idx
  on public.course_reactions (user_id, updated_at desc);

-- فقط ردیف‌های کاربرِ ذخیره‌شده (برای فهرست «ذخیره‌شده‌ها»)
create index if not exists course_reactions_saved_idx
  on public.course_reactions (user_id, updated_at desc)
  where saved = true;

drop trigger if exists course_reactions_set_updated_at on public.course_reactions;
create trigger course_reactions_set_updated_at
  before update on public.course_reactions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- امنیت: هر کاربر فقط ردیف‌های خودش را می‌بیند و تغییر می‌دهد.
-- ---------------------------------------------------------------------------
alter table public.course_reactions enable row level security;

drop policy if exists "course_reactions_all_own" on public.course_reactions;
create policy "course_reactions_all_own" on public.course_reactions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

do $$
begin
  raise notice 'course_reactions آماده است.';
end
$$;
