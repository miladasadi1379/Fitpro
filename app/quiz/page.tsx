/** صفحه پرسشنامه‌ی ورودی (onboarding). */
import type { Metadata } from "next";
import Link from "next/link";
import { IconClock } from "@tabler/icons-react";

import Breadcrumb from "@/src/components/ui/breadcrumb";
import { pageMetadata } from "@/src/lib/site";
import { Questionnaire } from "./questionnaire";

export const metadata: Metadata = pageMetadata({
  title: "پرسشنامه انتخاب برنامه",
  description:
    "چند سؤال کوتاه درباره هدف، وزن و سبک تمرینت جواب بده و برنامه‌ی پیشنهادی فیت‌پرو را بگیر.",
  path: "/quiz",
});

/** صفحه‌ی پرسشنامه‌ی ورودی. */
export default function QuizPage() {
  return (
    <main className="dash-card fp-glow relative flex min-h-screen flex-1 flex-col items-center justify-center overflow-hidden px-4 py-10 sm:py-16">
      {/* عنوان اصلی صفحه برای موتورهای جستجو */}
      <h1 className="sr-only">
        پرسشنامه‌ی فیت‌پرو برای انتخاب برنامه‌ی تمرینی و تغذیه
      </h1>

      <Breadcrumb
        items={[{ label: "پرسشنامه" }]}
        className="relative z-10 mb-4"
      />

      {/* هاله‌های تزئینی پس‌زمینه */}
      <div
        aria-hidden
        className="pointer-events-none  absolute -top-32 right-1/4 size-80 rounded-full bg-[var(--wash)] opacity-60 blur-3xl dark:opacity-25"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/4 size-80 rounded-full bg-[var(--sage)] opacity-20 blur-3xl dark:opacity-10"
      />

      <div className="relative w-full max-w-2xl">
        <div className="mb-5 flex items-center justify-between px-1">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[var(--dash-chip-bg)] px-4 py-2 ring-1 ring-[var(--line)]"
          >
            <span className="text-lg font-extrabold tracking-tight text-[var(--dash-chip-ink)]">
              FitPro
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--dash-surface)] px-3 py-1.5 text-xs font-medium text-[var(--dash-muted)]">
            <IconClock className="size-4" aria-hidden />
            حدود ۲ دقیقه
          </span>
        </div>

        <section className="hero-surface rounded-[2rem] p-5 sm:p-10">
          <Questionnaire />
        </section>

        <p className="mt-5 text-center text-xs leading-relaxed text-[var(--hero-meta)]">
          نیازی به حساب کاربری نیست؛ پاسخ‌ها فقط برای پیشنهاد برنامه استفاده
          می‌شوند.
        </p>
      </div>
    </main>
  );
}
