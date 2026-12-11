/** اسکلت بارگذاری فهرست و جزئیات مربی. */
import { IconUserStar } from "@tabler/icons-react";

/** اسکلتون صفحه‌ی مربیان — هم‌ساختار با فهرست نهایی */
export function CoachesSkeleton() {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32">
      <div className="mx-auto max-w-6xl space-y-6" aria-busy="true">
        <span className="sr-only">در حال بارگذاری مربیان…</span>

        {/* هدر */}
        <section className="dash-card fp-glow relative overflow-hidden rounded-3xl p-6 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="w-full max-w-xl space-y-3">
              <div className="h-6 w-32 animate-pulse rounded-full bg-[var(--dash-chip-bg)]" />
              <div className="h-8 w-3/5 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              <div className="space-y-2 pt-1">
                <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
              </div>
              <div className="flex gap-2.5 pt-2">
                <div className="h-10 w-32 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
                <div className="h-10 w-28 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
              </div>
            </div>

            <div className="grid w-full max-w-xs grid-cols-2 gap-2.5">
              {[0, 1].map((index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-[var(--dash-line)] p-3"
                >
                  <span className="flex size-8 animate-pulse items-center justify-center rounded-lg bg-[var(--dash-chip-bg)]">
                    <IconUserStar
                      size={16}
                      stroke={1.8}
                      className="dash-muted"
                    />
                  </span>
                  <span className="mt-2 block h-4 w-10 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                  <span className="mt-1.5 block h-2.5 w-16 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* جستجو */}
        <div className="dash-card flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="h-11 w-full animate-pulse rounded-xl bg-[var(--dash-chip-bg)] sm:max-w-md" />
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="h-9 w-24 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]"
              />
            ))}
          </div>
        </div>

        {/* کارت‌ها */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className="dash-card flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="h-28 animate-pulse bg-[var(--dash-chip-bg)]" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="size-12 animate-pulse rounded-2xl bg-[var(--dash-chip-bg)]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-1/2 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                    <div className="h-2.5 w-2/3 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                  </div>
                </div>
                <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="mt-auto flex items-center justify-between border-t border-[var(--dash-line)] pt-3">
                  <div className="h-6 w-16 animate-pulse rounded-md bg-[var(--dash-chip-bg)]" />
                  <div className="h-6 w-24 animate-pulse rounded-md bg-[var(--dash-chip-bg)]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

/** اسکلتون صفحه‌ی جزئیات مربی */
export function CoachDetailSkeleton() {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32">
      <div className="mx-auto max-w-5xl space-y-6" aria-busy="true">
        <span className="sr-only">در حال بارگذاری پروفایل مربی…</span>

        <div className="h-9 w-36 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />

        <section className="dash-card overflow-hidden rounded-3xl p-6 md:p-9">
          <div className="flex flex-wrap items-start gap-4">
            <div className="size-20 animate-pulse rounded-3xl bg-[var(--dash-chip-bg)]" />
            <div className="flex-1 space-y-2">
              <div className="h-7 w-1/3 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
            </div>
          </div>
          <div className="mt-6 space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
            <div className="h-3 w-11/12 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="dash-card flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="h-28 animate-pulse bg-[var(--dash-chip-bg)]" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-4/5 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
