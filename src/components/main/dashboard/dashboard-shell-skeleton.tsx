import { PageSkeleton } from "./page-skeleton";

/**
 * اسکلتون پوسته‌ی داشبورد (سایدبار + هدر + محتوا).
 * زمانی نمایش داده می‌شود که لِی‌اوت در حال گرفتن نقش/اطلاعات کاربر است.
 */
export function DashboardShellSkeleton() {
  return (
    <div className="dash-page BYekan flex min-h-screen" aria-hidden>
      {/* سایدبار */}
      <aside className="dash-side sticky top-0 flex h-screen w-16 shrink-0 animate-pulse flex-col py-6 md:w-64">
        <div className="mx-3 mb-10 h-10 rounded-xl bg-[var(--dash-chip-bg)] md:mx-6" />
        <div className="flex-1 space-y-2 px-2 md:px-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-11 rounded-xl bg-[var(--dash-chip-bg)]" />
          ))}
        </div>
        <div className="mx-3 h-11 rounded-xl bg-[var(--dash-chip-bg)]" />
      </aside>

      {/* ستون محتوا */}
      <div className="flex min-w-0 flex-1 flex-col rounded-xl  shadow-2xl md:m-3 max-sm:m-2">
        <header className="px-4 pb-4 pt-6 md:px-8">
          <div className="mx-auto mb-2 flex max-w-6xl animate-pulse items-center justify-between gap-3 border-b-2 pb-2">
            <div className="h-10 w-36 rounded-xl bg-[var(--dash-chip-bg)] md:w-44" />
            <div className="flex items-center gap-2">
              <div className="size-10 rounded-full bg-[var(--dash-chip-bg)]" />
              <div className="size-10 rounded-full bg-[var(--dash-chip-bg)]" />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-8 pt-2 md:px-8">
          <div className="mx-auto max-w-6xl">
            <PageSkeleton />
          </div>
        </main>
      </div>
    </div>
  );
}
