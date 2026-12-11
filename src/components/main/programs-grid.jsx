"use client";

/**
 * گرید سه‌بعدی برنامه‌های تمرینی (داده‌ی واقعی از دیتابیس).
 * - فقط سه کارت منتخب نمایش داده می‌شود؛ ادامه‌ی برنامه‌ها در فروشگاه است
 * - کارت‌های گالری‌مانند با تیلت سه‌بعدی روی حرکت ماوس
 * - اگر برنامه cover_url نداشت، از تصویرهای محلی forwebp استفاده می‌شود
 *   (بدون تکرار: هر کارت تصویر خودش را می‌گیرد)
 */
import Image from "next/image";
import Link from "next/link";
import {
  IconArrowLeft,
  IconBarbell,
  IconCalendarWeek,
  IconClockHour4,
  IconSparkles,
} from "@tabler/icons-react";

import { faNum, formatToman } from "@/src/lib/dashboard/date";

import benchPress from "@/src/assets/forwebp/dumbbell-bench-press.webp";
import latPulldown from "@/src/assets/forwebp/cable-lat-pulldown.webp";
import shoulderPress from "@/src/assets/forwebp/dumbbell-shoulder-press.webp";
import inclinePress from "@/src/assets/forwebp/incline-chest-press.webp";
import cableTriceps from "@/src/assets/forwebp/cable-triceps.webp";
import legCurl from "@/src/assets/forwebp/leg-curl-machine.webp";
import calfRaise from "@/src/assets/forwebp/standing-calf-raise.webp";
import barbellRow from "@/src/assets/forwebp/barbell-row.webp";
import bodyweightSquat from "@/src/assets/forwebp/bodyweight-squat.webp";
import bicepsCurl from "@/src/assets/forwebp/dumbbell-biceps-curl.webp";
import hulter from "@/src/assets/forwebp/hulter.webp";

/** تصویرهای جایگزین؛ هر کارت یکی و بدون تکرار. */
const fallbackCovers = [
  benchPress,
  latPulldown,
  shoulderPress,
  inclinePress,
  cableTriceps,
  legCurl,
  calfRaise,
  barbellRow,
  bodyweightSquat,
  bicepsCurl,
  hulter,
];

const goalLabels = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

const levelLabels = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};

export function ProgramsGrid({ programs }) {
  if (programs.length === 0) {
    return (
      <div className="fp-card rounded-3xl p-10 text-center">
        <p className="fp-heading text-base font-bold">
          هنوز برنامه‌ای منتشر نشده است
        </p>
        <p className="fp-muted mt-2 text-xs">
          به‌زودی برنامه‌های تمرینی جدید همین‌جا نمایش داده می‌شوند.
        </p>
        <Link
          href="/shop"
          className="btn-soft mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
        >
          دیدن برنامه‌ها
          <IconArrowLeft className="h-4 w-4" stroke={2} />
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* سربرگ گرید + لینک فروشگاه */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="fp-meta text-[12px] font-bold">
          تازه‌ترین برنامه‌های منتشرشده
        </span>
        <Link
          href="/shop"
          className="group inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[12px] font-bold text-[var(--hero-text)] transition-colors hover:border-[var(--sage)]"
        >
          دیدن برنامه‌ها
          <IconArrowLeft
            className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
            stroke={2.2}
          />
        </Link>
      </div>

      {/* سه کارت منتخب */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {programs.map((program, index) => (
          <ProgramTile key={program.id} program={program} index={index} />
        ))}
      </div>
    </div>
  );
}

function ProgramTile({ program, index }) {
  const cover = program.cover_url;
  const fallback = fallbackCovers[index % fallbackCovers.length];
  const href = `/shop/program/${program.id}`;

  // تیلت سه‌بعدی بدون state (نوشتن مستقیم روی متغیرهای CSS)
  function tilt(event) {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--ry", `${(px * 11).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 11).toFixed(2)}deg`);
  }

  function reset(event) {
    const el = event.currentTarget;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  }

  return (
    <article
      onPointerMove={tilt}
      onPointerLeave={reset}
      className="fp-tile group relative overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--surface)]"
    >
      <Link href={href} className="block focus-visible:outline-none">
        <div className="fp-tile-media relative aspect-[4/5] w-full overflow-hidden">
          {cover ? (
            <span
              className="fp-cover absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${cover})` }}
            />
          ) : (
            <Image
              src={fallback}
              alt={program.title}
              fill
              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 33vw"
              className="object-cover"
            />
          )}

          {/* لایه تیره برای خوانایی متن */}
          <span className="absolute inset-0 bg-gradient-to-t from-[#04120b] via-[#04120b]/55 to-[#04120b]/10" />

          {/* بج‌های بالا */}
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 BYekan">
            {program.goal && (
              <span className="rounded-full bg-[var(--sage)]/90 px-2.5 py-1 text-[12px] font-extrabold text-white backdrop-blur-sm">
                {goalLabels[program.goal] ?? program.goal}
              </span>
            )}
            {program.level && (
              <span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-sage ring-1 ring-white/25 ">
                {levelLabels[program.level] ?? program.level}
              </span>
            )}
          </div>

          {/* محتوا پایین کارت */}
          <div className="absolute inset-x-3 bottom-4 text-right">
            {program.coach_name && (
              <span className="mb-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-[#b7eecc]">
                <IconSparkles className="h-3 w-3" stroke={2} />
                مربی: {program.coach_name}
              </span>
            )}

            <h3 className="line-clamp- text-base font-extrabold text-white">
              {program.title}
            </h3>

            <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-white/75">
              {program.description || "برنامه‌ی تمرینی اختصاصی فیت پرو."}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-bold text-white/80">
              {program.duration_weeks ? (
                <span className="inline-flex items-center gap-1">
                  <IconCalendarWeek className="h-3.5 w-3.5" stroke={1.9} />
                  {faNum(program.duration_weeks)} هفته
                </span>
              ) : null}
              {program.sessions_count ? (
                <span className="inline-flex items-center gap-1">
                  <IconClockHour4 className="h-3.5 w-3.5" stroke={1.9} />
                  {faNum(program.sessions_count)} جلسه
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-[#b7eecc]">
                <IconBarbell className="h-3.5 w-3.5" stroke={1.9} />
                {program.price_toman > 0
                  ? formatToman(program.price_toman)
                  : "رایگان"}
              </span>
            </div>

            <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-[12px] font-bold text-white ring-1 ring-white/20 backdrop-blur-sm transition-colors group-hover:bg-[var(--hero-accent)] group-hover:text-[var(--hero-accent-ink)]">
              مشاهده برنامه
              <IconArrowLeft className="h-3.5 w-3.5" stroke={2.2} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
