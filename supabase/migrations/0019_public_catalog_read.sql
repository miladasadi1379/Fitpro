-- ============================================================================
-- 0019 — خواندن کاتالوگ منتشرشده برای مهمان (بدون لاگین)
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن
-- هدف: کاربر مهمان هم برنامه‌ها و رژیم‌های منتشرشده را در فروشگاه ببیند.
-- قانون‌های قبلی فقط to authenticated بودند؛ برای نقش anon هیچ ردیفی برنمی‌گشت.
-- سیاست‌ها ناهمسو (permissive) هستند، پس افزودن سیاست anon چیزی را نمی‌بندد.
-- ============================================================================

-- دوره‌های تمرینی منتشرشده
drop policy if exists "programs_select_published_anon" on public.programs;
create policy "programs_select_published_anon" on public.programs
  for select to anon using (is_published);

-- روزهای برنامه‌ی منتشرشده
drop policy if exists "program_days_select_published_anon" on public.program_days;
create policy "program_days_select_published_anon" on public.program_days
  for select to anon using (exists (
    select 1 from public.programs p
    where p.id = program_days.program_id and p.is_published
  ));

-- حرکات برنامه‌ی منتشرشده
drop policy if exists "program_exercises_select_published_anon" on public.program_exercises;
create policy "program_exercises_select_published_anon" on public.program_exercises
  for select to anon using (exists (
    select 1
    from public.program_days d
    join public.programs p on p.id = d.program_id
    where d.id = program_exercises.program_day_id and p.is_published
  ));

-- رژیم‌های غذایی منتشرشده
drop policy if exists "diet_plans_select_published_anon" on public.diet_plans;
create policy "diet_plans_select_published_anon" on public.diet_plans
  for select to anon using (is_published);

-- روزهای رژیم منتشرشده
drop policy if exists "diet_days_select_published_anon" on public.diet_days;
create policy "diet_days_select_published_anon" on public.diet_days
  for select to anon using (exists (
    select 1 from public.diet_plans p
    where p.id = diet_days.diet_plan_id and p.is_published
  ));

-- وعده‌های رژیم منتشرشده
drop policy if exists "diet_meals_select_published_anon" on public.diet_meals;
create policy "diet_meals_select_published_anon" on public.diet_meals
  for select to anon using (exists (
    select 1
    from public.diet_days d
    join public.diet_plans p on p.id = d.diet_plan_id
    where d.id = diet_meals.diet_day_id and p.is_published
  ));

-- اقلام وعده‌ی رژیم منتشرشده
drop policy if exists "diet_meal_items_select_published_anon" on public.diet_meal_items;
create policy "diet_meal_items_select_published_anon" on public.diet_meal_items
  for select to anon using (exists (
    select 1
    from public.diet_meals m
    join public.diet_days d on d.id = m.diet_day_id
    join public.diet_plans p on p.id = d.diet_plan_id
    where m.id = diet_meal_items.meal_id and p.is_published
  ));
