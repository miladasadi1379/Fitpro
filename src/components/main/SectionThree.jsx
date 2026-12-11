/**
 * سکشن سه صفحه اصلی.
 * پنل نمایش «قوی‌تر شو، در خانهٔ خودت» با آدم تصویرسازی‌شده و چیپ‌های شیشه‌ای،
 * و زیر آن سه کارت افقی کوتاه برای سه سبک تمرین.
 */
import Image from "next/image";
import Link from "next/link";
import {
  IconArrowLeft,
  IconBarbell,
  IconCalendarWeek,
  IconCheck,
  IconClockHour4,
  IconDroplet,
  IconFlame,
  IconStarFilled,
} from "@tabler/icons-react";

import athlete from "@/src/assets/home/mountain.webp";
import burnImage from "@/src/assets/forwebp/walking-lunge.webp";
import strengthImage from "@/src/assets/forwebp/barbell-squat.webp";
import mobilityImage from "@/src/assets/forwebp/plank.webp";

/** سه کارت پایین سکشن. */
const styles = [
  {
    id: "burn",
    title: "چربی‌سوزی و تناسب اندام",
    text: "سوزاندن کالری، کاهش وزن، فرم بهتر بدن.",
    days: "۴ روز در هفته",
    time: "۲۰ تا ۳۰ دقیقه",
    image: burnImage,
  },
  {
    id: "strength",
    title: "قدرتی در خانه",
    text: "تقویت عضلات، افزایش انرژی، بدن قوی‌تر.",
    days: "۵ روز در هفته",
    time: "۲۵ تا ۳۰ دقیقه",
    image: strengthImage,
  },
  {
    id: "mobility",
    title: "انعطاف‌پذیری و موبیلیتی",
    text: "بدن منعطف‌تر، حرکت روان‌تر، کمتر آسیب.",
    days: "۷ روز در هفته",
    time: "۱۵ دقیقه",
    image: mobilityImage,
  },
];

export default function SecThree() {
  return (
    <section className="w-full px-4 pb-16 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* پنل نمایش */}
        <div className="fp-showcase relative overflow-hidden rounded-[32px]">
          <div className="grid items-center gap-8 p-7 md:p-10 lg:grid-cols-[1fr_1fr] lg:p-12">
            {/* متن */}
            <div className="text-right">
              <span className="hero-badge inline-block rounded-full px-4 py-1.5 text-xs font-bold">
                خانه‌فیت فیت پرو
              </span>

              <h2 className="fp-heading mt-4 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[2.9rem] lg:leading-[1.25]">
                قوی‌تر شو،
                <br />
                در خانه خودت.
              </h2>

              <p className="fp-muted mt-4 max-w-lg text-sm leading-7 sm:text-base sm:leading-8">
                با برنامه‌های تمرینی شخصی‌سازی‌شده خانه‌فیت، در هر زمان و مکان،
                به بهترین نسخه خودت برس. بدون نیاز به باشگاه، فقط با کمی انگیزه
                و نظم.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/quiz"
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold"
                >
                  شروع تمرین
                  <IconArrowLeft className="h-4 w-4" stroke={2} />
                </Link>
                <Link
                  href="/shop"
                  className="fp-card inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-[var(--hero-text)] transition-colors hover:border-[var(--sage)]"
                >
                  دیدن برنامه‌ها
                  <IconArrowLeft className="h-4 w-4" stroke={2} />
                </Link>
              </div>

              <div className="mt-6 flex items-center gap-2">
                <span className="flex items-center gap-0.5 text-[var(--hero-accent)]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <IconStarFilled key={i} className="h-3.5 w-3.5" />
                  ))}
                </span>
                <span className="fp-meta text-[12px] font-semibold">
                  بیش از ۱۲۰۰ ورزشکار از فیت پرو استفاده کرده‌اند
                </span>
              </div>
            </div>

            {/* صحنه تصویر */}
            <div className="relative mx-auto flex min-h-[300px] w-full max-w-[460px] items-center justify-center sm:min-h-[360px]">
              <span className="absolute inset-x-4 top-1/2 aspect-square -translate-y-1/2 rounded-full bg-[var(--sage)]/35" />
              <span className="absolute inset-x-10 top-1/2 aspect-square -translate-y-1/2 rounded-full border border-[var(--sage)]/45" />

              <Image
                src={athlete}
                alt="تمرین در خانه با فیت پرو"
                priority={false}
                className="relative z-10 h-auto w-[86%] select-none object-contain drop-shadow-2xl"
              />

              {/* چیپ‌های شناور */}
              <span className="fp-float absolute right-0 top-2 z-20 flex items-center gap-2 rounded-2xl px-3 py-2 sm:top-4">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)]">
                  <IconCalendarWeek className="h-4 w-4" stroke={2} />
                </span>
                <span className="text-[12px] font-bold">تمرین امروز</span>
                <span className="grid h-4 w-4 place-items-center rounded-full bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]">
                  <IconCheck className="h-2.5 w-2.5" stroke={3} />
                </span>
              </span>

              <span className="fp-float absolute left-0 top-14 z-20 hidden items-center gap-2 rounded-2xl px-3 py-2 sm:flex">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)]">
                  <IconBarbell className="h-4 w-4" stroke={2} />
                </span>
                <span className="text-[12px] font-bold">قدرتی در خانه</span>
              </span>

              <span className="fp-float absolute bottom-16 right-2 z-20 flex items-center gap-2 rounded-2xl px-3 py-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)]">
                  <IconClockHour4 className="h-4 w-4" stroke={2} />
                </span>
                <span className="text-[12px] font-bold">۷۵ دقیقه</span>
              </span>

              <span className="fp-float absolute bottom-2 left-0 z-20 hidden items-center gap-2 rounded-2xl px-3 py-2 sm:flex">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)]">
                  <IconDroplet className="h-4 w-4" stroke={2} />
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[12px] font-bold">۷ روز پشت سر هم</span>
                  <span className="flex gap-1">
                    {[1, 1, 1, 0].map((filled, i) => (
                      <span
                        key={i}
                        className={`h-2.5 w-4 rounded-[3px] ${filled
                          ? "bg-[var(--hero-accent)]"
                          : "bg-[var(--sage)]/40"
                          }`}
                      />
                    ))}
                  </span>
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* عنوان جداکننده */}
        <div className="my-10 flex items-center gap-4">
          <span className="h-px flex-1 bg-[var(--line)]" />
          <h2 className="fp-heading text-center text-xl font-extrabold sm:text-2xl">
            تمرینی که با زندگی تو جور است
          </h2>
          <span className="h-px flex-1 bg-[var(--line)]" />
        </div>

        {/* سه کارت افقی */}
        <div className="grid gap-5 md:grid-cols-3">
          {styles.map((item) => (
            <article
              key={item.id}
              className="fp-card flex items-center gap-4 rounded-3xl p-3.5 shadow-xs transition-shadow hover:shadow-xl"
            >
              <div className="fp-media relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="96px"
                  className="object-contain p-1"
                />
              </div>

              <div className="min-w-0 flex-1 text-right">
                <h3 className="fp-heading flex items-center gap-1.5 text-sm font-extrabold">
                  <IconFlame
                    className="h-3.5 w-3.5 text-[var(--hero-accent)]"
                    stroke={2}
                  />
                  {item.title}
                </h3>
                <p className="fp-muted mt-1 text-[12px] leading-6 BYekan">
                  {item.text}
                </p>

                <div className="fp-meta mt-2 flex flex-wrap items-center gap-2 text-[12px] font-semibold">
                  <span className="flex items-center gap-1">
                    <IconCalendarWeek className="h-3.5 w-3.5" stroke={1.8} />
                    {item.days}
                  </span>
                  <span className="flex items-center gap-1">
                    <IconClockHour4 className="h-3.5 w-3.5" stroke={1.8} />
                    {item.time}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
