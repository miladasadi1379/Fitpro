"use client";

/** کلاینت تغذیه‌ی کاربر: روزها، وعده‌ها و نمای هفته. */
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconApple,
  IconBolt,
  IconBread,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconCoffee,
  IconDroplet,
  IconFlame,
  IconMeat,
  IconPill,
  IconSalad,
  IconScale,
  IconTarget,
} from "@tabler/icons-react";
import { saveMealLogs, setWaterGlasses } from "@/src/lib/dashboard/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
import { Button } from "@/components/ui/button"

const weekDays = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

const macroMeta = {
  protein: {
    label: "پروتئین",
    icon: <IconMeat size={17} stroke={1.8} />,
    color: "#fb923c",
  },
  carb: {
    label: "کربوهیدرات",
    icon: <IconBread size={17} stroke={1.8} />,
    color: "#a78bfa",
  },
  fat: {
    label: "چربی",
    icon: <IconSalad size={17} stroke={1.8} />,
    color: "#34d399",
  },
};

const kindLabels = {
  cut: "رژیم کات",
  bulk: "رژیم حجم",
  maintain: "رژیم تثبیت",
};

/** عکس وعده بر اساس عنوانش؛ برای وعده‌های ناشناخته، عکس میان‌وعده */
function mealPhoto(title) {
  const name = (title ?? "").trim();
  if (name.includes("صبح")) return "/nutrition/breakfast.jpg";
  if (name.includes("ناهار")) return "/nutrition/lunch.jpg";
  if (name.includes("شام")) return "/nutrition/dinner.jpg";
  return "/nutrition/snack.jpg";
}

function mealTime(value) {
  if (!value) return "—";
  return value.slice(0, 5);
}

function buildChecked(logs) {
  const map = {};
  for (const log of logs) {
    if (log.is_done && log.diet_item_id) map[log.diet_item_id] = true;
  }
  return map;
}

/** شروع هفته‌ی فارسی (شنبه) برای یک تاریخ YYYY-MM-DD */
function persianWeekStart(dateISO) {
  const date = new Date(`${dateISO}T00:00:00Z`);
  const diff = (date.getUTCDay() + 1) % 7; // ۰=شنبه … ۶=جمعه
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().slice(0, 10);
}

/** تاریخ میلادی روز شنبه…جمعه در هفته‌ی فارسی انتخاب‌شده */
function dateOfWeekStart(weekStartISO, dayOfWeek) {
  const date = new Date(`${weekStartISO}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dayOfWeek);
  return date.toISOString().slice(0, 10);
}

export function NutritionClient({ data }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const carouselRef = useRef(null);
  const cardRefs = useRef({});
  const days = data.days;
  const todayDay =
    days.find((item) => item.day_of_week === data.weekday) ?? null;

  // هفته‌ی فارسی (شنبه…جمعه) تاریخ انتخاب‌شده؛ تاریخ واقعی هر کارت
  const weekStart = persianWeekStart(data.today);
  const dateForDay = (dayOfWeek) => dateOfWeekStart(weekStart, dayOfWeek);

  // روزِ برنامه‌ی منطبق با تاریخ انتخاب‌شده
  const dayForDateId = (todayDay ?? days[0])?.id ?? "";

  // کلیک هر کارت، تاریخ را عوض می‌کند؛ با remount، activeDay همان تاریخ است
  const activeId = dayForDateId;

  const [checked, setChecked] = useState(() => buildChecked(data.logs));
  const [water, setWater] = useState(data.water?.glasses ?? 0);

  const activeDay =
    days.find((item) => item.id === activeId) ?? days[0] ?? null;

  // کالری مصرف‌شده = مجموع سهم تیک‌خورده از کالری هر وعده.
  // چون کالری آیتم‌ها همیشه دقیقاً با کالری وعده جمع نمی‌شود، سهم هر آیتم
  // به‌نسبت کالری خودش از کالری وعده محاسبه می‌شود تا جمع نهایی با برنامه هم‌خوان باشد.
  const consumed = useMemo(() => {
    if (!activeDay) return 0;
    return Math.round(
      activeDay.meals.reduce(
        (sum, meal) =>
          sum +
          meal.items.reduce(
            (inner, item) =>
              checked[item.id] ? inner + Math.max(0, item.calories ?? 0) : inner,
            0,
          ),
        0,
      ),
    );
  }, [activeDay, checked]);

  // درشت‌مغذی واقعی روز: هدف (همه‌ی آیتم‌ها) و مصرف‌شده (آیتم‌های تیک‌خورده)
  const dayMacros = useMemo(() => {
    const total = { protein: 0, carb: 0, fat: 0 };
    const done = { protein: 0, carb: 0, fat: 0 };
    for (const meal of activeDay?.meals ?? []) {
      for (const item of meal.items) {
        total.protein += item.protein_g ?? 0;
        total.carb += item.carb_g ?? 0;
        total.fat += item.fat_g ?? 0;
        if (checked[item.id]) {
          done.protein += item.protein_g ?? 0;
          done.carb += item.carb_g ?? 0;
          done.fat += item.fat_g ?? 0;
        }
      }
    }
    return { total, done };
  }, [activeDay, checked]);

  // کارت روز فعال (امروز) همیشه وسط کروسل باشد
  useEffect(() => {
    cardRefs.current[activeId]?.scrollIntoView({
      inline: "center",
      block: "nearest",
    });
  }, [activeId]);

  const targetCalories = activeDay?.target_calories ?? 0;
  const progress = targetCalories
    ? Math.min(100, Math.round((consumed / targetCalories) * 100))
    : 0;
  const totalMealsDone = activeDay
    ? activeDay.meals.filter((meal) =>
      meal.items.every((item) => checked[item.id]),
    ).length
    : 0;
  const waterTarget = data.water?.target_glasses ?? 8;
  const waterPercent = waterTarget
    ? Math.min(100, Math.round((water / waterTarget) * 100))
    : 0;
  const latest = data.measurements[0] ?? null;
  const previous = data.measurements[1] ?? null;
  const weightDelta =
    latest?.weight_kg !== null &&
      latest?.weight_kg !== undefined &&
      previous?.weight_kg !== null &&
      previous?.weight_kg !== undefined
      ? latest.weight_kg - previous.weight_kg
      : null;

  const maxTarget = Math.max(
    1,
    ...days.map((item) => item.target_calories ?? 0),
  );
  const averageTarget = days.length
    ? Math.round(
      days.reduce((sum, item) => sum + (item.target_calories ?? 0), 0) /
      days.length,
    )
    : 0;
  const weekTargetTotal = days.reduce(
    (sum, item) => sum + (item.target_calories ?? 0),
    0,
  );

  // کالری ثبت‌شده‌ی واقعی هر روز هفته (از meal_logs)
  const weekConsumed = useMemo(() => {
    const map = {};
    for (const log of data.weekLogs ?? []) {
      if (!log.is_done) continue;
      map[log.logged_on] =
        (map[log.logged_on] ?? 0) + Math.max(0, log.calories ?? 0);
    }
    return map;
  }, [data.weekLogs]);

  function persist(entries, done, revert) {
    startTransition(async () => {
      const result = await saveMealLogs({
        entries,
        done,
        loggedOn: data.today,
      });
      if (result.ok) {
        router.refresh();
      } else {
        revert();
        toast.error(result.error);
      }
    });
  }

  function toggleItem(item) {
    const next = !checked[item.id];
    setChecked((prev) => ({ ...prev, [item.id]: next }));
    persist(
      [{ itemId: item.id, itemName: item.name, calories: item.calories }],
      next,
      () => setChecked((prev) => ({ ...prev, [item.id]: !next })),
    );
  }

  function toggleMeal(meal) {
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
        }),
    );
  }

  function changeWater(next) {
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

  function scrollDays(direction) {
    const index = days.findIndex((item) => item.id === activeId);
    const nextIndex = Math.min(
      days.length - 1,
      Math.max(0, (index < 0 ? 0 : index) + direction),
    );
    cardRefs.current[days[nextIndex]?.id]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }

  if (days.length === 0) {
    return (
      <div className="workouts-glass space-y-6">
        <div aria-hidden="true" className="workouts-mist">
          <span className="mist mist-1" />
          <span className="mist mist-2" />
          <span className="mist mist-3" />
          <span className="mist mist-4" />
          <span className="mist mist-5" />
        </div>
        <section>
          <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold">
            <IconSalad
              size={14}
              stroke={2}
              className="text-[var(--hero-accent)]"
            />
            پنل تغذیه
          </span>
          <h2 className="dash-heading mt-3 text-2xl font-extrabold md:text-3xl">
            تغذیه و رژیم
          </h2>
        </section>
        <section className="glass-card rounded-3xl p-8 text-center space-y-3">
          <IconSalad size={32} stroke={1.5} className="dash-muted mx-auto" />
          <h3 className="dash-heading text-base font-bold">
            هنوز رژیم غذایی فعالی نداری
          </h3>
          <p className="dash-muted text-xs leading-relaxed">
            پس از دریافت رژیم از مربی تغذیه، وعده‌ها و کالری روزانه همین‌جا
            نمایش داده می‌شود.
          </p>
          <Link
            href="/support"
            className="btn-primary inline-block rounded-xl px-4 py-2 text-xs font-bold"
          >
            درخواست رژیم
          </Link>
        </section>
      </div>
    );
  }

  const plan = data.plan;

  return (
    <div className="workouts-glass space-y-6">
      {/* دایره‌های مه‌آلود پشت کارت‌های شیشه‌ای */}
      <div aria-hidden="true" className="workouts-mist">
        <span className="mist mist-1" />
        <span className="mist mist-2" />
        <span className="mist mist-3" />
        <span className="mist mist-4" />
        <span className="mist mist-5" />
      </div>

      {/* عنوان صفحه */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold">
            <IconSalad
              size={14}
              stroke={2}
              className="text-[var(--hero-accent)]"
            />
            پنل تغذیه
          </span>
          <h2 className="dash-heading mt-3 text-2xl font-extrabold md:text-3xl">
            تغذیه و رژیم
          </h2>
          <p className="dash-muted mt-2 max-w-xl text-xs leading-relaxed md:text-sm">
            برنامه غذایی روزانه، وعده‌ها، درشت‌مغذی‌ها و مصرف آب
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-chip flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold">
            <IconTarget
              size={18}
              stroke={1.8}
              className="text-[var(--hero-accent)]"
            />
            <span>
              {plan?.kind ? (kindLabels[plan.kind] ?? "رژیم") : "رژیم"} — هدف{" "}
              {faNum(targetCalories)} کالری
            </span>
          </div>
          <div className="glass-chip flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold">
            <IconClock
              size={17}
              stroke={1.8}
              className="text-[var(--hero-accent)]"
            />
            <span>{isoToJalali(data.today)}</span>
          </div>
        </div>
      </section>

      {/* خلاصه امروز */}
      <section className="grid gap-4 lg:grid-cols-5  bg-transparent backdrop-blur-2xl ">
        {/* حلقه‌ی کالری */}
        <div className="glass-cadrd glasvs-lift bg-transparent backdrop-blur-2xl rounded-3xl p-5 md:p-6 lg:col-span-2 shadow-3xl  ">
          <div className="flex items-center justify-between  shadow-3xl">
            <p className="dash-muted text-[12px] font-bold">کالری امروز</p>
            <span className="glass-icon size-9 rounded-xl">
              <IconFlame size={18} stroke={1.9} />
            </span>
          </div>

          <div className="relative mx-auto mt-3 h-44 w-44">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90  ">
              <circle cx="60" cy="60" r="52" className="donut-track " />
              <circle
                cx="60"
                cy="60"
                r="52"
                className="donut-value "
                style={{
                  strokeDasharray: `${(progress / 100) * 326.7} 326.7`,
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="dash-muted text-[11px] font-bold">
                کالری مصرفی
              </span>
              <span className="dash-heading text-3xl font-extrabold tabular-nums">
                {faNum(consumed)}
              </span>
              <span className="dash-muted mt-0.5 text-[11px]">
                از {faNum(targetCalories)} کالری
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl px-3 py-2 glass-chip text-[12px] font-bold">
            <span className="flex items-center gap-1.5">
              <IconCheck size={14} stroke={2.6} />
              {faNum(progress)}{" "}درصد تکمیل
            </span>
            <span className="dash-muted">
              {faNum(Math.max(0, targetCalories - consumed))} کالری باقی‌مانده
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/dashboard/nutrition/print"
              className=" flex-1 rounded-xl  text-center text-xs font-bold"
            >
              <Button varaint='ghost' className='w-full bg-forest text-white   p-5'> دریافت رژیم PDF</Button>
            </Link>
            <span className="bg-linear-to-l from-sage to-forest text-white  flex items-center gap-1.5 rounded-xl px-3 text-[12px] font-bold">
              {faNum(totalMealsDone)}/{faNum(activeDay?.meals.length ?? 0)} وعده
            </span>
          </div>
        </div>

        {/* درشت‌مغذی‌ها و آب */}
        <div className="glass-cadd glass-lift rounded-3xl p-5 md:p-6 lg:col-span-3  ">
          <div className="flex items-center justify-between">
            <p className="dash-muted text-[12px] font-bold">
              مصارف امروز
            </p>
            <span className="glass-chip rounded-full px-2.5 py-1 text-[11px] font-bold">
              {faNum(targetCalories)} کالری
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["fat", "protein", "carb"].map((key) => {
              const target = dayMacros.total[key];
              const done = dayMacros.done[key];
              const percent = target
                ? Math.min(100, Math.round((done / target) * 100))
                : 0;
              return (
                <div
                  key={key}
                  className="flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center"
                >
                  <span
                    className="macro-ring"
                    style={{
                      backgroundImage: `conic-gradient(${macroMeta[key].color} ${percent}%, rgba(148, 163, 184, 0.18) 0)`,
                    }}
                  >
                    <span className="macro-ring-core">{macroMeta[key].icon}</span>
                  </span>
                  <div>
                    <p className="dash-heading text-sm font-extrabold tabular-nums">
                      {faNum(Math.round(target))}
                      <span className="dash-muted ms-1 text-[10px] font-bold">
                        گرم
                      </span>
                    </p>
                    <p className="dash-muted text-[11px] font-bold">
                      {macroMeta[key].label}
                    </p>
                    <p className="dash-muted text-[10px]">
                      مصرف {faNum(Math.round(done))} گرم
                    </p>
                    <p className="dash-muted text-[10px]">{faNum(percent)}٪</p>
                  </div>
                </div>
              );
            })}

            {/* آب: همین‌جا حلقه و دکمه‌های ثبت */}
            <div className="flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center">
              <button
                type="button"
                onClick={() =>
                  changeWater(water >= waterTarget ? 0 : water + 1)
                }
                aria-label="افزودن یک لیوان آب"
                className="macro-ring"
                style={{
                  backgroundImage: `conic-gradient(#38bdf8 ${waterPercent}%, rgba(148, 163, 184, 0.18) 0)`,
                }}
              >
                <span className="macro-ring-core">
                  <IconDroplet size={17} stroke={1.9} />
                </span>
              </button>
              <div>
                <p className="dash-heading text-sm font-extrabold tabular-nums">
                  {faNum(water, 1)}
                  <span className="dash-muted ms-1 text-[10px] font-bold">
                    از {faNum(waterTarget)}
                  </span>
                </p>
                <p className="dash-muted text-[11px] font-bold">آب</p>
                <p className="dash-muted text-[10px]">{faNum(waterPercent)}٪</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[var(--dash-line)] pt-3">
            {Array.from({ length: waterTarget }).map((_, index) => {
              const filled = index < water;
              return (
                <button
                  key={index}
                  onClick={() =>
                    changeWater(index + 1 === water ? index : index + 1)
                  }
                  aria-label={`لیوان ${index + 1}`}
                  className={`flex h-7 flex-1 items-center justify-center rounded-lg border transition-colors ${filled
                    ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                    : "border-[var(--dash-line)] glass-chip"
                    }`}
                >
                  <IconDroplet size={13} stroke={2} />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* برنامه روز — کروسل */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="dash-heading text-base font-bold">برنامه روز</h3>
            <p className="dash-muted mt-0.5 text-[11px]">
              با انگشت به چپ و راست بکش یا با فلش‌ها روز را عوض کن
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollDays(-1)}
              aria-label="روزهای قبلی"
              className="glass-chip flex size-9 items-center justify-center rounded-xl transition-transform hover:-translate-y-0.5"
            >
              <IconChevronRight size={18} stroke={2} />
            </button>
            <button
              type="button"
              onClick={() => scrollDays(1)}
              aria-label="روزهای بعدی"
              className="glass-chip flex size-9 items-center justify-center rounded-xl transition-transform hover:-translate-y-0.5"
            >
              <IconChevronLeft size={18} stroke={2} />
            </button>
          </div>
        </div>

        <div ref={carouselRef} className="day-track" dir="rtl">
          {days.map((item) => {
            const isActive = item.id === activeId;
            const cardDate = dateForDay(item.day_of_week);
            return (
              <button
                key={item.id}
                ref={(node) => {
                  cardRefs.current[item.id] = node;
                }}
                onClick={() =>
                  router.push(`/dashboard/nutrition?date=${cardDate}`)
                }
                aria-pressed={isActive}
                className={`day-card ${isActive ? "is-active" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold">
                    {weekDays[item.day_of_week]}
                  </span>
                  {item.day_of_week === data.weekday && (
                    <span className="day-card-badge">امروز</span>
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] opacity-70">
                  {isoToJalali(cardDate)}
                </span>
                <span className="mt-3 flex items-baseline gap-1">
                  <span className="text-xl font-extrabold tabular-nums">
                    {faNum(item.target_calories)}
                  </span>
                  <span className="text-[10px] opacity-70">کالری</span>
                </span>
                <span className="mt-2 flex items-center gap-1 text-[11px] opacity-80">
                  <IconCoffee size={13} stroke={1.8} />
                  {faNum(item.meals.length)} وعده
                  <span className="mx-0.5">·</span>
                  {faNum(item.meals.filter((meal) =>
                    meal.items.every((inner) => checked[inner.id]),
                  ).length)}{" "}
                  کامل
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* وعده‌های غذایی */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="glass-card rounded-3xl p-4 md:p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dash-line)] pb-4">
            <div>
              <h3 className="dash-heading text-base font-bold">
                وعده‌های{" "}
                {activeDay?.day_of_week !== undefined
                  ? weekDays[activeDay.day_of_week]
                  : "روز"}
              </h3>
              <p className="dash-muted mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="glass-chip flex items-center gap-1 rounded-md px-2 py-0.5 font-bold">
                  {isoToJalali(data.today)}
                </span>
                <span className="flex items-center gap-1">
                  <IconClock size={13} stroke={1.8} />
                  {faNum(activeDay?.meals.length ?? 0)} وعده
                </span>
                <span className="flex items-center gap-1">
                  <IconFlame size={13} stroke={1.8} />
                  {faNum(consumed)} کالری ثبت‌شده
                </span>
              </p>
            </div>
            <div className="glass-chip rounded-xl px-3 py-2 text-center">
              <p className="text-sm font-extrabold leading-none tabular-nums">
                {faNum(totalMealsDone)}{' '}
                <span className="mt-1 text-[11px] opacity-70">وعده از</span>{' '}
                {faNum(activeDay?.meals.length ?? 0)}{' '}
                <span className="mt-1 text-[11px] opacity-70">وعده خورده شد</span>
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-3">
            {(activeDay?.meals ?? []).map((meal) => {
              const done = meal.items.every((item) => checked[item.id]);
              const mealMacros = meal.items.reduce(
                (acc, item) => ({
                  protein: acc.protein + (item.protein_g ?? 0),
                  carb: acc.carb + (item.carb_g ?? 0),
                  fat: acc.fat + (item.fat_g ?? 0),
                }),
                { protein: 0, carb: 0, fat: 0 },
              );
              return (
                <article
                  key={meal.id}
                  className={`shadow-xl meal-card ${done ? "is-done" : ""}`}
                >


                  <div className="min-w-0 flex-1  overflow-hidden ">
                    <div className="m-auto mb-2  relative h-20 min-w-full shrink-0 overflow-hidden rounded-2xl border border-white/60 shadow-sm sm:h-24 sm:w-24">
                      <Image
                        src={mealPhoto(meal.title)}
                        alt={meal.title}
                        fill
                        sizes="150px"
                        className="object-cover md:w-ful"
                      />
                    </div>
                    <div className="flex items-start justify-between  gap-4">
                      <div className="min-w-0 ">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4
                            className={`dash-heading text-sm font-bold ${done ? "line-through opacity-60" : ""}`}
                          >
                            {meal.title}
                          </h4>
                          <span className="glass-chip rounded-md px-1.5 py-0.5 text-[10px] font-bold">
                            {mealTime(meal.meal_time)}
                          </span>
                        </div>
                        <p className="dash-muted mt-0.5 text-[11px]">
                          <span className="dash-heading font-bold">
                            {faNum(meal.calories)}
                          </span>{" "}
                          کالری
                          <span className="mx-1.5 opacity-50">·</span>
                          {faNum(meal.items.length)} آیتم
                        </p>
                        <div className="meal-macros">
                          <span>
                            <i style={{ background: macroMeta.protein.color }} />
                            پروتئین {faNum(Math.round(mealMacros.protein))}
                          </span>
                          <span>
                            <i style={{ background: macroMeta.carb.color }} />
                            کربوهیدرات {faNum(Math.round(mealMacros.carb))}
                          </span>
                          <span>
                            <i style={{ background: macroMeta.fat.color }} />
                            چربی {faNum(Math.round(mealMacros.fat))}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleMeal(meal)}
                        aria-label={`تکمیل ${meal.title}`}
                        aria-pressed={done}
                        className={`meal-check ml-1 ${done ? "is-on" : ""}`}
                      >
                        <IconCheck size={16} stroke={2.8} />
                      </button>
                    </div>
                    <div className="grid m-auto min-w-full">
                      <ul className="mt-2 w-full space-y-1">
                        {meal.items.map((item) => {
                          const isDone = !!checked[item.id];
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                onClick={() => toggleItem(item)}
                                className="flex max-sm: w-full items-center  justify-between gap-2 rounded-lg px-1 py-1 text-right transition-colors hover:bg-white/40 dark:hover:bg-white/5"
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={`item-check ${isDone ? "is-on" : ""}`}
                                  >
                                    <IconCheck size={11} stroke={3} />
                                  </span>
                                  <span
                                    className={`md:min-w-[10rem] max-sm:min-w-[6rem]  truncate text-[12px] ${isDone ? "dash-muted line-through" : "dash-heading"}`}
                                  >
                                    {item.name}
                                  </span>
                                  <span className="dash-muted shrink-0 text-[10px]">
                                    {item.amount_text}
                                  </span>
                                </span>
                                <span className="dash-muted shrink-0 text-[10px] tabular-nums">
                                  {faNum(item.calories)} کالری
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--dash-line)] pt-4">
            <span className="dash-muted text-[11px]">
              {faNum(totalMealsDone)} از {faNum(activeDay?.meals.length ?? 0)}{" "}
              وعده امروز کامل شد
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
          <div className="glass-card rounded-3xl p-5">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconApple
                size={18}
                stroke={1.8}
                className="text-[var(--hero-accent)]"
              />
              یادداشت مربی تغذیه
            </h4>
            {plan?.nutritionist_name && (
              <p className="dash-muted mt-1 text-[11px] font-bold">
                {plan.nutritionist_name}
              </p>
            )}
            <p className="dash-muted mt-2 text-xs leading-relaxed">
              {plan?.description ??
                "یادداشت اختصاصی مربی تغذیه هنوز ثبت نشده است."}
            </p>
          </div>

          <div className="glass-card rounded-3xl p-5">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconPill
                size={18}
                stroke={1.8}
                className="text-[var(--hero-accent)]"
              />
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

          <div className="glass-card rounded-3xl p-5">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconScale
                size={18}
                stroke={1.8}
                className="text-[var(--hero-accent)]"
              />
              وزن و شاخص‌ها
            </h4>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="dash-heading text-lg font-extrabold tabular-nums">
                  {latest?.weight_kg !== null && latest?.weight_kg !== undefined
                    ? faNum(latest.weight_kg, 1)
                    : "—"}
                </p>
                <p className="dash-muted text-[11px]">کیلوگرم — آخرین ثبت</p>
              </div>
              {weightDelta !== null && (
                <div className="glass-chip flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold">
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

          <div className="glass-hero rounded-3xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold">خلاصه روزانه</h4>
                <p className="mt-2 text-[11px] leading-relaxed opacity-80">
                  {progress >= 100
                    ? "هدف کالری امروز کامل شد؛ همین روند را ادامه بده."
                    : progress >= 60
                      ? `تا الان ${faNum(progress)}٪ از هدف کالری امروز را پوشش داده‌ای؛ با ادامه‌ی این روند به هدفت نزدیک‌تر می‌شوی.`
                      : `تا الان ${faNum(progress)}٪ از هدف امروز ثبت شده؛ وعده‌های باقی‌مانده را هم تیک بزن.`}
                </p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                <IconSalad size={20} stroke={1.7} />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* نمای هفته */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="dash-heading text-base font-bold">نمای هفته</h3>
            <p className="dash-muted mt-0.5 text-[11px]">
              کالری هدف در برابر کالری ثبت‌شده‌ی هر روز هفته
            </p>
          </div>
          <span className="glass-chip rounded-full px-3 py-1 text-[11px] font-bold">
            میانگین {faNum(averageTarget)} کالری در روز
          </span>
        </div>

        <div className="glass-card rounded-3xl p-4 md:p-6">
          <div className="week-bars">
            {days.map((item) => {
              const isActive = item.id === activeId;
              const isToday = item.day_of_week === data.weekday;
              const cardDate = dateForDay(item.day_of_week);
              const eaten = weekConsumed[cardDate] ?? 0;
              const height = Math.max(
                10,
                Math.round(((item.target_calories ?? 0) / maxTarget) * 100),
              );
              const eatenHeight = Math.min(
                100,
                Math.round((eaten / maxTarget) * 100),
              );
              const protein = Math.round(
                item.meals.reduce(
                  (sum, meal) =>
                    sum +
                    meal.items.reduce(
                      (inner, food) => inner + (food.protein_g ?? 0),
                      0,
                    ),
                  0,
                ),
              );
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    router.push(`/dashboard/nutrition?date=${cardDate}`)
                  }
                  aria-pressed={isActive}
                  className={`week-bar-col ${isActive ? "is-active" : ""}`}
                >
                  <span className="week-bar-value">
                    {faNum(item.target_calories)}
                  </span>
                  <span className="week-bar-track">
                    <span
                      className="week-bar-fill"
                      style={{ height: `${height}%` }}
                    />
                    {eaten > 0 && (
                      <span
                        className="week-bar-eaten"
                        style={{ height: `${eatenHeight}%` }}
                      >
                        {eatenHeight >= 14 && (
                          <span className="week-bar-eaten-label">
                            {faNum(eaten)}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                  <span className="week-bar-day">
                    {weekDays[item.day_of_week]}
                  </span>
                  <span className="week-bar-meta">
                    {faNum(protein)}گ پروتئین
                  </span>
                  {isToday && <span className="week-bar-dot" />}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-3 text-[11px]">
            <div className="dash-muted flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="week-legend week-legend-target" />
                هدف کالری
              </span>
              <span className="flex items-center gap-1.5">
                <span className="week-legend week-legend-eaten" />
                کالری ثبت‌شده
              </span>
            </div>
            <span className="dash-muted">
              مجموع هدف هفته {faNum(weekTargetTotal)} کالری
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
