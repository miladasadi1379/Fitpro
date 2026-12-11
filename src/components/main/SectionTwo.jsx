/**
 * سکشن دو صفحه اصلی.
 * - برنامه‌های تمرینی از دیتابیس واقعی (HomePrograms + گرید سه‌بعدی)
 * - بنر «برای خودت وقت بذار» با گالری کارت‌های سه‌بعدی
 * - سه قدم شروع عادت و نوار اعتماد (نظر کاربر + آمار)
 */
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  IconActivity,
  IconArrowLeft,
  IconCalendarEvent,
  IconCheck,
  IconClockHour4,
  IconFlame,
  IconHome,
  IconStarFilled,
  IconUsers,
} from "@tabler/icons-react";

import { HomePrograms, ProgramsSkeleton } from "./home-programs";
import quickCardio from "@/src/assets/forwebp/treadmill-run.webp";
import quickCore from "@/src/assets/forwebp/crunch.webp";
import quickShoulder from "@/src/assets/forwebp/lateral-raise.webp";

/** تمرین‌های کوتاه داخل گالری سه‌بعدی بنر. */
const quickSessions = [
  {
    id: "cardio",
    title: "هوازی صبحگاهی",
    time: "۲۰:۰۰",
    image: quickCardio,
    x: "-76px",
    ry: "17deg",
    z: "-46px",
  },
  {
    id: "core",
    title: "شکم و مرکز بدن",
    time: "۱۲:۰۰",
    image: quickCore,
    x: "0px",
    ry: "0deg",
    z: "0px",
  },
  {
    id: "shoulder",
    title: "سرشانه و فرم",
    time: "۱۰:۰۰",
    image: quickShoulder,
    x: "76px",
    ry: "-17deg",
    z: "-46px",
  },
];

/** سه قدم شروع. */
const steps = [
  {
    title: "هدفت را انتخاب کن",
    text: "از بین برنامه‌های موجود، هدفی را که با سبک زندگی تو هماهنگ است انتخاب کن.",
    icon: IconFlame,
  },
  {
    title: "برنامه متناسب خودت را بگیر",
    text: "برنامه‌ای متناسب با سطح، زمان و اهدافت دریافت کن.",
    icon: IconCalendarEvent,
  },
  {
    title: "تمرین کن و پیشرفتت را ببین",
    text: "قدم به قدم، تغییرات مثبت را در خودت احساس کن.",
    icon: IconActivity,
  },
];

/** آمار پایین سکشن. */
const stats = [
  { id: "rating", value: "۴.۹", label: "از ۵ امتیاز", icon: IconStarFilled },
  {
    id: "sessions",
    value: "۳۰۰+",
    label: "جلسه تمرین",
    icon: IconCalendarEvent,
  },
  { id: "members", value: "۱۲ هزار+", label: "عضو", icon: IconUsers },
];

export default function SecTwo() {
  return (
    <section className="fp-glow w-full px-4 py-16 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* سرتیتر */}
        <div className="text-right">
          <span className="hero-badge inline-block rounded-full px-4 py-1.5 text-xs font-bold">
            برنامه‌های تمرینی
          </span>
          <h2 className="fp-heading mt-4 text-3xl font-extrabold leading-snug sm:text-4xl">
            تمرینی که با <span className="fp-accent-ink">زندگی تو</span> جور
            است.
          </h2>
          <p className="fp-muted mt-3 max-w-xl text-sm leading-7">
            برنامه‌های تخصصی و متنوع، برای هر سطح از آمادگی جسمانی؛ در خانه، با
            کم‌ترین تجهیزات و بیشترین نتیجه.
          </p>
        </div>

        {/* برنامه‌های واقعی از دیتابیس */}
        <div className="mt-8">
          <Suspense fallback={<ProgramsSkeleton />}>
            <HomePrograms />
          </Suspense>
        </div>

        {/* بنر «وقت بذار» با گالری سه‌بعدی */}
        <div className="hero-panel mt-10 grid items-center gap-8 overflow-hidden rounded-[32px] p-7 md:p-10 lg:grid-cols-[1.05fr_.95fr]">
          <div className="text-right">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-bold text-[#b7eecc] ring-1 ring-white/15">
              <IconClockHour4 className="h-3.5 w-3.5" stroke={2} />
              تمرین کوتاه، اثر بلندمدت
            </span>

            <h3 className="mt-4 text-2xl font-extrabold leading-snug text-[#eaf7f0] md:text-3xl lg:text-[2rem]">
              امروز فقط ۲۰ دقیقه برای خودت وقت بذار
            </h3>

            <p className="mt-3 max-w-lg text-sm leading-7 text-white/80">
              یک تمرین کوتاه، یک قدم بزرگ به سمت بدن سالم‌تر و ذهن آرام‌تر. از
              همین امروز شروع کن؛ بدون تجهیزات، در خانه.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {["بدون تجهیزات", "در خانه", "هر سطح"].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-white/8 px-3 py-1 text-[12px] font-bold text-white/85 ring-1 ring-white/12"
                >
                  <IconCheck className="h-3 w-3" stroke={2.5} />
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/quiz"
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold"
              >
                شروع تمرین
                <IconArrowLeft className="h-4 w-4" stroke={2} />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white/90 transition-colors hover:border-white/40"
              >
                <IconHome className="h-4 w-4" stroke={2} />
                برنامه‌های خانه
              </Link>
            </div>
          </div>

          {/* گالری کارت‌های سه‌بعدی */}
          <div className="fp-quick">
            {quickSessions.map(({ id, title, time, image, x, ry, z }) => (
              <Link
                key={id}
                href="/shop"
                className="fp-quick-card group/card"
                style={{ "--x": x, "--ry": ry, "--z": z }}
                aria-label={title}
              >
                <Image
                  src={image}
                  alt={title}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-[#04120b] via-[#04120b]/25 to-transparent" />
                <span className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
                  <span className="text-[12px] font-extrabold text-white">
                    {title}
                  </span>
                  <span className="rounded-full bg-[var(--hero-accent)] px-1.5 py-0.5 text-[11px] font-extrabold text-[var(--hero-accent-ink)]">
                    <span className="Inter">{time}</span>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* سه قدم */}
        <div className="fp-card mt-8 rounded-[28px] p-6 md:p-8">
          <h3 className="fp-heading text-center text-xl font-extrabold md:text-2xl">
            سه قدم تا شروع یک عادت تازه
          </h3>

          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-stretch">
            {steps.map(({ title, text, icon: Icon }, i) => (
              <div key={title} className="flex flex-1 items-center gap-3">
                <div className="fp-divider flex flex-1 items-start gap-3 rounded-2xl border p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)]">
                    <Icon className="h-5 w-5" stroke={2} />
                  </span>

                  <div className="min-w-0 flex-1 text-right">
                    <div className="flex items-center gap-2">
                      <span className="fp-meta Inter text-[12px] font-bold">
                        {i + 1}-
                      </span>
                      <h4 className="fp-heading text-sm font-extrabold">
                        {title}
                      </h4>
                    </div>
                    <p className="fp-muted mt-1.5 text-[12px] leading-6">
                      {text}
                    </p>
                  </div>

                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--sage)]/25 text-[var(--hero-accent)]">
                    <IconCheck className="h-3.5 w-3.5" stroke={2.5} />
                  </span>
                </div>

                {i < steps.length - 1 && (
                  <span className="hidden shrink-0 text-[var(--sage)] md:grid md:place-items-center">
                    <IconArrowLeft className="h-4 w-4" stroke={2} />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* نظر کاربر + آمار */}
        <div className="mt-5 grid gap-5 lg:grid-cols-4">
          <div className="fp-card flex items-start gap-4 rounded-3xl p-5 lg:col-span-1">
            <span
              aria-hidden="true"
              className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--sage)]/30 text-lg font-extrabold text-[var(--forest)]"
            >
              س
            </span>

            <div className="min-w-0 flex-1 text-right items-center">
              <p className="fp-heading text-sm font-bold leading-7 items-center">
                «حس خوب و عالی دارم از فیت پرو»
              </p>
              <div className="mt-1.5 flex items-center gap-1 text-[var(--hero-accent)]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <IconStarFilled key={i} className="h-3.5 w-3.5" />
                ))}
              </div>
              <p className="fp-meta mt-1 text-[12px]">
                سارا رضایی · عضو فیت پرو
              </p>
            </div>
          </div>

          {stats.map(({ id, value, label, icon: Icon }) => (
            <div
              key={id}
              className="fp-card flex flex-col items-center justify-center gap-1 rounded-3xl p-5 text-center"
            >
              <Icon className="h-5 w-5 text-[var(--sage)]" />
              <span className="fp-heading text-xl font-extrabold">{value}</span>
              <span className="fp-muted text-[12px] font-semibold">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
