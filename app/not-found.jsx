/** صفحه ۴۰۴ سفارشی سایت. */
import Link from "next/link";
import {
  IconActivityHeartbeat,
  IconBarbell,
  IconHeadset,
  IconHome,
  IconSalad,
} from "@tabler/icons-react";
const quickLinks = [
  { href: "/dashboard/workouts", label: "برنامه تمرینی", icon: IconBarbell },
  { href: "/dashboard/nutrition", label: "تغذیه", icon: IconSalad },
  { href: "/support", label: "پشتیبانی", icon: IconHeadset },
];
export default function NotFound() {
  return (
    <main className="fp-page fp-glow relative flex flex-1 items-center justify-center overflow-hidden px-4 py-16">
      {/* هاله‌های تزئینی پس‌زمینه */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 right-1/4 size-80 rounded-full bg-[var(--wash)] opacity-60 blur-3xl dark:opacity-25"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/4 size-80 rounded-full bg-[var(--sage)] opacity-20 blur-3xl dark:opacity-10"
      />

      <section className="hero-surface relative w-full max-w-2xl rounded-[2rem] px-6 py-12 text-center sm:px-12 sm:py-14">
        <span className="hero-badge inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold">
          <IconActivityHeartbeat className="size-4" aria-hidden />
          خطای ۴۰۴
        </span>

        {/* عدد ۴۰۴ با «صفرِ» دمبل‌دار */}
        <div
          role="img"
          aria-label="۴۰۴"
          dir="ltr"
          className="mt-8 flex select-none items-center justify-center gap-1 sm:gap-3"
        >
          <span
            aria-hidden
            className="font-sans text-[clamp(4.5rem,20vw,8rem)] font-black leading-none tracking-tighter text-[var(--hero-text)]"
          >
            4
          </span>
          <span
            aria-hidden
            className="grid size-[clamp(4rem,17vw,7rem)] place-items-center rounded-full border-2 border-[var(--hero-accent)] bg-[var(--dash-chip-bg)] shadow-[0_0_36px_-14px_var(--hero-accent)]"
          >
            <IconBarbell
              className="size-[45%] text-[var(--hero-accent)]"
              stroke={1.8}
            />
          </span>
          <span
            aria-hidden
            className="font-sans text-[clamp(4.5rem,20vw,8rem)] font-black leading-none tracking-tighter text-[var(--hero-text)]"
          >
            4
          </span>
        </div>

        {/* خط ضربان قلب */}
        <svg
          aria-hidden
          viewBox="0 0 260 24"
          className="mx-auto mt-6 h-6 w-48 text-[var(--hero-accent)] opacity-80"
        >
          <path
            d="M2 12h70l8-8 10 16 9-20 8 12h54l7-7 8 14 6-7h76"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <h1 className="hero-title mt-6 text-2xl font-extrabold leading-snug sm:text-3xl">
          صفحه‌ای که دنبالش بودی پیدا نشد
        </h1>
        <p className="hero-sub mx-auto mt-3 max-w-md text-sm leading-relaxed sm:text-base">
          ممکنه آدرس اشتباه وارد شده باشه یا این صفحه جابه‌جا شده باشه. یه نفس
          عمیق بکش و از همین‌جا مسیرت رو ادامه بده.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold sm:w-auto"
          >
            <IconHome className="size-5" aria-hidden />
            بازگشت به خانه
          </Link>
          <Link
            href="/support"
            className="btn-soft inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold sm:w-auto"
          >
            <IconHeadset className="size-5" aria-hidden />
            تماس با پشتیبانی
          </Link>
        </div>

        <div className="mt-10 border-t border-[var(--hero-line)] pt-6">
          <p className="text-xs font-semibold text-[var(--hero-meta)]">
            یا از اینجا ادامه بده:
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {quickLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--dash-surface)] px-3.5 py-2 text-xs font-medium text-[var(--dash-ink)] transition-colors hover:border-[var(--hero-accent)] hover:text-[var(--hero-accent)]"
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <p className="absolute bottom-6 left-0 right-0 text-center text-xs text-[var(--hero-meta)]">
        فیت‌پرو — همراه مسیر سلامتی
      </p>
    </main>
  );
}
