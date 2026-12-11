-- ============================================================================
-- FitPro — تیکت پشتیبانی: دسترسی ادمین و نقش پیام‌ها (0021)
-- اجرا: Supabase → SQL Editor → کل فایل را پیست و Run کن.
-- پیش‌نیاز: 0004_features.sql (جدول‌ها و تابع is_admin)
--
-- چه چیزی درست می‌کند؟
--   • پیام تیکتِ کاربر فقط می‌تواند با author_role = 'user' نوشته شود و
--     پیام پشتیبانی فقط با author_role = 'support' توسط ادمین/مربی؛
--     پیش‌از این هر کاربر می‌توانست برای خودش پاسخ «پشتیبانی» جعل کند.
--   • روی support_tickets سیاست «خواندن همه برای ادمین/مربی» اضافه می‌شود
--     تا تیکت‌های همه‌ی کاربران در پنل مدیریت دیده شوند (در 0004 فقط
--     خواندن تیکت‌های خودِ کاربر بود که با is_admin() OR ترکیب شده بود؛
--     این فایل آن را قطعی و خوانا می‌کند).
-- ============================================================================

-- تابع is_admin() در 0004 تعریف شده است؛ اگر نبود، خطای واضح بده.
do $$
begin
  if to_regprocedure('public.is_admin()') is null then
    raise exception 'تابع public.is_admin() نیست؛ ابتدا 0004_features.sql را اجرا کن.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- تیکت‌ها: خواندن و نوشتن وضعیت توسط مالک یا ادمین/مربی
-- ---------------------------------------------------------------------------
drop policy if exists "support_tickets_select_own" on public.support_tickets;
create policy "support_tickets_select_own" on public.support_tickets
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "support_tickets_update_own" on public.support_tickets;
create policy "support_tickets_update_own" on public.support_tickets
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- پیام‌های تیکت: خواندن برای مالک تیکت یا ادمین/مربی
drop policy if exists "support_messages_select" on public.support_ticket_messages;
create policy "support_messages_select" on public.support_ticket_messages
  for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = support_ticket_messages.ticket_id
      and (t.user_id = (select auth.uid()) or public.is_admin())
  ));

-- پیام‌های تیکت: نوشتن با نقش درست
--   کاربرِ عادی: فقط پیام 'user' و فقط روی تیکت خودش
--   ادمین/مربی: فقط پیام 'support' روی هر تیکت
drop policy if exists "support_messages_insert" on public.support_ticket_messages;
create policy "support_messages_insert" on public.support_ticket_messages
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (
      (
        author_role = 'user'
        and exists (
          select 1 from public.support_tickets t
          where t.id = support_ticket_messages.ticket_id
            and t.user_id = (select auth.uid())
        )
      )
      or (
        author_role = 'support'
        and public.is_admin()
      )
    )
  );

-- اعلان تیکت جدید برای ادمین/مربی: خواندن اعلان‌های kind = 'support'
-- (جدول notifications فقط مالک خودش را می‌خواند؛ این سیاست خواندن را
--  برای کارکنان باز می‌کند تا تیکت‌های تازه در پنل دیده شوند.)
drop policy if exists "notifications_select_staff_support" on public.notifications;
create policy "notifications_select_staff_support" on public.notifications
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (public.is_admin() and kind = 'support')
  );
