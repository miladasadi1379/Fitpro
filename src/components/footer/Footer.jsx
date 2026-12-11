/**
 * فوتر سراسری سایت.
 * فقط به مسیرهایی لینک می‌دهد که در پروژه وجود دارند.
 * در صفحه‌های اپلیکیشن (داشبورد، ادمین، ورود) توسط ConditionalFooter پنهان می‌شود.
 */
import Link from "next/link";
import {
  IconArrowLeft,
  IconBarbell,
  IconHeartbeat,
  IconMail,
  IconMapPin,
  IconPhone,
  IconSparkles,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";

/** ستون «دسترسی سریع». */
const quickLinks = [
  { title: "صفحه اصلی", href: "/" },
  { title: "فروشگاه برنامه‌ها", href: "/shop" },
  { title: "فیتنس در خانه", href: "/fitness" },
  { title: "مربیان", href: "/coaches" },
  { title: "آزمون انتخاب برنامه", href: "/quiz" },
];

/** ستون «حساب کاربری». */
const accountLinks = [
  { title: "ورود به حساب", href: "/login" },
  { title: "ثبت‌نام", href: "/register" },
  { title: "پنل کاربری", href: "/dashboard" },
  { title: "پشتیبانی", href: "/support" },
];

/** سال جاری؛ یک‌بار کش می‌شود تا رندر سرور و کلاینت یکی بماند. */
async function getYear() {
  "use cache";
  return new Date().getFullYear();
}

export default async function Footer() {
  const year = await getYear();

  return (
    <footer
      dir="rtl"
      className="relative mt-auto w-full overflow-hidden border-t border-white/15 bg-linear-to-b from-[#1A3B2E] via-[#153126] to-[#0F241C] text-[#F4F6F0]"
    >
      {/* هاله‌های ملایم پشت محتوا هماهنگ با هدر */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#6E9481]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#D7CFC3]/10 blur-3xl"
      />

      {/* پایین فوتر فضا می‌گیرد تا نوبار شناور موبایل روی محتوا نیفتد */}
      <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-28 sm:px-6 md:pb-16 lg:px-8">
        {/* بنر دعوت به شروع */}
        <div className="mb-12 rounded-3xl border border-white/20 bg-gradient-to-l from-white/15 via-white/10 to-[#D6CEC2]/15 p-6 backdrop-blur-md sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFECE6] px-3.5 py-1 text-xs font-semibold text-[#163327]">
                <IconSparkles className="h-3.5 w-3.5" aria-hidden="true" />
                اپلیکیشن تخصصی فیتنس
              </span>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                آماده شروع مسیر سلامتی و تناسب اندام در خانه هستید؟
              </h2>
              <p className="max-w-xl text-sm text-[#C6D5CD]">
                برنامه‌های اختصاصی بدنسازی، چربی‌سوزی و تمرینات شکم را دریافت
                کنید و هر هفته نکات تمرینی و تغذیه‌ای جدید بگیرید.
              </p>
            </div>

            <Button
              asChild
              className="h-11 w-full shrink-0 rounded-full bg-[#EFECE6] px-6 text-[#163327] hover:bg-white sm:w-auto"
            >
              <Link href="/quiz">
                شروع رایگان
                <IconArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {/* ستون‌های اطلاعات */}
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-12">
          {/* معرفی برند */}
          <div className="space-y-4 sm:col-span-2 md:col-span-3 lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-[#EFECE6] backdrop-blur-sm">
                <IconBarbell className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-extrabold tracking-tight text-white">
                    فیت پرو
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-sans text-xs font-semibold tracking-wider text-[#D6CEC2]">
                    FitPro
                  </span>
                </div>
                <p className="text-xs text-[#A8BEB2]">همراه هوشمند تمرین در خانه</p>
              </div>
            </div>

            <p className="max-w-sm text-sm leading-7 text-[#C6D5CD]">
              فیت پرو با طراحی برنامه‌های تمرینی شخصی‌سازی‌شده، به شما کمک
              می‌کند بدون تجهیزات پیچیده و در محیط خانه، قدم‌به‌قدم به اندام
              ایده‌آل و سلامتی پایدار برسید.
            </p>
          </div>

          <FooterLinks title="دسترسی سریع" items={quickLinks} className="lg:col-span-2" />
          <FooterLinks title="حساب کاربری" items={accountLinks} className="lg:col-span-3" />

          {/* ارتباط و پشتیبانی */}
          <div className="space-y-4 lg:col-span-3">
            <h2 className="text-sm font-bold text-white">ارتباط و پشتیبانی</h2>
            <ul className="space-y-3 text-sm text-[#C6D5CD]">
              <li className="flex items-start gap-2.5">
                <IconMail className="mt-0.5 h-4 w-4 shrink-0 text-[#EFECE6]" aria-hidden="true" />
                <a href="mailto:support@fitpro.ir" className="transition-colors hover:text-white" dir="ltr">
                  support@fitpro.ir
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <IconPhone className="mt-0.5 h-4 w-4 shrink-0 text-[#EFECE6]" aria-hidden="true" />
                <a href="tel:+989037441493" className="transition-colors hover:text-white" dir="ltr">
                  0903 744 1493
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EFECE6]" aria-hidden="true" />
                <span>تهران، مرکز نوآوری سلامت و ورزش</span>
              </li>
            </ul>

            <Button
              asChild
              variant="outline"
              className="h-10 w-full rounded-full border-white/25 bg-transparent text-xs font-medium text-[#EFECE6] hover:bg-white/10 hover:text-white"
            >
              <Link href="/support">پشتیبانی و تماس با ما</Link>
            </Button>
          </div>
        </div>

        <div className="my-8 h-px bg-white/15" />

        {/* نوار پایانی */}
        <div className="flex flex-col items-center justify-between gap-4 text-xs text-[#A8BEB2] sm:flex-row">
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-center">
            <span>
              © {year} فیت پرو FitPro. طراحی شده توسط میلاد اسعدی.
            </span>
            <IconHeartbeat className="h-4 w-4 text-[#8AB09D]" aria-hidden="true" />
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link href="/terms" className="transition-colors hover:text-white">
              قوانین و مقررات
            </Link>
            <Link href="/support" className="transition-colors hover:text-white">
              پشتیبانی
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** یک ستون لینک (عنوان + فهرست). */
function FooterLinks({ title, items, className = "" }) {
  return (
    <div className={`space-y-4 ${className}`}>
      <h2 className="text-sm font-bold text-white">{title}</h2>
      <ul className="space-y-2.5 text-sm text-[#C6D5CD]">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#8AB09D]" aria-hidden="true" />
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
