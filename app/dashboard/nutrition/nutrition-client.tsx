"use client";

import type { ReactNode } from "react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconApple,
  IconBolt,
  IconBread,
  IconCheck,
  IconClock,
  IconCoffee,
  IconDroplet,
  IconFlame,
  IconMeat,
  IconPill,
  IconSalad,
  IconScale,
  IconSoup,
  IconTarget,
} from "@tabler/icons-react";

import { saveMealLogs, setWaterGlasses } from "@/src/lib/dashboard/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
import type { NutritionData } from "@/src/lib/dashboard/queries";
import type { DietDayRow, DietMealRow } from "@/src/lib/dashboard/types";

type Macro = "protein" | "carb" | "fat";

const macroMeta: Record<Macro, { label: string; icon: ReactNode }> = {
  protein: { label: "پروتئین", icon: <IconMeat size={18} stroke={1.8} /> },
  carb: { label: "کربوهیدرات", icon: <IconBread size={18} stroke={1.8} /> },
  fat: { label: "چربی", icon: <IconSalad size={18} stroke={1.8} /> },
};

const kindLabels: Record<string, string> = {
  cut: "رژیم کات",
  bulk: "رژیم حجم",
  maintain: "رژیم تثبیت",
};

function mealTime(value: string | null) {
  if (!value) return "—";
  return value.slice(0, 5);
}

function buildChecked(logs: NutritionData["logs"]): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const log of logs) {
    if (log.is_done && log.diet_item_id) map[log.diet_item_id] = true;
  }
  return map;
}

/** شروع هفتهی فارسی (شنبه) برای یک تاریخ YYYY-MM-DD */
function persianWeekStart(dateISO: string): string {
  const date = new Date(`${dateISO}T00:00:00Z`);
  const diff = (date.getUTCDay() + 1) % 7; // ۰=شنبه … ۶=جمعه
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().slice(0, 10);
}

/** تاریخ میلادی روز Shshبه…جمعه در هفتهی فارسی انتخابشده */
function dateOfWeekStart(weekStartISO: string, dayOfWeek: number): string {
  const date = new Date(`${weekStartISO}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dayOfWeek);
  return date.toISOString().slice(0, 10);
}

export function NutritionClient({ data }: { data: NutritionData }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const days = data.days;
  const todayDay = days.find((item) => item.day_of_week === data.weekday) ?? null;

  // هفتهی فارسی (شنبه…جمعه) تاریخ انتخابشده؛ تاریخ واقعی هر کارت
  const weekStart = persianWeekStart(data.today);
  const dateForDay = (dayOfWeek: number) => dateOfWeekStart(weekStart, dayOfWeek);

  // روزِ برنامه‌ی منطبق با تاریخ انتخاب‌شده
  const dayForDateId = (todayDay ?? days[0])?.id ?? "";

  // کلیک هر کارت، تاریخ را عوض میکند؛ با remount، activeDay همان تاریخ است
  const activeId = dayForDateId;
  const [checked, setChecked] = useState<Record<string, boolean>>(() => buildChecked(data.logs));
  const [water, setWater] = useState(data.water?.glasses ?? 0);

  const activeDay: DietDayRow | null =
    days.find((item) => item.id === activeId) ?? days[0] ?? null;

  // کالری مصرف‌شده = مجموع سهم تیک‌خورده از کالری هر وعده.
  // چون کالری آیتم‌ها همیشه دقیقاً با کالری وعده جمع نمی‌شود، سهم هر آیتم
  // به‌نسبت کالری خودش از کالری وعده محاسبه می‌شود تا جمع نهایی با برنامه هم‌خوان باشد.
  const consumed = useMemo(() => {
    if (!activeDay) return 0;
    return Math.round(
      activeDay.meals.reduce((sum, meal) => {
        const itemsTotal = meal.items.reduce(
          (inner, item) => inner + Math.max(0, item.calories ?? 0),
          0
        );
        const itemsDone = meal.items
          .filter((item) => checked[item.id])
          .reduce((inner, item) => inner + Math.max(0, item.calories ?? 0), 0);

        if (itemsTotal <= 0) {
          // آیتم‌ها کالری ثبت‌شده ندارند؛ کل کالری وعده ملاک است.
          return meal.items.every((item) => checked[item.id])
            ? sum + Math.max(0, meal.calories ?? 0)
            : sum;
        }

        return sum + ((meal.calories ?? 0) * itemsDone) / itemsTotal;
      }, 0)
    );
  }, [activeDay, checked]);

  const targetCalories = activeDay?.target_calories ?? 0;
  const progress = targetCalories
    ? Math.min(100, Math.round((consumed / targetCalories) * 100))
    : 0;

  const totalMealsDone = activeDay
    ? activeDay.meals.filter((meal) =>
      meal.items.every((item) => checked[item.id])
    ).length
    : 0;

  const waterTarget = data.water?.target_glasses ?? 8;

  const latest = data.measurements[0] ?? null;
  const previous = data.measurements[1] ?? null;
  const weightDelta =
    latest?.weight_kg !== null &&
      latest?.weight_kg !== undefined &&
      previous?.weight_kg !== null &&
      previous?.weight_kg !== undefined
      ? latest.weight_kg - previous.weight_kg
      : null;

  function persist(
    entries: { itemId: string; itemName: string; calories: number }[],
    done: boolean,
    revert: () => void
  ) {
    startTransition(async () => {
      const result = await saveMealLogs({ entries, done, loggedOn: data.today });
      if (result.ok) {
        router.refresh();
      } else {
        revert();
        toast.error(result.error);
      }
    });
  }

  function toggleItem(item: { id: string; name: string; calories: number }) {
    const next = !checked[item.id];
    setChecked((prev) => ({ ...prev, [item.id]: next }));
    persist(
      [{ itemId: item.id, itemName: item.name, calories: item.calories }],
      next,
      () => setChecked((prev) => ({ ...prev, [item.id]: !next }))
    );
  }

  function toggleMeal(meal: DietMealRow) {
    const allDone = meal.items.every((item) => checked[item.id]);
    const next = !allDone;

    setChecked((prev) => {
      const map = { ...prev };
      meal.items.forEach((item) => {
        map[item.id] = next;
      });
      return map;
    });

    persist(
      meal.items.map((item) => ({
        itemId: item.id,
        itemName: item.name,
        calories: item.calories,
      })),
      next,
      () =>
        setChecked((prev) => {
          const map = { ...prev };
          meal.items.forEach((item) => {
            map[item.id] = allDone;
          });
          return map;
        })
    );
  }

  function changeWater(next: number) {
    const value = Math.max(0, Math.min(8, next));
    const before = water;
    setWater(value);
    startTransition(async () => {
      const result = await setWaterGlasses(value, data.today);
      if (result.ok) {
        router.refresh();
      } else {
        setWater(before);
        toast.error(result.error);
      }
    });
  }

  if (days.length === 0) {
    return (
      <>
        <section className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="dash-heading text-xl md:text-2xl font-extrabold">
              تغذیه و رژیم
            </h2>
            <p className="dash-muted text-xs md:text-sm mt-1.5">
              برنامه غذایی روزانه، وعده‌ها، درشت‌مغذی‌ها و مصرف آب
            </p>
          </div>
        </section>

        <section className="dash-card rounded-2xl p-8 text-center space-y-3">
          <IconSalad size={32} stroke={1.5} className="dash-muted mx-auto" />
          <h3 className="dash-heading text-base font-bold">
            هنوز رژیم غذایی فعالی نداری
          </h3>
          <p className="dash-muted text-xs leading-relaxed">
            پس از دریافت رژیم از مربی تغذیه، وعده‌ها و کالری روزانه همین‌جا نمایش
            داده می‌شود.
          </p>
          <Link
            href="/support"
            className="btn-primary inline-block rounded-xl px-4 py-2 text-xs font-bold"
          >
            درخواست رژیم
          </Link>
        </section>
      </>
    );
  }

  const plan = data.plan;

  return (
    <>
      {/* عنوان صفحه */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl md:text-2xl font-extrabold">
            تغذیه و رژیم
          </h2>
          <p className="dash-muted text-xs md:text-sm mt-1.5">
            برنامه غذایی روزانه، وعده‌ها، درشت‌مغذی‌ها و مصرف آب
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">

          <div className="dash-chip flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
            <IconTarget size={18} stroke={1.8} />
            <span>
              {plan?.kind ? kindLabels[plan.kind] ?? "رژیم" : "رژیم"} — هدف{" "}
              {faNum(targetCalories)} کالری
            </span>
          </div>
        </div>
      </section>

      {/* خلاصه امروز */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="hero-panel fp-glow rounded-2xl p-5 md:p-6 lg:col-span-2 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold">
                <IconFlame size={14} stroke={1.8} />
                کالری امروز
              </span>
              <h3 className="mt-3 text-lg md:text-xl font-extrabold">
                {faNum(consumed)} از {faNum(targetCalories)} کالری
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                {plan?.nutritionist_name
                  ? `مربی تغذیه: ${plan.nutritionist_name}`
                  : "برنامه تغذیه اختصاصی"}
                {activeDay?.note ? ` — ${activeDay.note}` : ""}
              </p>
            </div>
            <div className="dash-chip rounded-xl px-3 py-2 text-center shrink-0 ">
              <p className="text-lg font-extrabol leading-none ">{faNum(progress)}<span className="text-xs">درصد</span></p>
              <p className="mt-1 text-[10px] opacity-70">از هدف روز</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] opacity-75 mb-2">
              <span>
                {faNum(totalMealsDone)} وعده کامل از {faNum(activeDay?.meals.length ?? 0)} وعده
              </span>
              <span>{faNum(Math.max(0, targetCalories - consumed))} کالری باقی‌مانده</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[var(--hero-accent)] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/nutrition"
              className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              <IconSoup size={16} stroke={2} />
              ثبت وعده جدید
            </Link>
            <Link
              href="/dashboard/nutrition/print"
              className="rounded-xl border border-white/25 px-4 py-2.5 text-xs font-bold transition-colors hover:bg-white/10"
            >
              دریافت رژیم PDF
            </Link>
          </div>
        </div>

        {/* درشت‌مغذی‌ها و آب */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="dash-card rounded-2xl p-4">
            <p className="dash-muted text-[11px]">درشت‌مغذی‌های امروز<span className="text-xs">(بر حسب درصد)</span></p>
            <div className="mt-3 space-y-2.5">
              {(["protein", "carb", "fat"] as Macro[]).map((key) => {
                const percent =
                  key === "protein"
                    ? plan?.protein_pct ?? 0
                    : key === "carb"
                      ? plan?.carb_pct ?? 0
                      : plan?.fat_pct ?? 0;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="dash-heading flex items-center gap-1.5 font-bold">
                        {macroMeta[key].icon}
                        {macroMeta[key].label}
                      </span>
                      <span className="dash-muted text-sm">{faNum(percent)} {''}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--dash-chip-bg)]">
                      <div
                        className="h-full rounded-full bg-[var(--hero-accent)]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="dash-card rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <p className="dash-muted text-[11px]">مصرف آب</p>
              <span className="dash-heading text-xs font-extrabold">
                {faNum(water)} از {faNum(waterTarget)} لیوان
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {Array.from({ length: waterTarget }).map((_, index) => {
                const filled = index < water;
                return (
                  <button
                    key={index}
                    onClick={() => changeWater(index + 1 === water ? index : index + 1)}
                    aria-label={`لیوان ${index + 1}`}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${filled
                      ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                      : "border-[var(--dash-line)] dash-chip"
                      }`}
                  >
                    <IconDroplet size={15} stroke={2} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* انتخاب روز */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="dash-heading text-base font-bold">برنامه روز</h3>
          <span className="dash-muted text-xs">روی هر روز بزن</span>
        </div>
        <div className="grid grid-cols-3 gap-2 md:gap-3">
          {days.map((item) => {
            const isActive = item.id === activeId;
            const cardDate = dateForDay(item.day_of_week);
            return (
              <button
                key={item.id}
                onClick={() => router.push(`/dashboard/nutrition?date=${cardDate}`)}
                aria-pressed={isActive}
                className={`rounded-xl p-2.5 text-center transition-all duration-200 border-2 ${isActive
                  ? "-translate-y-1 border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-md ring-2 ring-[var(--hero-accent)] ring-offset-1"
                  : "dash-card border-[var(--dash-line)] hover:-translate-y-0.5"
                  }`}
              >
                <p className={`text-[11px] ${isActive ? "opacity-80" : "dash-muted"}`}>
                  {["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"][item.day_of_week]}
                </p>
                <p className={`mt-0.5 text-[10px] font-bold ${isActive ? "opacity-90" : "dash-heading"}`}>
                  {isoToJalali(cardDate)}
                </p>
                <p className={`mt-1 text-sm font-extrabold ${isActive ? "" : "dash-heading"}`}>
                  {faNum(item.target_calories)}
                </p>
                <p className={`text-[10px] ${isActive ? "opacity-80" : "dash-muted"}`}>کالری</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* وعده‌های غذایی */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="dash-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dash-line)] pb-4">
            <div>
              <h3 className="dash-heading text-base font-bold">
                وعده‌های {activeDay?.day_of_week !== undefined
                  ? ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"][activeDay.day_of_week]
                  : "روز"}
              </h3>
              <p className="dash-muted mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="dash-chip flex items-center gap-1 rounded-md px-2 py-0.5 font-bold">
                  {isoToJalali(data.today)}
                </span>
                <span className="flex items-center gap-1">
                  <IconClock size={14} stroke={1.8} />
                  {faNum(activeDay?.meals.length ?? 0)} وعده
                </span>
                <span className="flex items-center gap-1">
                  <IconFlame size={14} stroke={1.8} />
                  {`${faNum(consumed)} کالری ثبت‌شده`}
                </span>
              </p>
            </div>
            <div className="dash-chip rounded-xl px-3 py-2 text-center">
              <p className="text-sm font-extrabold leading-none">
                {faNum(activeDay?.meals.filter((meal) => meal.items.every((item) => checked[item.id])).length ?? 0)}/
                {faNum(activeDay?.meals.length ?? 0)}
              </p>
              <p className="mt-1 text-[10px] opacity-70">وعده</p>
            </div>
          </div>

          <div className="mt-2 divide-y divide-[var(--dash-line)]">
            {activeDay?.meals.map((meal) => {
              const done = meal.items.every((item) => checked[item.id]);
              return (
                <div key={meal.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleMeal(meal)}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${done
                        ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                        : "border-[var(--dash-line)] dash-chip"
                        }`}
                      aria-label={`تکمیل ${meal.title}`}
                    >
                      {done ? (
                        <IconCheck size={15} stroke={2.6} />
                      ) : (
                        <IconCoffee size={15} stroke={1.8} />
                      )}
                    </button>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`dash-heading text-sm font-bold ${done ? "line-through opacity-60" : ""}`}
                        >
                          {meal.title}
                        </p>
                        <span className="dash-muted text-[10px]">
                          {mealTime(meal.meal_time)}
                        </span>
                      </div>
                      <p className="dash-muted mt-0.5 text-[11px]">
                        {macroMeta[(meal.macro_primary ?? "protein") as Macro].label} :{" "}
                        {faNum(meal.calories)} کالری
                      </p>
                    </div>
                    <span className="dash-chip rounded-lg px-2.5 py-1 text-[11px] font-bold">
                      {faNum(meal.items.length)} آیتم
                    </span>
                  </div>

                  <ul className="mt-2 space-y-1.5 pr-11">
                    {meal.items.map((item) => {
                      const isDone = !!checked[item.id];
                      return (
                        <li key={item.id}>
                          <button
                            onClick={() => toggleItem(item)}
                            className="flex w-full items-center justify-between gap-3 text-right"
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded border ${isDone
                                  ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                                  : "border-[var(--dash-line)]"
                                  }`}
                              >
                                {isDone && <IconCheck size={11} stroke={3} />}
                              </span>
                              <span
                                className={`text-xs ${isDone ? "dash-muted line-through" : "dash-heading"}`}
                              >
                                {item.name}
                              </span>
                              <span className="dash-muted text-[10px]">
                                {item.amount_text}
                              </span>
                            </span>
                            <span className="dash-muted text-[12px] text-center">
                              {faNum(item.calories)} <span className="text-xs">کالری</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-[var(--dash-line)] pt-4">
            <span className="dash-muted text-[11px]">
              {faNum(totalMealsDone)} از {faNum(activeDay?.meals.length ?? 0)} وعده امروز کامل شد
            </span>
            <Link
              href="/dashboard/progress"
              className="btn-primary rounded-xl px-4 py-2 text-xs font-bold"
            >
              پایان روز
            </Link>
          </div>
        </div>

        {/* ستون کناری */}
        <div className="space-y-4">
          <div className="dash-card rounded-2xl p-5">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconApple size={18} stroke={1.8} />
              یادداشت مربی تغذیه
            </h4>
            <p className="dash-muted mt-2 text-xs leading-relaxed">
              {plan?.description ??
                "یادداشت اختصاصی مربی تغذیه هنوز ثبت نشده است."}
            </p>
          </div>

          <div className="dash-card rounded-2xl p-5">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconPill size={18} stroke={1.8} />
              مکمل‌های امروز
            </h4>
            <ul className="dash-muted mt-3 space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--hero-accent)]" />
                مولتی‌ویتامین — همراه صبحانه
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--hero-accent)]" />
                ویتامین D — نیم‌ساعت بعد ناهار
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--hero-accent)]" />
                پروتئین وی — پس از تمرین
              </li>
            </ul>
          </div>

          <div className="dash-card rounded-2xl p-5">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconScale size={18} stroke={1.8} />
              وزن و شاخص‌ها
            </h4>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="dash-heading text-lg font-extrabold">
                  {latest?.weight_kg !== null && latest?.weight_kg !== undefined
                    ? faNum(latest.weight_kg, 1)
                    : "—"}
                </p>
                <p className="dash-muted text-[10px]">کیلوگرم — آخرین ثبت</p>
              </div>
              {weightDelta !== null && (
                <div className="dash-chip flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold">
                  <IconBolt size={13} stroke={2} />
                  {weightDelta > 0 ? "+" : weightDelta < 0 ? "−" : ""}
                  {faNum(Math.abs(weightDelta), 1)} نسبت به قبل
                </div>
              )}
            </div>
            <Link
              href="/dashboard/progress"
              className="dash-control mt-4 block w-full rounded-xl px-4 py-2 text-center text-xs font-bold"
            >
              ثبت وزن جدید
            </Link>
          </div>
        </div>
      </section>

      {/* نمای هفته */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="dash-heading text-base font-bold">نمای هفته</h3>
          <span className="dash-muted text-xs">{faNum(days.length)} روز</span>
        </div>
        <div className="dash-card overflow-hidden rounded-2xl">
          {days.map((item, index) => (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 p-4 ${index !== days.length - 1 ? "border-b border-[var(--dash-line)]" : ""
                }`}
            >
              <div className="flex items-center gap-3">
                <span className="dash-chip flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-bold">
                  {faNum(item.day_of_week + 1)}
                </span>
                <div>
                  <p className="dash-heading text-xs font-bold">
                    {["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"][item.day_of_week]}
                  </p>
                  <p className="dash-muted text-[10px]">
                    {faNum(item.meals.length)} وعده
                  </p>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${item.day_of_week === data.weekday
                  ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                  : "dash-chip"
                  }`}
              >
                {faNum(item.target_calories)} کالری
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
