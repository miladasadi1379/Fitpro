/** نسخه‌ی چاپ رژیم غذایی. */

import { Suspense } from "react";
import { getNutritionData } from "@/src/lib/dashboard/queries";
import { faNum } from "@/src/lib/dashboard/date";
import { PrintButton } from "@/src/components/main/dashboard/print-button";
const dayNames = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
export default function NutritionPrintPage() {
  return (
    <Suspense fallback={<PrintPageSkeleton />}>
      <NutritionPrintContent />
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
async function NutritionPrintContent() {
  const data = await getNutritionData();
  if (!data) return <p>برای مشاهده وارد حساب شوید.</p>;
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-6 BYekan print:p-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">
            {data.plan?.title ?? "برنامه‌ی غذایی"}
          </h1>
          <p className="mt-1 text-xs text-gray-600">
            {data.plan?.nutritionist_name
              ? `مربی تغذیه: ${data.plan.nutritionist_name}`
              : ""}
          </p>
        </div>
        <PrintButton />
      </div>

      {data.days.map((day) => (
        <section
          key={day.id}
          className="rounded-xl border border-gray-300 p-4 print:break-inside-avoid"
        >
          <h2 className="font-bold">
            {dayNames[day.day_of_week]} — {faNum(day.target_calories)} کالری
          </h2>
          {day.note && (
            <p className="mt-1 text-[11px] text-gray-600">{day.note}</p>
          )}
          <div className="mt-2 space-y-2">
            {day.meals.map((meal) => (
              <div key={meal.id}>
                <p className="text-sm font-bold">
                  {meal.title}
                  {meal.meal_time
                    ? ` (${meal.meal_time.slice(0, 5)})`
                    : ""} — {faNum(meal.calories)} کالری
                </p>
                <ul className="mr-4 list-disc text-[11px] text-gray-700">
                  {meal.items.map((item) => (
                    <li key={item.id}>
                      {item.name}
                      {item.amount_text ? ` — ${item.amount_text}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
