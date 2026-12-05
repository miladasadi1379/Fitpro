-- ============================================================================
-- FitPro — کتابخانه‌ی فیتنس
-- فایل: supabase/migrations/0006_fitness_content.sql
--
-- محتوا: حرکات تمرینی، آسیب‌های ورزشی، نکات سلامت، رژیم و تغذیه، تجهیزات
--
-- نحوه‌ی اجرا:
--   Supabase Dashboard → SQL Editor → کل این فایل را پیست کن → Run
--
-- ویژگی‌ها:
--   • مستقل است؛ فقط به جدول public.profiles (از 0001_init.sql) نیاز دارد.
--   • چند بار اجرا شود خطا نمی‌دهد (idempotent) و داده‌ی تکراری نمی‌سازد.
--   • اگر جدول را قبلاً با نسخه‌ی ناقص ساخته‌ای، ستون‌های کم و قیدهای قدیمی
--     را خودش اصلاح می‌کند.
--   • خواندن برای همه (فقط مطالب منتشرشده) و نوشتن برای ادمین/مربی.
--
-- اگر می‌خواهی از صفر و بدون هیچ داده‌ی قبلی شروع کنی، خط زیر را از کامنت
-- خارج کن (هشدار: همه‌ی مطالب قبلی حذف می‌شوند):
-- drop table if exists public.fitness_contents cascade;
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- ۰) پیش‌نیازها
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;

-- تابع مشترک به‌روزرسانی updated_at (نسخه‌ی موجود را خراب نمی‌کند)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- ۱) جدول اصلی
-- ---------------------------------------------------------------------------
create table if not exists public.fitness_contents (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  category     text not null,
  description  text,
  cover_url    text,
  content      text,
  level        text,
  tags         text[] not null default '{}',
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint fitness_contents_category_check
    check (category in ('movement', 'injury', 'tip', 'nutrition', 'equipment')),
  constraint fitness_contents_level_check
    check (level is null or level in ('beginner', 'intermediate', 'advanced'))
);

-- اگر جدول از قبل با ستون‌های کمتر ساخته شده باشد، کمبودها را اضافه می‌کنیم.
alter table public.fitness_contents add column if not exists slug         text;
alter table public.fitness_contents add column if not exists title        text;
alter table public.fitness_contents add column if not exists category     text;
alter table public.fitness_contents add column if not exists description  text;
alter table public.fitness_contents add column if not exists cover_url    text;
alter table public.fitness_contents add column if not exists content      text;
alter table public.fitness_contents add column if not exists level        text;
alter table public.fitness_contents add column if not exists tags         text[] not null default '{}';
alter table public.fitness_contents add column if not exists is_published boolean not null default true;
alter table public.fitness_contents add column if not exists created_at   timestamptz not null default now();
alter table public.fitness_contents add column if not exists updated_at   timestamptz not null default now();

-- برای جدول‌های قدیمی که id از نوع uuid است ولی default ندارد
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'fitness_contents'
      and column_name = 'id'
      and data_type = 'uuid'
  ) then
    execute 'alter table public.fitness_contents alter column id set default gen_random_uuid()';
  end if;
end
$$;

comment on table  public.fitness_contents is
  'کتابخانه‌ی فیتنس: حرکات، آسیب‌ها، نکات سلامت، رژیم و تغذیه، تجهیزات — خواندن عمومی';
comment on column public.fitness_contents.category is
  'movement=حرکات، injury=آسیب، tip=نکته، nutrition=رژیم و تغذیه، equipment=تجهیزات';
comment on column public.fitness_contents.slug is
  'شناسه‌ی متنی یکتا برای آدرس‌دهی و جلوگیری از تکرار داده';
comment on column public.fitness_contents.tags is
  'برچسب‌های جستجوی سریع (آرایه‌ی متن)';

-- ---------------------------------------------------------------------------
-- ۲) اصلاح ساختار نسخه‌های قبلی
-- ---------------------------------------------------------------------------

-- ۲-۱) قیدهای قدیمی category/level را حذف می‌کنیم تا با قیدهای جدید (که مقادیر
--      بیشتری مثل nutrition را می‌پذیرند) جایگزین شوند.
do $$
declare
  con record;
begin
  for con in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.fitness_contents'::regclass
      and c.contype = 'c'
      and (
        pg_get_constraintdef(c.oid) ilike '%category%'
        or pg_get_constraintdef(c.oid) ilike '%level%'
      )
  loop
    execute format('alter table public.fitness_contents drop constraint %I', con.conname);
  end loop;
end
$$;

-- ۲-۲) اگر ستون‌های category/level از نوع enum ساخته شده بودند، به text تبدیل
--      می‌کنیم تا مقادیر جدید (مثل nutrition) قابل درج باشند.
do $$
declare
  col_type text;
begin
  select data_type into col_type
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'fitness_contents'
    and column_name = 'category';

  if col_type = 'USER-DEFINED' then
    execute 'alter table public.fitness_contents alter column category type text using category::text';
  end if;

  select data_type into col_type
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'fitness_contents'
    and column_name = 'level';

  if col_type = 'USER-DEFINED' then
    execute 'alter table public.fitness_contents alter column level type text using level::text';
  end if;
end
$$;

-- ۲-۳) قیدهای جدید
alter table public.fitness_contents
  add constraint fitness_contents_category_check
  check (category in ('movement', 'injury', 'tip', 'nutrition', 'equipment'));

alter table public.fitness_contents
  add constraint fitness_contents_level_check
  check (level is null or level in ('beginner', 'intermediate', 'advanced'));

-- ردیف‌های ناقص (بدون slug/title/category) قابل استفاده نیستند و پاک می‌شوند،
-- سپس ستون‌های کلیدی را NOT NULL می‌کنیم.
delete from public.fitness_contents
where slug is null or title is null or category is null;

alter table public.fitness_contents alter column slug  set not null;
alter table public.fitness_contents alter column title set not null;
alter table public.fitness_contents alter column category set not null;

-- ردیف‌های تکراری هم‌slug را (در صورت وجود) نگه‌داشتن قدیمی‌ترین پاک می‌کنیم
-- تا بتوانیم ایندکس یکتا بسازیم.
delete from public.fitness_contents a
using public.fitness_contents b
where a.slug = b.slug
  and a.ctid > b.ctid;

-- اگر روی slug قید/ایندکس یکتا وجود ندارد، می‌سازیم.
do $$
begin
  if not exists (
    select 1
    from pg_index i
    join pg_class t on t.oid = i.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attnum = any (i.indkey)
    where n.nspname = 'public'
      and t.relname = 'fitness_contents'
      and i.indisunique
      and i.indnkeyatts = 1
      and a.attname = 'slug'
  ) then
    execute 'create unique index fitness_contents_slug_uidx on public.fitness_contents (slug)';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- ۳) ایندکس‌ها
-- ---------------------------------------------------------------------------
create index if not exists fitness_contents_category_idx
  on public.fitness_contents (category);

create index if not exists fitness_contents_published_idx
  on public.fitness_contents (is_published, created_at desc);

-- ---------------------------------------------------------------------------
-- ۴) امنیت (RLS)
--    • خواندن: همه، فقط مطالب منتشرشده
--    • نوشتن: ادمین/مربی — فقط اگر ستون profiles.role وجود داشته باشد
-- ---------------------------------------------------------------------------
alter table public.fitness_contents enable row level security;

drop policy if exists "fitness_contents_select_public" on public.fitness_contents;
create policy "fitness_contents_select_public" on public.fitness_contents
  for select
  to anon, authenticated
  using (is_published = true);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'role'
  ) then
    execute 'drop policy if exists "fitness_contents_all_admin" on public.fitness_contents';
    execute $pol$
      create policy "fitness_contents_all_admin" on public.fitness_contents
        for all
        to authenticated
        using (
          exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.role in ('admin', 'coach')
          )
        )
        with check (
          exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.role in ('admin', 'coach')
          )
        );
    $pol$;
  end if;
end
$$;

grant select on public.fitness_contents to anon, authenticated;
grant insert, update, delete on public.fitness_contents to authenticated;

-- ---------------------------------------------------------------------------
-- ۵) تریگر updated_at
-- ---------------------------------------------------------------------------
drop trigger if exists fitness_contents_set_updated_at on public.fitness_contents;
create trigger fitness_contents_set_updated_at
  before update on public.fitness_contents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- ۶) داده‌های نمونه (فارسی)
--    on conflict do nothing ⇒ اجرای دوباره، داده‌ی تکراری نمی‌سازد.
--    created_at پله‌ای است تا مرتب‌سازی «جدیدترین» معنادار باشد.
-- ---------------------------------------------------------------------------
insert into public.fitness_contents
  (slug, title, category, description, level, tags, content, is_published, created_at)
values

-- ===== حرکات تمرینی =====
(
  'squat',
  'اسکوات (اسکات)',
  'movement',
  'حرکت پایه برای تقویت پا و باسن؛ اجرای صحیح آن کلید رشد عضلات و پیشگیری از آسیب زانو است.',
  'beginner',
  array['پا', 'باسن', 'قدرت'],
  '<p>اسکوات یکی از مهم‌ترین حرکات برای تقویت چهارسر ران، همسترینگ و عضلات سرینی است و پایه‌ی بسیاری از تمرینات قدرتی به شمار می‌رود.</p><h3>نحوه‌ی اجرا</h3><ul><li>پاها را به اندازه‌ی عرض شانه باز کنید.</li><li>سینه بالا و کمر صاف نگه دارید.</li><li>مثل نشستن روی صندلی پایین بروید تا ران موازی زمین شود.</li><li>با فشار پاشنه به زمین بالا بیایید.</li></ul><h3>اشتباهات رایج</h3><ul><li>جمع شدن زانوها به سمت داخل</li><li>گرد شدن کمر در پایین‌ترین نقطه</li><li>بلند شدن پاشنه از زمین</li></ul>',
  true, now() - interval '24 days'
),
(
  'bench-press',
  'پرس سینه',
  'movement',
  'حرکت اصلی تقویت سینه، شانه و پشت بازو؛ تمرکز روی فرم صحیح و کنترل وزنه.',
  'intermediate',
  array['سینه', 'پشت بازو', 'شانه'],
  '<p>پرس سینه از حرکات چندمفصلی برای تقویت عضلات سینه، سه‌سر بازو و دلتوئید جلویی است.</p><h3>نحوه‌ی اجرا</h3><ul><li>روی نیمکت دراز بکشید و کتف‌ها را جمع کنید.</li><li>میله را به اندازه‌ی عرض شانه بگیرید.</li><li>با کنترل تا روی سینه پایین بیاورید.</li><li>بدون قفل کردن کامل آرنج، میله را بالا ببرید.</li></ul><h3>اشتباهات رایج</h3><ul><li>باز کردن بیش از حد آرنج‌ها</li><li>بلند کردن باسن از نیمکت</li><li>انتخاب وزنه‌ی بیش از توان</li></ul>',
  true, now() - interval '23 days'
),
(
  'deadlift',
  'ددلیفت',
  'movement',
  'حرکت ترکیبی قدرتی برای تقویت زنجیره‌ی پشتی و تقریباً کل عضلات بدن.',
  'advanced',
  array['پشت', 'پا', 'قدرت'],
  '<p>ددلیفت یک حرکت کامل و سنگین است که روی همسترینگ، سرینی، کمر و عضلات نگه‌دارنده‌ی مرکز بدن کار می‌کند.</p><h3>نحوه‌ی اجرا</h3><ul><li>میله را نزدیک ساق پا قرار دهید.</li><li>کمر را صاف و قفسه‌ی سینه را بالا نگه دارید.</li><li>با فشار پا و باز شدن لگن، میله را بلند کنید.</li><li>در برگشت، لگن را عقب ببرید و میله را با کنترل پایین بیاورید.</li></ul><h3>نکته‌ی ایمنی</h3><ul><li>هرگز با کمر گرد وزنه را بلند نکنید.</li><li>با وزنه‌ی سبک فرم را تمرین کنید.</li></ul>',
  true, now() - interval '22 days'
),
(
  'push-up',
  'شنا سوئدی',
  'movement',
  'حرکت با وزن بدن برای تقویت سینه، شانه و مرکز بدن؛ مناسب تمرین در خانه.',
  'beginner',
  array['سینه', 'وزن بدن', 'شکم'],
  '<p>شنا سوئدی بدون تجهیزات، سینه، سه‌سر بازو و عضلات ثبات‌دهنده‌ی مرکز بدن را درگیر می‌کند.</p><h3>نحوه‌ی اجرا</h3><ul><li>دست‌ها کمی بازتر از عرض شانه روی زمین باشند.</li><li>بدن از سر تا پاشنه در یک خط صاف بماند.</li><li>آرنج‌ها را خم کنید و سینه را نزدیک زمین ببرید.</li><li>با فشار کف دست‌ها بالا بیایید.</li></ul><h3>اشتباهات رایج</h3><ul><li>افتادن کمر یا بالا آمدن باسن</li><li>باز کردن آرنج‌ها به بیرون</li></ul>',
  true, now() - interval '21 days'
),
(
  'lunge',
  'لانژ',
  'movement',
  'حرکت تک‌پا برای تقویت پا و باسن و بهبود تعادل؛ مناسب همه‌ی سطوح.',
  'beginner',
  array['پا', 'تعادل', 'باسن'],
  '<p>لانژ به صورت تک‌پا اجرا می‌شود و به تعادل، قدرت پا و تقویت عضلات سرینی کمک می‌کند.</p><h3>نحوه‌ی اجرا</h3><ul><li>یک قدم بلند به جلو بردارید.</li><li>زانوی عقب را نزدیک زمین پایین ببرید.</li><li>زانوی جلو نباید از پنجه‌ی پا جلو بزند.</li><li>با فشار پای جلو به حالت اولیه برگردید.</li></ul><h3>اشتباهات رایج</h3><ul><li>خم شدن بیش از حد به جلو</li><li>لرزیدن و بی‌تعادلی به دلیل قدم کوتاه</li></ul>',
  true, now() - interval '20 days'
),
(
  'plank',
  'پلانک',
  'movement',
  'حرکت ایستا برای تقویت عضلات مرکز بدن و ثبات ستون فقرات.',
  'beginner',
  array['شکم', 'ثبات', 'مرکز بدن'],
  '<p>پلانک عضلات عمقی شکم، کمر و لگن را تقویت می‌کند و به ثبات کل بدن کمک می‌کند.</p><h3>نحوه‌ی اجرا</h3><ul><li>روی ساعد و پنجه‌ی پا قرار بگیرید.</li><li>بدن را در یک خط صاف نگه دارید.</li><li>شکم را منقبض و باسن را کمی جمع کنید.</li><li>به مدت ۲۰ تا ۶۰ ثانیه نگه دارید.</li></ul><h3>اشتباهات رایج</h3><ul><li>افتادن کمر به سمت پایین</li><li>بالا بردن باسن بیش از حد</li><li>حبس کردن نفس</li></ul>',
  true, now() - interval '19 days'
),
(
  'pull-up',
  'بارفیکس',
  'movement',
  'حرکت وزن بدن برای تقویت عضلات پشت و بازو؛ نیازمند میله‌ی بارفیکس.',
  'advanced',
  array['پشت', 'بازو', 'وزن بدن'],
  '<p>بارفیکس از بهترین حرکات برای پهن کردن عضلات پشتی (لت) و تقویت دوسر بازو است.</p><h3>نحوه‌ی اجرا</h3><ul><li>میله را کمی بازتر از عرض شانه بگیرید.</li><li>کتف‌ها را پایین و جمع کنید.</li><li>بدن را بدون تاب دادن بالا بکشید تا چانه از میله بگذرد.</li><li>با کنترل کامل پایین بیایید.</li></ul><h3>راه‌های ساده‌سازی</h3><ul><li>استفاده از کش کمکی</li><li>حرکت منفی (فقط پایین آمدن آهسته)</li><li>کاهش تعداد تکرار و تمرین منظم</li></ul>',
  true, now() - interval '18 days'
),
(
  'overhead-press',
  'پرس سرشانه',
  'movement',
  'حرکت ایستاده یا نشسته برای تقویت شانه‌ها و پشت بازو با دمبل یا هالتر.',
  'intermediate',
  array['شانه', 'پشت بازو', 'قدرت'],
  '<p>پرس سرشانه دلتوئید جلو و میانی و همچنین عضلات ثبات‌دهنده‌ی مرکز بدن را درگیر می‌کند.</p><h3>نحوه‌ی اجرا</h3><ul><li>وزنه را هم‌سطح شانه بگیرید.</li><li>شکم را منقبض و کمر را صاف نگه دارید.</li><li>وزنه را به سمت بالا فشار دهید تا آرنج تقریباً صاف شود.</li><li>با کنترل به حالت اولیه برگردید.</li></ul><h3>اشتباهات رایج</h3><ul><li>قوس دادن بیش از حد به کمر</li><li>استفاده از وزنه‌ی سنگین و کاهش دامنه‌ی حرکت</li></ul>',
  true, now() - interval '17 days'
),

-- ===== آسیب‌های ورزشی =====
(
  'hamstring-strain',
  'کشیدگی همسترینگ',
  'injury',
  'پارگی یا کشیدگی عضلات پشت ران که معمولاً در دویدن و حرکات انفجاری رخ می‌دهد.',
  'intermediate',
  array['پا', 'کشیدگی', 'ریکاوری'],
  '<p>کشیدگی همسترینگ یکی از شایع‌ترین آسیب‌های ورزشی است و اغلب هنگام شتاب‌گیری یا تغییر جهت ناگهانی اتفاق می‌افتد.</p><h3>علائم</h3><ul><li>درد ناگهانی پشت ران</li><li>حساسیت به لمس</li><li>ضعف در خم کردن زانو</li></ul><h3>مراقبت اولیه</h3><ul><li>استراحت و توقف تمرین</li><li>کمپرس یخ در ۴۸ ساعت اول</li><li>شروع حرکات کششی سبک پس از کاهش درد</li></ul>',
  true, now() - interval '16 days'
),
(
  'ankle-sprain',
  'پیچ‌خوردگی مچ پا',
  'injury',
  'کشیدگی یا پارگی رباط‌های مچ پا که اغلب با پیچیدن پا به داخل رخ می‌دهد.',
  'beginner',
  array['مچ پا', 'آسیب', 'توان‌بخشی'],
  '<p>پیچ‌خوردگی مچ پا زمانی رخ می‌دهد که پا بیش از حد به داخل یا خارج بچرخد و رباط‌ها کشیده یا پاره شوند.</p><h3>علائم</h3><ul><li>تورم و کبودی</li><li>درد هنگام راه رفتن</li><li>محدودیت حرکت مفصل</li></ul><h3>اقدامات</h3><ul><li>استراحت و بالا نگه داشتن پا</li><li>یخ‌درمانی منظم</li><li>استفاده از باند کشی</li><li>مراجعه به پزشک در صورت شدت درد</li></ul>',
  true, now() - interval '15 days'
),
(
  'runner-knee',
  'درد زانوی دونده',
  'injury',
  'درد اطراف کشکک زانو که در دوندگان و افرادی با ضعف عضلات ران شایع است.',
  'intermediate',
  array['زانو', 'دویدن', 'التهاب'],
  '<p>سندرم درد کشککی‌رانی معمولاً به دلیل ضعف عضلات سرینی و چهارسر، افزایش ناگهانی حجم تمرین یا کفش نامناسب ایجاد می‌شود.</p><h3>علائم</h3><ul><li>درد جلوی زانو هنگام دویدن یا از پله بالا رفتن</li><li>صدا یا حس ساییدگی</li></ul><h3>راهکارها</h3><ul><li>کاهش موقت حجم دویدن</li><li>تقویت عضلات سرینی و چهارسر</li><li>اصلاح الگوی دویدن و کفش مناسب</li></ul>',
  true, now() - interval '14 days'
),
(
  'achilles-tendinitis',
  'التهاب تاندون آشیل',
  'injury',
  'التهاب تاندون پشت پا که با درد در ناحیه‌ی پاشنه و ساق همراه است.',
  'intermediate',
  array['آشیل', 'تاندون', 'پا'],
  '<p>تاندون آشیل قوی‌ترین تاندون بدن است و فشار زیاد و تکرارشونده می‌تواند باعث التهاب آن شود.</p><h3>علائم</h3><ul><li>درد و سوزش پشت پاشنه</li><li>سختی صبحگاهی</li><li>تورم خفیف</li></ul><h3>راهکارها</h3><ul><li>کاهش فعالیت پرشی و دویدن</li><li>یخ و کشش ملایم ساق</li><li>تقویت تدریجی تاندون با حرکات کنترل‌شده</li></ul>',
  true, now() - interval '13 days'
),
(
  'lower-back-pain',
  'کمردرد ناشی از وزنه‌برداری',
  'injury',
  'درد کمر که معمولاً به دلیل فرم نادرست در حرکاتی مثل ددلیفت و اسکوات ایجاد می‌شود.',
  'advanced',
  array['کمر', 'آسیب', 'فرم صحیح'],
  '<p>کمردرد در تمرینات قدرتی اغلب نتیجه‌ی گرد شدن کمر، وزنه‌ی بیش از توان یا ضعف عضلات مرکز بدن است.</p><h3>علائم</h3><ul><li>درد موضعی در ناحیه‌ی کمر</li><li>گرفتگی عضلانی</li><li>درد هنگام خم شدن</li></ul><h3>پیشگیری</h3><ul><li>تقویت عضلات مرکز بدن</li><li>افزایش تدریجی وزنه</li><li>حفظ کمر صاف در تمام حرکات</li></ul>',
  true, now() - interval '12 days'
),
(
  'acl-injury',
  'پارگی رباط صلیبی (ACL)',
  'injury',
  'آسیب رباط صلیبی جلویی زانو که در حرکات چرخشی و برخوردی رخ می‌دهد و نیاز به توان‌بخشی دارد.',
  'advanced',
  array['زانو', 'رباط', 'توان‌بخشی'],
  '<p>رباط صلیبی جلویی (ACL) از مهم‌ترین رباط‌های تثبیت‌کننده‌ی زانو است و در تغییر جهت ناگهانی، فرود نامناسب یا برخورد می‌تواند پاره شود.</p><h3>علائم</h3><ul><li>صدای تق یا احساس پارگی لحظه‌ای</li><li>تورم سریع زانو</li><li>احساس ناپایداری زانو</li></ul><h3>اقدامات</h3><ul><li>توقف فوری فعالیت</li><li>یخ، کمپرس و بالا نگه داشتن پا</li><li>مراجعه به متخصص برای معاینه و تصویربرداری</li><li>شروع توان‌بخشی زیر نظر فیزیوتراپیست</li></ul>',
  true, now() - interval '11 days'
),

-- ===== نکات سلامت =====
(
  'warm-up',
  'گرم کردن قبل از تمرین',
  'tip',
  'گرم کردن درست، دمای بدن و جریان خون را بالا می‌برد و خطر آسیب را کاهش می‌دهد.',
  null,
  array['گرم کردن', 'پیشگیری', 'آمادگی'],
  '<p>گرم کردن ۵ تا ۱۰ دقیقه‌ای با حرکات سبک هوازی و کشش پویا، بدن را برای تمرین اصلی آماده می‌کند.</p><h3>چرا مهم است؟</h3><ul><li>افزایش جریان خون به عضلات</li><li>بهبود دامنه‌ی حرکتی مفاصل</li><li>کاهش احتمال کشیدگی</li></ul><h3>نمونه</h3><ul><li>۲ تا ۳ دقیقه دویدن سبک درجا</li><li>چرخش شانه و لگن</li><li>اسکوات و لانژ سبک بدون وزنه</li></ul>',
  true, now() - interval '10 days'
),
(
  'sleep-recovery',
  'خواب کافی و ریکاوری',
  'tip',
  'خواب باکیفیت یکی از مهم‌ترین عوامل ریکاوری عضلات و بهبود عملکرد است.',
  null,
  array['خواب', 'ریکاوری', 'سلامت'],
  '<p>در خواب عمیق، هورمون رشد ترشح می‌شود و بدن عضلات را ترمیم می‌کند. کم‌خوابی می‌تواند ریکاوری و عملکرد را مختل کند.</p><h3>توصیه‌ها</h3><ul><li>۷ تا ۹ ساعت خواب شبانه</li><li>خاموش کردن صفحه‌نمایش‌ها پیش از خواب</li><li>ثابت نگه داشتن ساعت خواب و بیداری</li></ul>',
  true, now() - interval '9 days'
),
(
  'hydration',
  'آبرسانی در تمرین',
  'tip',
  'کم‌آبی عملکرد ورزشی را کاهش می‌دهد؛ در طول تمرین به‌اندازه کافی آب بنوشید.',
  null,
  array['آب', 'هیدراتاسیون', 'عملکرد'],
  '<p>تعریق در تمرین باعث از دست رفتن آب و الکترولیت می‌شود. جبران به‌موقع آن از افت انرژی و گرفتگی عضلات جلوگیری می‌کند.</p><h3>توصیه‌ها</h3><ul><li>قبل از تمرین یک لیوان آب بنوشید.</li><li>هر ۱۵ تا ۲۰ دقیقه چند جرعه آب مصرف کنید.</li><li>در تمرینات طولانی، نوشیدنی حاوی الکترولیت مفید است.</li></ul>',
  true, now() - interval '8 days'
),
(
  'progressive-overload',
  'اصل اضافه‌بار تدریجی',
  'tip',
  'برای پیشرفت، باید به‌مرور فشار تمرین را افزایش دهید؛ اما نه یک‌باره و نه بیش از توان.',
  null,
  array['برنامه‌ریزی', 'پیشرفت', 'قدرت'],
  '<p>اضافه‌بار تدریجی یعنی افزایش آرام و کنترل‌شده‌ی وزنه، تعداد تکرار، تعداد ست یا کیفیت اجرا در طول هفته‌ها.</p><h3>روش‌های افزایش فشار</h3><ul><li>افزایش وزنه به‌صورت پله‌ای</li><li>افزایش تعداد تکرار یا ست</li><li>کاهش زمان استراحت بین ست‌ها</li><li>بهبود دامنه و کیفیت حرکت</li></ul><h3>نکته</h3><ul><li>هر هفته فقط یک متغیر را تغییر دهید.</li><li>به بدن زمان ریکاوری بدهید.</li></ul>',
  true, now() - interval '7 days'
),
(
  'breathing',
  'تنفس صحیح در تمرین',
  'tip',
  'الگوی تنفس درست فشار خون و ثبات مرکز بدن را کنترل می‌کند و از سرگیجه جلوگیری می‌کند.',
  null,
  array['تنفس', 'ثبات', 'ایمنی'],
  '<p>در حرکات قدرتی، نفس را در فاز مثبت (بالا بردن) بازدم و در فاز منفی (پایین آوردن) دم کنید. حبس کردن طولانی نفس می‌تواند فشار خون را بالا ببرد.</p><h3>قانون ساده</h3><ul><li>هنگام فشار دادن وزنه بازدم کنید.</li><li>هنگام برگشت کنترل‌شده دم کنید.</li><li>در حرکات سنگین، ثبات مرکز بدن را با تنفس حفظ کنید.</li></ul>',
  true, now() - interval '6 days'
),

-- ===== رژیم و تغذیه =====
(
  'protein-recovery',
  'نقش پروتئین در ریکاوری',
  'nutrition',
  'پروتئین کافی به ترمیم و ساخت عضلات پس از تمرین کمک می‌کند.',
  null,
  array['تغذیه', 'پروتئین', 'ریکاوری'],
  '<p>پس از تمرین قدرتی، بدن به آمینواسیدها برای ترمیم فیبرهای عضلانی نیاز دارد. مصرف پروتئین در وعده‌های روزانه این نیاز را پوشش می‌دهد.</p><h3>نکات کاربردی</h3><ul><li>در هر وعده مقداری منبع پروتئین بگنجانید.</li><li>منابع خوب: تخم‌مرغ، مرغ، ماهی، حبوبات و لبنیات</li><li>مصرف پروتئین را در طول روز پخش کنید.</li></ul>',
  true, now() - interval '5 days'
),
(
  'pre-workout-carbs',
  'کربوهیدرات قبل از تمرین',
  'nutrition',
  'کربوهیدرات سوخت اصلی تمرین است؛ مصرف درست آن انرژی و عملکرد را بهبود می‌دهد.',
  null,
  array['کربوهیدرات', 'انرژی', 'عملکرد'],
  '<p>کربوهیدرات ذخایر گلیکوژن عضلات را پر می‌کند. وعده‌ی حاوی کربوهیدرات پیچیده ۱ تا ۳ ساعت قبل از تمرین، انرژی پایدار می‌دهد.</p><h3>نمونه‌ها</h3><ul><li>نان سبوس‌دار و پنیر</li><li>برنج و مرغ</li><li>جو دوسر با میوه</li></ul><h3>نکته</h3><ul><li>پیش از تمرین از وعده‌های بسیار چرب و سنگین پرهیز کنید.</li></ul>',
  true, now() - interval '4 days'
),
(
  'calorie-deficit',
  'کاهش وزن با کسری کالری',
  'nutrition',
  'برای کاهش چربی باید کالری دریافتی کمتر از کالری مصرفی باشد؛ اما کاهش شدید توصیه نمی‌شود.',
  null,
  array['کاهش وزن', 'کالری', 'چربی‌سوزی'],
  '<p>کاهش وزن پایدار زمانی رخ می‌دهد که کسری کالری ملایم و پروتئین کافی داشته باشید تا در کنار کاهش چربی، عضله حفظ شود.</p><h3>اصول</h3><ul><li>کسری کالری ملایم و تدریجی</li><li>پروتئین کافی در هر وعده</li><li>تمرین قدرتی برای حفظ عضله</li><li>خواب و مدیریت استرس</li></ul><h3>هشدار</h3><ul><li>رژیم‌های بسیار کم‌کالری بدون نظر متخصص می‌تواند به بدن آسیب بزند.</li></ul>',
  true, now() - interval '3 days'
),
(
  'creatine',
  'مکمل کراتین',
  'nutrition',
  'کراتین یکی از مطالعه‌شده‌ترین مکمل‌ها برای افزایش قدرت و حجم عضلانی است.',
  null,
  array['مکمل', 'کراتین', 'قدرت'],
  '<p>کراتین مونوهیدرات با افزایش ذخایر فسفوکراتین عضله، عملکرد در تمرینات کوتاه و شدید را بهبود می‌دهد.</p><h3>نکات مصرف</h3><ul><li>دوز رایج روزانه حدود ۳ تا ۵ گرم است.</li><li>مصرف منظم مهم‌تر از دوز بالا است.</li><li>نوشیدن آب کافی در طول روز ضروری است.</li></ul><h3>توجه</h3><ul><li>در صورت بیماری کلیوی یا مصرف دارو، با پزشک مشورت کنید.</li></ul>',
  true, now() - interval '2 days'
),
(
  'sample-meal-plan',
  'نمونه برنامه غذایی روزانه',
  'nutrition',
  'یک الگوی ساده و متعادل برای وعده‌های اصلی و میان‌وعده‌ها در روز تمرین.',
  null,
  array['برنامه غذایی', 'تغذیه', 'روز تمرین'],
  '<p>این الگو عمومی است و باید بر اساس وزن، هدف و سطح فعالیت تنظیم شود.</p><h3>صبحانه</h3><ul><li>نان سبوس‌دار، پنیر کم‌چرب، گردو و یک عدد تخم‌مرغ</li></ul><h3>میان‌وعده</h3><ul><li>میوه‌ی فصل و ماست</li></ul><h3>ناهار</h3><ul><li>برنج یا نان سبوس‌دار، مرغ یا ماهی و سالاد</li></ul><h3>میان‌وعده‌ی قبل تمرین</h3><ul><li>یک عدد موز یا چند خرما</li></ul><h3>شام</h3><ul><li>حبوبات یا تخم‌مرغ، سبزیجات و مقدار کمی نان</li></ul><h3>نکته</h3><ul><li>آب را در طول روز پخش کنید و وعده‌ها را ثابت نگه دارید.</li></ul>',
  true, now() - interval '1 day'
),

-- ===== تجهیزات =====
(
  'resistance-band',
  'کش مقاومتی',
  'equipment',
  'ابزار سبک و ارزان برای تمرین قدرتی و توان‌بخشی در خانه.',
  null,
  array['تجهیزات', 'کش', 'خانه'],
  '<p>کش مقاومتی فضای کمی می‌گیرد و برای گرم کردن، تمرین قدرتی و توان‌بخشی مفاصل مناسب است.</p><h3>کاربردها</h3><ul><li>تقویت عضلات شانه و پشت</li><li>تمرین پا و باسن</li><li>حرکات کششی کنترل‌شده</li></ul><h3>نکته</h3><ul><li>قبل از هر استفاده از سالم بودن کش مطمئن شوید.</li></ul>',
  true, now() - interval '28 days'
),
(
  'dumbbell',
  'دمبل',
  'equipment',
  'یکی از همه‌کاره‌ترین تجهیزات برای تمرین قدرتی در خانه و باشگاه.',
  null,
  array['تجهیزات', 'دمبل', 'قدرت'],
  '<p>با یک جفت دمبل می‌توان تقریباً همه‌ی گروه‌های عضلانی را تمرین داد و شدت تمرین را به‌تدریج افزایش داد.</p><h3>کاربردها</h3><ul><li>پرس سینه و سرشانه</li><li>اسکوات و لانژ با وزنه</li><li>جلوبازو و پشت‌بازو</li></ul><h3>نکته</h3><ul><li>از وزنه‌ی سبک شروع کنید و فرم را در اولویت بگذارید.</li></ul>',
  true, now() - interval '27 days'
),
(
  'foam-roller',
  'فوم رولر',
  'equipment',
  'ابزار ماساژ عضلات برای کاهش گرفتگی و بهبود ریکاوری.',
  null,
  array['تجهیزات', 'ماساژ', 'ریکاوری'],
  '<p>فوم رولر با اعمال فشار روی عضلات، به شل شدن فاسیا و کاهش گرفتگی پس از تمرین کمک می‌کند.</p><h3>کاربردها</h3><ul><li>ماساژ ران و ساق</li><li>شل کردن عضلات پشت</li><li>کاهش گرفتگی پس از تمرین سنگین</li></ul><h3>نکته</h3><ul><li>روی نواحی دردناک یا آسیب‌دیده فشار مستقیم وارد نکنید.</li></ul>',
  true, now() - interval '26 days'
),
(
  'treadmill',
  'تردمیل',
  'equipment',
  'دستگاه کاردیو برای تمرین هوازی و کنترل شدت دویدن.',
  null,
  array['تجهیزات', 'هوازی', 'کاردیو'],
  '<p>تردمیل امکان تمرین هوازی با شدت و شیب کنترل‌شده را فراهم می‌کند و برای شروع چربی‌سوزی مناسب است.</p><h3>کاربردها</h3><ul><li>دویدن و پیاده‌روی تند</li><li>تمرینات اینتروال</li><li>گرم کردن پیش از تمرین قدرتی</li></ul><h3>نکته</h3><ul><li>با شیب و سرعت کم شروع کنید و تدریجی افزایش دهید.</li></ul>',
  true, now() - interval '25 days'
)

on conflict do nothing;

commit;

-- ---------------------------------------------------------------------------
-- ۷) بررسی نهایی — باید تعداد مطالب هر دسته را نشان دهد
-- ---------------------------------------------------------------------------
select
  category,
  count(*) filter (where is_published) as published_count,
  count(*) as total_count
from public.fitness_contents
group by category
order by category;
