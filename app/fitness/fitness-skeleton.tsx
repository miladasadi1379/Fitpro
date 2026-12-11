/** اسکلت بارگذاری فهرست و جزئیات مطلب فیتنس. */
import {
  IconBarbell,
  IconClipboardList,
  IconHeart,
  IconSalad,
  IconSearch,
} from "@tabler/icons-react";

/**
 * اسکلتون صفحه‌ی فیتنس — تا زمانی که داده از Supabase برسد نمایش داده می‌شود.
 * ساختار آن دقیقاً مشابه layout نهایی است تا پس از بارگذاری، هیچ جهش بصری (CLS)
 * رخ ندهد.
 */
export function FitnessSkeleton() {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* هیرو */}
        <section className="dash-card relative overflow-hidden rounded-[2rem] p-6 md:p-10">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="w-full max-w-xl space-y-4">
              <div className="h-6 w-32 animate-pulse rounded-full bg-[var(--dash-chip-bg)]" />
              <div className="h-9 w-3/4 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              <div className="h-9 w-1/2 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              <div className="space-y-2 pt-1">
                <div className="h-3.5 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
              </div>
              <div className="flex gap-3 pt-2">
                <div className="h-10 w-32 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
                <div className="h-10 w-28 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              </div>
            </div>
            <div className="hidden h-52 w-full max-w-xs animate-pulse rounded-3xl bg-[var(--dash-chip-bg)] lg:block" />
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              IconClipboardList,
              IconBarbell,
              IconHeart,
              IconSalad,
              IconSearch,
            ].map((Icon, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-2xl border border-[var(--dash-line)] p-3"
              >
                <span className="flex size-10 animate-pulse items-center justify-center rounded-xl bg-[var(--dash-chip-bg)] text-[var(--dash-muted)]">
                  <Icon size={18} stroke={1.8} />
                </span>
                <span className="flex-1 space-y-1.5">
                  <span className="block h-4 w-10 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                  <span className="block h-2.5 w-16 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* نوار جستجو و فیلتر */}
        <section className="space-y-3">
          <div className="dash-card flex flex-col gap-3 rounded-2xl p-3 md:flex-row md:items-center md:justify-between">
            <div className="h-11 w-full animate-pulse rounded-xl bg-[var(--dash-chip-bg)] md:max-w-md" />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-8 w-20 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]"
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-9 w-28 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]"
              />
            ))}
          </div>
        </section>

        {/* کارت‌ها */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div
              key={i}
              className="dash-card overflow-hidden rounded-3xl"
              style={{ animationDelay: `${i * 0.06}s` }}
            >
              <div className="h-40 animate-pulse bg-[var(--dash-chip-bg)]" />
              <div className="space-y-3 p-4">
                <div className="h-3 w-4/5 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="flex items-center justify-between border-t border-[var(--dash-line)] pt-3">
                  <div className="h-6 w-16 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
                  <div className="h-7 w-16 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

/** اسکلتون صفحه‌ی جزئیات یک مطلب فیتنس */
export function FitnessDetailSkeleton() {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />

        <section className="dash-card overflow-hidden rounded-3xl p-6 md:p-9">
          <div className="mb-4 h-56 w-full animate-pulse rounded-2xl bg-[var(--dash-chip-bg)] md:h-64" />
          <div className="mb-3 flex gap-2">
            <div className="h-7 w-20 animate-pulse rounded-full bg-[var(--dash-chip-bg)]" />
            <div className="h-7 w-16 animate-pulse rounded-md bg-[var(--dash-chip-bg)]" />
          </div>
          <div className="h-8 w-3/4 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
          <div className="mt-3 h-5 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
        </section>

        <section className="dash-card space-y-3 rounded-2xl p-6 md:p-9">
          <div className="h-5 w-32 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`h-3.5 animate-pulse rounded bg-[var(--dash-chip-bg)] ${
                i % 3 === 2 ? "w-2/3" : "w-full"
              }`}
            />
          ))}
        </section>
      </div>
    </main>
  );
}
