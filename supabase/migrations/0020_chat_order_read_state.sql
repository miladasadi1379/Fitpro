-- ============================================================================
-- FitPro — ذخیره‌ی خوانده‌شدن پیام‌ها و سفارش‌ها در دیتابیس (0020)
-- اجرا: Supabase → SQL Editor → کل فایل را پیست و Run کن.
-- پیش‌نیاز: 0017_admin_console.sql و 0018_admin_upgrade.sql
--
-- چه چیزی می‌سازد؟
--   • admin_conversations.student_read_at: آخرین زمانی که دانشجو پیام‌های
--     مربی را دیده است؛ اعلان پیام‌های قدیمی‌تر از این زمان نمایش داده نمی‌شود.
--   • orders.admin_seen_at: زمانی که ادمین سفارش را در زنگ اعلان دیده است؛
--     دایره‌ی سبز سفارش بعد از دیدن پاک می‌شود.
-- ============================================================================

alter table public.admin_conversations
  add column if not exists student_read_at timestamptz;

alter table public.orders
  add column if not exists admin_seen_at timestamptz;

-- سیاست admin_conversations_own_update در 0018 اجازه‌ی به‌روزرسانی گفتگوی
-- خودِ دانشجو را می‌دهد؛ پس همین ستون هم توسط دانشجو نوشته می‌شود.
