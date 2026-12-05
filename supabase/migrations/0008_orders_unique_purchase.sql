-- ============================================================================
-- 0008 — خرید یکتا در سطح دیتابیس
-- اجرا: Supabase → SQL Editor → این فایل را کامل پیست و Run کن (بعد از 0001 تا 0007)
-- هدف: حتی با کلیک سریع/هم‌زمان، دو سفارش برای یک برنامه یا رژیم ساخته نشود.
-- ============================================================================

alter table public.orders
  add column if not exists purchase_key text;

comment on column public.orders.purchase_key is
  'کلید یکتای خرید: program:<program_id> برای دوره، diet:<diet_plan_id> برای رژیم، null برای مکمل';

-- ---------------------------------------------------------------------------
-- ۱) پر کردن کلید برای سفارش‌های قبلی
--    برای هر (کاربر، برنامه/رژیم) فقط قدیمی‌ترین سفارشِ غیرِلغوشده کلید می‌گیرد؛
--    ردیف‌های تکراریِ موجود دست‌نخورده می‌مانند (کلیدشان null است) تا ساخت
--    ایندکس یکتا روی داده‌ی فعلی شکست نخورد.
-- ---------------------------------------------------------------------------
update public.orders o
   set purchase_key = k.purchase_key
  from (
    select
      o.id,
      'program:' || oi.program_id as purchase_key,
      row_number() over (
        partition by o.user_id, oi.program_id
        order by o.placed_on, o.created_at
      ) as rn
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where oi.program_id is not null
      and o.status <> 'cancelled'
      and o.purchase_key is null
  ) k
 where k.rn = 1
   and o.id = k.id;

update public.orders o
   set purchase_key = k.purchase_key
  from (
    select
      o.id,
      'diet:' || d.id as purchase_key,
      row_number() over (
        partition by o.user_id, d.id
        order by o.placed_on, o.created_at
      ) as rn
    from public.orders o
    join public.diet_plans d on d.title = o.title
    where o.kind = 'service'
      and o.status <> 'cancelled'
      and o.purchase_key is null
  ) k
 where k.rn = 1
   and o.id = k.id;

-- ---------------------------------------------------------------------------
-- ۲) ایندکس یکتا: سقف دیتابیس برای جلوگیری از سفارش تکراری
--    سفارش‌های لغوشده در قید نیستند تا بعد از لغو بتوان دوباره خرید.
-- ---------------------------------------------------------------------------
create unique index if not exists orders_user_purchase_key_uidx
  on public.orders (user_id, purchase_key)
  where purchase_key is not null and status <> 'cancelled';

do $$
begin
  raise notice 'orders.purchase_key + orders_user_purchase_key_uidx آماده است.';
end
$$;
