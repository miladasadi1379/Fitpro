/**
 * اسکلتون صفحه‌ی جزئیات رژیم غذایی — تا زمانی که داده از Supabase برسد.
 */
export function DietDetailSkeleton() {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:mt-6 md:px-8 md:pb-12 md:pt-32 max-sm:mb-10 max-sm:mt-0">
      <div className="mx-auto max-w-3xl space-y-6" aria-hidden>
        {/* مسیر */}
        <div className="h-5 w-40 animate-pulse rounded-md bg-[var(--dash-chip-bg)]" />

        {/* هیرو */}
        <div className="dash-card overflow-hidden rounded-[2rem]">
          <div className="h-52 w-full animate-pulse bg-[var(--dash-chip-bg)] md:h-64" />
          <div className="space-y-4 p-6 md:p-8">
            <div className="flex gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-6 w-20 animate-pulse rounded-md bg-[var(--dash-chip-bg)]"
                />
              ))}
            </div>
            <div className="space-y-2">
              <div className="h-3.5 w-full animate-pulse rounded bg-[var(--dash-chip-bg)]" />
              <div className="h-3.5 w-4/5 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
            </div>
            <div className="flex items-end justify-between border-t border-[var(--dash-line)] pt-5">
              <div className="space-y-2">
                <div className="h-3 w-16 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
                <div className="h-7 w-24 animate-pulse rounded-lg bg-[var(--dash-chip-bg)]" />
              </div>
              <div className="h-11 w-36 animate-pulse rounded-xl bg-[var(--dash-chip-bg)]" />
            </div>
          </div>
        </div>

        {/* مشخصات */}
        <div className="dash-card rounded-2xl p-6 md:p-8">
          <div className="h-5 w-28 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl border border-[var(--dash-line)] bg-[var(--dash-chip-bg)]"
              />
            ))}
          </div>
        </div>

        {/* برنامه‌ی هفتگی */}
        <div className="dash-card rounded-2xl p-6 md:p-8">
          <div className="h-5 w-32 animate-pulse rounded bg-[var(--dash-chip-bg)]" />
          <div className="mt-4 space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-[var(--dash-line)] bg-[var(--dash-chip-bg)]"
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
