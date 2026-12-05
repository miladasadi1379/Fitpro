-- ============================================================================
-- FitPro — نوع حرکت برای جزئیات کامل برنامه‌ی تخصصی
-- فایل: supabase/migrations/0014_program_exercise_type.sql
-- پیش‌نیاز: 0001_init.sql (جدول program_exercises)
-- idempotent است؛ اجرای دوباره خطا نمی‌دهد.
-- ============================================================================

alter table public.program_exercises
  add column if not exists exercise_type text;

comment on column public.program_exercises.exercise_type is
  'نوع حرکت: strength | hypertrophy | cardio | core | flexibility | warmup | cooldown';
