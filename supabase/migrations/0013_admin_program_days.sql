-- ============================================================================
-- FitPro — نوشتن روزهای هفته و حرکت‌های برنامه توسط ادمین/مربی
-- فایل: supabase/migrations/0013_admin_program_days.sql
-- پیش‌نیاز: 0004 (profiles.role و is_admin) و 0012_admin_content.sql
-- ============================================================================

do $mig$
begin
  if to_regprocedure('public.is_admin()') is not null then
    execute 'drop policy if exists "program_days_write_admin" on public.program_days';
    execute 'create policy "program_days_write_admin" on public.program_days
               for all
               to authenticated
               using (public.is_admin())
               with check (public.is_admin())';

    execute 'drop policy if exists "program_exercises_write_admin" on public.program_exercises';
    execute 'create policy "program_exercises_write_admin" on public.program_exercises
               for all
               to authenticated
               using (public.is_admin())
               with check (public.is_admin())';
  else
    raise notice 'تابع is_admin() نیست؛ اجرای 0004_features.sql لازم است.';
  end if;
end
$mig$;

grant insert, update, delete on public.program_days to authenticated;
grant insert, update, delete on public.program_exercises to authenticated;
