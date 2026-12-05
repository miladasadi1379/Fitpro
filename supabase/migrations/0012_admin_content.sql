-- ============================================================================
-- FitPro — انتشار محتوا توسط ادمین/مربی و نقش «مربی» هنگام ثبت‌نام
-- فایل: supabase/migrations/0012_admin_content.sql
-- پیش‌نیاز: 0004 (ستون profiles.role و تابع is_admin) و 0006 (fitness_contents)
-- همه‌ی دستورها idempotent هستند.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- ۱) نوشتن کاتالوگ برنامه‌ها برای ادمین/مربی
--    قبلاً فقط خواندن برنامه‌های منتشرشده و نوشتن با service_role بود.
-- ---------------------------------------------------------------------------
do $mig$
begin
  if to_regprocedure('public.is_admin()') is not null then
    execute 'drop policy if exists "programs_write_admin" on public.programs';
    execute 'create policy "programs_write_admin" on public.programs
               for all
               to authenticated
               using (public.is_admin())
               with check (public.is_admin())';
  else
    raise notice 'تابع is_admin() نیست؛ اجرای 0004_features.sql لازم است.';
  end if;
end
$mig$;

grant insert, update, delete on public.programs to authenticated;

-- ---------------------------------------------------------------------------
-- ۲) ساخت پروفایل با نقش «مربی» از متادیتای ثبت‌نام
--    ثبت‌نام با تیک «مربی» مقدار role=coach را در متادیتا می‌فرستد.
--    برای امنیت، فقط user و coach پذیرفته می‌شوند؛ admin هرگز از این راه نمی‌آید.
-- ---------------------------------------------------------------------------
do $mig$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'role'
  ) then
    execute $fn$
      create or replace function public.handle_new_user()
      returns trigger
      language plpgsql
      security definer
      set search_path = public
      as $body$
      declare
        meta_role text := coalesce(new.raw_user_meta_data ->> 'role', 'user');
      begin
        insert into public.profiles (id, full_name, role)
        values (
          new.id,
          nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
          case when meta_role in ('user', 'coach') then meta_role else 'user' end
        )
        on conflict (id) do nothing;

        insert into public.notification_settings (user_id)
        values (new.id)
        on conflict (user_id) do nothing;

        return new;
      end;
      $body$;
    $fn$;
  end if;
end
$mig$;
