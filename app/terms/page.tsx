/** صفحه قوانین و شرایط استفاده. */
import Link from "next/link";

import Breadcrumb from "@/src/components/ui/breadcrumb";
import { pageMetadata } from "@/src/lib/site";

export const metadata = pageMetadata({
  title: "قوانین و مقررات",
  description:
    "شرایط استفاده از خدمات فیت‌پرو: حساب کاربری، خرید برنامه‌ها، مسئولیت سلامتی و قواعد استفاده.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <main className="min-h-screen px-6 py-12 BYekan">
      <div className="mx-auto max-w-2xl space-y-5">
        <Breadcrumb items={[{ label: "قوانین و مقررات" }]} />
        <h1 className="text-2xl font-extrabold">قوانین و مقررات فیت‌پرو</h1>
        <p className="text-sm leading-relaxed text-[var(--dash-muted)]">
          با استفاده از خدمات فیت‌پرو، مسئولیت بررسی وضعیت سلامتی خود قبل از
          شروع هر برنامه‌ی ورزشی یا غذایی را بر عهده می‌گیرید. برنامه‌های
          پیشنهادی یک راهنمای اولیه هستند و جای مشاوره‌ی پزشک یا متخصص تغذیه را
          نمی‌گیرند.
        </p>
        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="font-bold">۱. حساب کاربری</h2>
          <p className="text-[var(--dash-muted)]">
            اطلاعات واردشده باید درست باشد. نگهداری امنیت رمز عبور بر عهده‌ی
            شماست.
          </p>
          <h2 className="font-bold">۲. پرداخت</h2>
          <p className="text-[var(--dash-muted)]">
            سفارش‌های دوره و خدمات طبق قیمت نمایش‌داده‌شده ثبت می‌شوند. وضعیت
            پرداخت در بخش «خریدهای من» قابل پیگیری است.
          </p>
          <h2 className="font-bold">۳. کاربرد صحیح</h2>
          <p className="text-[var(--dash-muted)]">
            از خدمات برای هر هدف غیرقانونی یا مخرب استفاده نکنید.
          </p>
          <h2 className="font-bold">۴. تماس</h2>
          <p className="text-[var(--dash-muted)]">
            برای پرسش‌های حقوقی و حساب، از طریق{" "}
            <Link
              href="/support"
              className="text-[var(--hero-accent)] hover:underline"
            >
              صفحه‌ی پشتیبانی
            </Link>{" "}
            با ما در تماس باشید.
          </p>
        </section>
      </div>
    </main>
  );
}
