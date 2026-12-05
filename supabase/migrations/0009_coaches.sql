-- ============================================================================
-- مربیان — پروفایل مربی، تخصص، رشته‌ی تحصیلی و اتصال دوره‌ها (برنامه‌ها)
-- ============================================================================

create table if not exists public.coaches (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  age            smallint check (age between 12 and 100),
  specialty      text,                       -- تخصص (مثلاً «بدنسازی و فیتنس»)
  field_of_study text,                       -- رشته‌ی تحصیلی
  bio            text,
  avatar_url     text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create unique index if not exists coaches_full_name_uidx
  on public.coaches (lower(btrim(full_name)));

alter table public.programs
  add column if not exists coach_id uuid references public.coaches (id) on delete set null;

create index if not exists programs_coach_idx on public.programs (coach_id);

drop trigger if exists coaches_set_updated_at on public.coaches;
create trigger coaches_set_updated_at
  before update on public.coaches
  for each row execute function public.set_updated_at();

alter table public.coaches enable row level security;

-- کاتالوگ مربیان برای همه خواندنی است؛ نوشتن فقط با service_role
-- (همان الگوی programs/diet_plans).
drop policy if exists "coaches_select_active" on public.coaches;
create policy "coaches_select_active" on public.coaches
  for select using (is_active);

-- از نام مربی‌هایی که روی برنامه‌ها ثبت شده رکورد مربی بساز تا کارت‌ها خالی نمانند.
insert into public.coaches (full_name)
select distinct btrim(p.coach_name)
from public.programs p
where p.coach_name is not null and btrim(p.coach_name) <> ''
on conflict do nothing;

-- برنامه‌های موجود را به مربیِ هم‌نامشان وصل کن.
update public.programs p
set coach_id = c.id
from public.coaches c
where p.coach_id is null
  and p.coach_name is not null
  and lower(btrim(p.coach_name)) = lower(btrim(c.full_name));
