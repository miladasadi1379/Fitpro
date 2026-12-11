/** نسخه‌ی چاپ برنامه‌ی تمرینی. */

import { Suspense } from "react";
import { getWorkoutsData } from "@/src/lib/dashboard/queries";
import { faNum } from "@/src/lib/dashboard/date";
import { PrintButton } from "@/src/components/main/dashboard/print-button";
export default function WorkoutsPrintPage() {
  return (
    <Suspense fallback={<PrintPageSkeleton />}>
      <WorkoutsPrintContent />
    </Suspense>
  );
}
function PrintPageSkeleton() {
  return (
    <main
      className="mx-auto max-w-3xl space-y-5 p-6 BYekan print:p-2"
      aria-hidden
    >
      <div className="h-7 w-48 animate-pulse rounded-md bg-[var(--dash-chip-bg)]" />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-28 animate-pulse rounded-xl border border-[var(--dash-line)] bg-[var(--dash-chip-bg)]"
        />
      ))}
    </main>
  );
}
async function WorkoutsPrintContent() {
  const data = await getWorkoutsData();
  if (!data) return <p>برای مشاهده وارد حساب شوید.</p>;
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-6 BYekan print:p-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">
            {data.activeProgram?.title ?? "برنامه‌ی تمرینی"}
          </h1>
          <p className="mt-1 text-xs text-gray-600">
            {data.activeProgram?.coach_name
              ? `مربی: ${data.activeProgram.coach_name} · `
              : ""}
            {faNum(data.days.length)} روز در هفته
          </p>
        </div>
        <PrintButton />
      </div>

      {data.days.map((item) => (
        <section
          key={item.day.id}
          className="rounded-xl border border-gray-300 p-4 print:break-inside-avoid"
        >
          <h2 className="font-bold">
            {item.day.label} — {item.day.focus}
          </h2>
          <p className="mt-1 text-[11px] text-gray-600">
            {item.day.is_rest
              ? "روز استراحت"
              : `${faNum(item.day.duration_min ?? 0)} دقیقه · ${faNum(item.day.est_calories ?? 0)} کالری`}
          </p>
          {!item.day.is_rest && item.exercises.length > 0 && (
            <ol className="mt-2 list-decimal space-y-1 pr-5 text-sm">
              {item.exercises.map((ex) => (
                <li key={ex.id}>
                  {ex.name} — {ex.sets ? faNum(ex.sets) : "—"} ×{" "}
                  {ex.reps ?? "—"}
                  {ex.rest_seconds
                    ? ` · استراحت ${faNum(ex.rest_seconds)} ثانیه`
                    : ""}
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}
    </main>
  );
}
