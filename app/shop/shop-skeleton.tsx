/** اسکلت بارگذاری فروشگاه. */
import {
  IconBarbell,
  IconCheck,
  IconGift,
  IconShoppingBag,
  IconToolsKitchen2,
} from "@tabler/icons-react";

/**
 * اسکلتون صفحه‌ی فروشگاه — تا زمانی که داده از Supabase برسد نمایش داده می‌شود.
 * ساختار آن مشابه layout نهایی است تا بعد از بارگذاری جهش بصری (CLS) رخ ندهد.
 */
export function ShopSkeleton() {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32">
      <div className="mx-auto max-w-6xl space-y-6" aria-busy="true">
        <span className="sr-only">در حال بارگذاری فروشگاه…</span>

        {/* هدر */}
        <section className="dash-card fp-glow relative overflow-hidden rounded-3xl p-6 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="w-full max-w-xl space-y-3">
              <div className="h-6 w-32 animate-pulse rounded-full bg-[var(--dash-chip-bg)]" />
              <div className="h-8 w-4/5 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              <div className="h-8 w-3/5 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              <div className="space-y-2 pt-1">
                <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-11/12 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <div className="h-10 w-28 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
                <div className="h-10 w-32 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              </div>
            </div>

            <div className="grid w-full max-w-xs grid-cols-2 gap-2.5">
              {[IconBarbell, IconToolsKitchen2, IconGift, IconCheck].map(
                (Icon, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-[var(--dash-line)] p-3"
                  >
                    <span className="flex size-8 animate-pulse items-center justify-center rounded-lg bg-[var(--dash-chip-bg)] text-[var(--dash-muted)]">
                      <Icon size={16} stroke={1.8} />
                    </span>
                    <span className="mt-2.5 block h-4 w-12 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                    <span className="mt-1.5 block h-2.5 w-16 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                  </div>
                ),
              )}
            </div>
          </div>
        </section>

        {/* فیلتر و مرتب‌سازی */}
        <div className="dash-card flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="h-9 w-28 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]"
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="h-7 w-20 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]"
              />
            ))}
          </div>
        </div>

        {/* لیست محصولات */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className="dash-card flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="h-28 animate-pulse bg-[var(--dash-chip-bg)]" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="h-4 w-4/5 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="mt-auto flex items-center justify-between border-t border-[var(--dash-line)] pt-3">
                  <div className="h-6 w-20 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
                  <div className="h-8 w-24 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* سبد خرید */}
        <section className="dash-card rounded-3xl p-4 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="dash-chip flex size-8 items-center justify-center rounded-lg text-[var(--dash-muted)]">
                <IconShoppingBag size={16} stroke={1.8} />
              </span>
              <div className="h-4 w-24 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
            </div>
            <div className="h-8 w-28 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
          </div>
        </section>
      </div>
    </main>
  );
}
