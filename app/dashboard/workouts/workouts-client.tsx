"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconBarbell,
  IconCalendarEvent,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconClock,
  IconDroplet,
  IconFlame,
  IconPlayerPlay,
  IconRepeat,
  IconRun,
  IconTrophy,
} from "@tabler/icons-react";

import {
  finishWorkoutSession,
  logSet,
  saveBriefPlan,
  setExerciseDone,
} from "@/src/lib/dashboard/actions";
import {
  buildBriefPlan,
  type BriefPlan,
} from "@/src/lib/dashboard/brief-plans";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
import type { WorkoutsData } from "@/src/lib/dashboard/queries";

type DayState = "done" | "today" | "rest" | "upcoming";

const stateStyles: Record<DayState, string> = {
  done: "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)]",
  today: "border-[var(--hero-accent)] ring-2 ring-[var(--hero-accent)]",
  rest: "border-[var(--dash-line)] bg-transparent",
  upcoming: "border-[var(--dash-line)]",
};

const goalLabels: Record<string, string> = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

function daysBetween(startISO: string, endISO: string) {
  const start = new Date(`${startISO}T00:00:00Z`).getTime();
  const end = new Date(`${endISO}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

export function WorkoutsClient({ data }: { data: WorkoutsData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [startedKey, setStartedKey] = useState<string | null>(null);
  const [savedTitles, setSavedTitles] = useState<Set<string>>(
    () => new Set(data.savedPlans.map((plan) => plan.title))
  );

  const todayDay = data.days.find((item) => item.day.day_of_week === data.weekday);

  const [activeId, setActiveId] = useState<string>(
    todayDay?.day.id ?? data.days[0]?.day.id ?? ""
  );

  const [done, setDone] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const item of data.days) {
      for (const log of item.logs) {
        if (log.is_done) map[`${item.day.id}:${log.exercise_name}`] = true;
      }
    }
    return map;
  });

  const active = data.days.find((item) => item.day.id === activeId) ?? data.days[0];

  const views = useMemo(
    () =>
      data.days.map((item) => {
        const sessionDone = item.session?.status === "done";
        const state: DayState = item.day.is_rest
          ? "rest"
          : sessionDone
            ? "done"
            : item.day.day_of_week === data.weekday
              ? "today"
              : "upcoming";

        return {
          id: item.day.id,
          label: item.day.label,
          focus: item.day.focus,
          duration: item.day.duration_min ? `${faNum(item.day.duration_min)} دقیقه` : "—",
          calories: item.day.est_calories ? `${faNum(item.day.est_calories)} کالری` : "—",
          state,
        };
      }),
    [data.days, data.weekday]
  );

  const doneCount = active
    ? active.exercises.filter((exercise) => done[`${active.day.id}:${exercise.name}`])
      .length
    : 0;
  const progress = active?.exercises.length
    ? Math.round((doneCount / active.exercises.length) * 100)
    : 0;

  const activeSessionDone = active?.session?.status === "done";

  function toggle(exerciseName: string, nextDone: boolean) {
    if (!active) return;
    const key = `${active.day.id}:${exerciseName}`;

    setDone((prev) => ({ ...prev, [key]: nextDone }));

    startTransition(async () => {
      const result = await setExerciseDone({
        programDayId: active.day.id,
        scheduledOn: data.today,
        exerciseName,
        setNo: 1,
        done: nextDone,
      });

      if (result.ok) {
        router.refresh();
      } else {
        setDone((prev) => ({ ...prev, [key]: !nextDone }));
        toast.error(result.error);
      }
    });
  }

  function submitSet(
    exerciseName: string,
    set: { setNo: number; weightKg?: number; reps?: number }
  ) {
    if (!active) return;
    startTransition(async () => {
      const result = await logSet({
        programDayId: active.day.id,
        scheduledOn: data.today,
        exerciseName,
        setNo: set.setNo,
        weightKg: set.weightKg,
        reps: set.reps,
      });
      if (result.ok) {
        toast.success("ست ثبت شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function finishSession() {
    if (!active) return;
    startTransition(async () => {
      const result = await finishWorkoutSession({
        programDayId: active.day.id,
        scheduledOn: data.today,
        durationMin: active.day.duration_min ?? 0,
        caloriesBurned: active.day.est_calories ?? 0,
      });
      if (result.ok) {
        toast.success("جلسه‌ی تمرین ثبت شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const program = data.activeProgram;
  const weekNo = program ? Math.floor(daysBetween(program.started_on, data.today) / 7) + 1 : 0;
  const totalWeeks = program?.ends_on
    ? Math.max(1, Math.ceil(daysBetween(program.started_on, program.ends_on) / 7))
    : null;
  const daysLeft = program?.ends_on ? daysBetween(data.today, program.ends_on) : null;

  const programProgress =
    program?.adherence_pct ??
    (data.weekStats.total > 0
      ? Math.round((data.weekStats.done / data.weekStats.total) * 100)
      : 0);

  function savePlan(plan: BriefPlan) {
    startTransition(async () => {
      const result = await saveBriefPlan({
        title: plan.title,
        focus: plan.focus,
        items: plan.exercises,
      });
      if (result.ok) {
        setSavedTitles((prev) => new Set(prev).add(plan.title));
        toast.success("برنامه در «برنامه‌های من» ذخیره شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <>
      {/* عنوان صفحه */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl md:text-2xl font-extrabold">
            برنامه‌های من
          </h2>
          <p className="dash-muted text-xs md:text-sm mt-1.5">
            برنامه تمرینی فعلی، جلسات هفته و سابقه دوره‌های قبلی
          </p>
        </div>
        <div className="dash-chip flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
          <IconCalendarEvent size={18} stroke={1.8} />
          <span>
            {program
              ? `هفته ${faNum(weekNo)}${totalWeeks ? ` از ${faNum(totalWeeks)} برنامه` : ""}`
              : "بدون برنامه‌ی فعال"}
          </span>
        </div>
      </section>

      {/* دوره‌های خریداری‌شده */}
      {data.purchased.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="dash-heading text-base font-bold">
              دوره‌های خریداری‌شده
            </h3>
            <span className="dash-muted text-xs">
              {faNum(data.purchased.length)} دوره
            </span>
          </div>
          <div className="space-y-3">
            {data.purchased.map((course) => {
              const isOpen = startedKey === course.key;
              const plan = isOpen ? buildBriefPlan(course.title) : null;
              return (
                <div
                  key={course.key}
                  className={`dash-card overflow-hidden rounded-2xl ${isOpen
                    ? "border-[var(--hero-accent)] ring-2 ring-[var(--hero-accent)]"
                    : ""
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => setStartedKey(isOpen ? null : course.key)}
                    aria-expanded={isOpen}
                    className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-right"
                  >
                    <span className="flex items-center gap-3">
                      <span className="dash-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                        <IconBarbell size={20} stroke={1.8} />
                      </span>
                      <span className="block">
                        <span className="dash-heading block text-sm font-bold">
                          {course.title}
                        </span>
                        <span className="dash-muted mt-0.5 block text-[11px]">
                          {course.orderCode} · {isoToJalali(course.placedOn)}
                        </span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <IconChevronDown
                        size={18}
                        stroke={2}
                        className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""
                          }`}
                      />
                    </span>
                  </button>

                  {isOpen && plan && (
                    <div className="border-t border-[var(--dash-line)] p-4 md:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
                        <div>
                          <h4 className="dash-heading text-sm font-bold">
                            برنامه‌ی مختصر — {plan.title}
                          </h4>
                          <p className="dash-muted mt-1.5 text-[11px] leading-relaxed">
                            {plan.focus} · {plan.summary}
                          </p>
                        </div>
                        <div className="dash-chip rounded-xl px-3 py-2 text-center">
                          <p className="text-sm font-extrabold leading-none">
                            {faNum(plan.exercises.length)}
                          </p>
                          <p className="mt-1 text-[10px] opacity-70">حرکت</p>
                        </div>
                      </div>

                      <ul className="divide-y divide-[var(--dash-line)]">
                        {plan.exercises.map((exercise, index) => (
                          <li
                            key={`${exercise.name}-${index}`}
                            className="flex items-center gap-3 py-3"
                          >
                            <span className="dash-chip flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold">
                              {faNum(index + 1)}
                            </span>
                            <span className="flex-1">
                              <span className="dash-heading block text-sm font-bold">
                                {exercise.name}
                              </span>
                              <span className="dash-muted mt-0.5 block text-[11px]">
                                {faNum(exercise.sets)} × {exercise.reps} · استراحت{" "}
                                {exercise.restSeconds
                                  ? `${faNum(exercise.restSeconds)} ثانیه`
                                  : "ندارد"}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-4">
                        <span className="dash-muted text-[11px]">
                          بر اساس حرکات دوره‌ی «{course.title}» ساخته شد.
                        </span>
                        <button
                          type="button"
                          onClick={() => savePlan(plan)}
                          disabled={pending || savedTitles.has(plan.title)}
                          className="btn-primary rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                        >
                          {savedTitles.has(plan.title)
                            ? "در برنامه‌های من ذخیره شد"
                            : "ذخیره در برنامه‌های من"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* برنامه‌های ذخیره‌شده */}
      {data.savedPlans.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="dash-heading text-base font-bold">
              برنامه‌های ذخیره‌شده
            </h3>
            <span className="dash-muted text-xs">
              {faNum(data.savedPlans.length)} برنامه
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.savedPlans.map((plan) => (
              <div key={plan.id} className="dash-card rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="dash-heading text-sm font-bold">{plan.title}</p>
                    <p className="dash-muted mt-0.5 text-[11px]">
                      {plan.focus ?? "برنامه‌ی ذخیره‌شده"} ·{" "}
                      {isoToJalali(plan.created_at.slice(0, 10))}
                    </p>
                  </div>
                  <IconCheck
                    size={18}
                    stroke={2.4}
                    className="shrink-0 text-[var(--hero-accent)]"
                  />
                </div>
                <ul className="mt-3 space-y-1.5">
                  {plan.items.map((item, index) => (
                    <li
                      key={`${plan.id}-${item.name}-${index}`}
                      className="dash-muted flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="dash-heading font-bold">{item.name}</span>
                      <span>
                        {faNum(item.sets)} × {item.reps}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.days.length > 0 ? (
        <>
          {/* برنامه فعال */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="hero-panel fp-glow rounded-2xl p-5 md:p-6 lg:col-span-2 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold">
                    <IconTrophy size={14} stroke={1.8} />
                    {program ? "برنامه فعال" : "برنامه‌ی امروز"}
                  </span>
                  <h3 className="mt-3 text-lg md:text-xl font-extrabold">
                    {program?.title ?? `${todayDay?.day.label ?? "امروز"} — ${todayDay?.day.focus ?? ""}`}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                    {program
                      ? `${program.coach_name ? `مربی: ${program.coach_name}` : "برنامه اختصاصی"}${program.goal ? ` — هدف: ${goalLabels[program.goal] ?? program.goal}` : ""
                      }`
                      : "جلسات این هفته بر اساس برنامه‌ی روزهای تمرین"}
                  </p>
                </div>
                <div className="dash-chip rounded-xl px-3 py-2 text-center shrink-0">
                  <p className="text-lg font-extrabold leading-none">
                    {faNum(programProgress)}٪
                  </p>
                  <p className="mt-1 text-[10px] opacity-70">پیشرفت کل</p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] opacity-75 mb-2">
                  <span>
                    {faNum(data.weekStats.done)} جلسه انجام‌شده از{" "}
                    {faNum(data.weekStats.total)} جلسه
                  </span>
                  <span>
                    {daysLeft !== null
                      ? `${faNum(daysLeft)} روز تا پایان دوره`
                      : "هفته جاری"}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[var(--hero-accent)] transition-all duration-300"
                    style={{ width: `${Math.min(100, programProgress)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const target = todayDay ?? active;
                    if (target) setActiveId(target.day.id);
                  }}
                  className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  <IconPlayerPlay size={16} stroke={2} />
                  شروع تمرین امروز
                </button>
                <Link
                  href="/dashboard/workouts/print"
                  className="rounded-xl border border-white/25 px-4 py-2.5 text-xs font-bold transition-colors hover:bg-white/10"
                >
                  دریافت برنامه PDF
                </Link>
              </div>
            </div>

            {/* آمار هفته */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
              <div className="dash-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="dash-muted text-[11px]">جلسات این هفته</p>
                  <p className="dash-heading mt-1 text-lg font-extrabold">
                    {faNum(data.weekStats.done)} از {faNum(data.weekStats.total)}
                  </p>
                </div>
                <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
                  <IconRun size={22} stroke={1.8} />
                </div>
              </div>
              <div className="dash-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="dash-muted text-[11px]">کالری سوزانده‌شده</p>
                  <p className="dash-heading mt-1 text-lg font-extrabold">
                    {faNum(data.weekStats.calories)}
                  </p>
                </div>
                <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
                  <IconFlame size={22} stroke={1.8} />
                </div>
              </div>
            </div>
          </section>

          {/* تایم‌لاین هفته */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="dash-heading text-base font-bold">هفته جاری</h3>
              <span className="dash-muted text-xs">روی هر روز بزن</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 md:gap-3">
              {views.map((day) => {
                const isActive = day.id === activeId;
                return (
                  <button
                    key={day.id}
                    onClick={() => setActiveId(day.id)}
                    className={`dash-card rounded-xl p-2.5 md:p-3 text-center transition-transform duration-200 ${stateStyles[day.state]} ${isActive ? "-translate-y-1" : "hover:-translate-y-0.5"
                      }`}
                  >
                    <p className="dash-muted text-[11px]">{day.label}</p>
                    <div className="my-2 flex justify-center">
                      {day.state === "done" ? (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]">
                          <IconCheck size={15} stroke={2.6} />
                        </span>
                      ) : day.state === "today" ? (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full dash-chip">
                          <IconBarbell size={15} stroke={2} />
                        </span>
                      ) : (
                        <span className="h-7 w-7 rounded-full border border-dashed border-[var(--dash-line)]" />
                      )}
                    </div>
                    <p className="dash-heading text-[10px] md:text-[11px] font-bold leading-tight">
                      {day.focus}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* جزئیات روز انتخاب‌شده */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="dash-card rounded-2xl p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dash-line)] pb-4">
                <div>
                  <h3 className="dash-heading text-base font-bold">
                    {active?.day.label} — {active?.day.focus}
                  </h3>
                  <div className="dash-muted mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="flex items-center gap-1">
                      <IconClock size={14} stroke={1.8} />
                      {active?.day.duration_min ? `${faNum(active.day.duration_min)} دقیقه` : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconFlame size={14} stroke={1.8} />
                      {active?.day.est_calories ? `${faNum(active.day.est_calories)} کالری` : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconRepeat size={14} stroke={1.8} />
                      {faNum(active?.exercises.length ?? 0)} حرکت
                    </span>
                  </div>
                </div>
                <div className="dash-chip rounded-xl px-3 py-2 text-center">
                  <p className="text-sm font-extrabold leading-none">{faNum(progress)}٪</p>
                  <p className="mt-1 text-[10px] opacity-70">تکمیل</p>
                </div>
              </div>

              {active && active.exercises.length ? (
                <ul className="mt-2 divide-y divide-[var(--dash-line)]">
                  {active.exercises.map((exercise, index) => {
                    const isDone = !!done[`${active.day.id}:${exercise.name}`];
                    const sets =
                      exercise.sets && exercise.reps
                        ? `${faNum(exercise.sets)} × ${exercise.reps}`
                        : exercise.reps ?? (exercise.sets ? `${faNum(exercise.sets)} ست` : "—");
                    const rest = exercise.rest_seconds
                      ? `استراحت ${faNum(exercise.rest_seconds)} ثانیه`
                      : "بدون استراحت";

                    return (
                      <li key={exercise.id}>
                        <button
                          onClick={() => toggle(exercise.name, !isDone)}
                          className="flex w-full items-center gap-3 py-3 text-right"
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${isDone
                              ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                              : "border-[var(--dash-line)] dash-chip"
                              }`}
                          >
                            {isDone ? <IconCheck size={15} stroke={2.6} /> : index + 1}
                          </span>
                          <span className="flex-1">
                            <span
                              className={`dash-heading block text-sm font-bold ${isDone ? "line-through opacity-60" : ""
                                }`}
                            >
                              {exercise.name}
                            </span>
                            <span className="dash-muted mt-0.5 block text-[11px]">
                              {sets} · {rest}
                            </span>
                          </span>
                          <IconChevronLeft
                            size={18}
                            stroke={1.6}
                            className="dash-muted shrink-0"
                          />
                        </button>
                        <SetForm
                          exerciseName={exercise.name}
                          onSubmit={(set) => submitSet(exercise.name, set)}
                        />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                  <IconTrophy size={28} stroke={1.5} className="dash-muted" />
                  <p className="dash-heading text-sm font-bold">روز استراحت</p>
                  <p className="dash-muted text-xs">
                    ریکاوری بخشی از برنامه است؛ امروز تمرین سنگین نداری.
                  </p>
                </div>
              )}

              {active && active.exercises.length > 0 && (
                <div className="mt-4 flex items-center justify-between border-t border-[var(--dash-line)] pt-4">
                  <span className="dash-muted text-[11px]">
                    {faNum(doneCount)} از {faNum(active.exercises.length)} حرکت انجام شد
                  </span>
                  <button
                    onClick={finishSession}
                    disabled={activeSessionDone}
                    className="btn-primary rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                  >
                    {activeSessionDone ? "جلسه ثبت شده" : "پایان جلسه"}
                  </button>
                </div>
              )}
            </div>

            {/* یادداشت مربی و یادآور */}
            <div className="space-y-4">
              <div className="dash-card rounded-2xl p-5">
                <h4 className="dash-heading text-sm font-bold">یادداشت مربی</h4>
                <p className="dash-muted mt-2 text-xs leading-relaxed">
                  {program?.coach_note ??
                    "یادداشت اختصاصی مربی هنوز ثبت نشده است. اگر نکته‌ای درباره فرم حرکات داری، از پشتیبانی بپرس."}
                </p>
                {program?.coach_note_at && (
                  <p className="dash-muted mt-3 text-[11px] opacity-70">
                    آخرین به‌روزرسانی: {isoToJalali(program.coach_note_at.slice(0, 10))}
                  </p>
                )}
              </div>

              <div className="dash-card rounded-2xl p-5">
                <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
                  <IconDroplet size={18} stroke={1.8} />
                  یادآور امروز
                </h4>
                <ul className="dash-muted mt-3 space-y-2 text-xs">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--hero-accent)]" />
                    ۲ لیتر آب تا پایان روز
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--hero-accent)]" />
                    ۱۰ دقیقه کشش پس از تمرین
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--hero-accent)]" />
                    ثبت وزن هفتگی تا جمعه
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* آرشیو برنامه‌ها */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="dash-heading text-base font-bold">برنامه‌های قبلی</h3>
              <span className="dash-muted text-xs">
                {faNum(data.archive.length)} دوره
              </span>
            </div>
            <div className="dash-card overflow-hidden rounded-2xl">
              {data.archive.length === 0 ? (
                <p className="dash-muted p-5 text-xs">
                  هنوز دوره‌ی تمام‌شده‌ای ثبت نشده است.
                </p>
              ) : (
                data.archive.map((item, index) => (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-3 p-4 md:p-5 ${index !== data.archive.length - 1
                      ? "border-b border-[var(--dash-line)]"
                      : ""
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="dash-chip flex h-10 w-10 items-center justify-center rounded-xl shrink-0">
                        <IconBarbell size={20} stroke={1.8} />
                      </span>
                      <div>
                        <p className="dash-heading text-sm font-bold">{item.title}</p>
                        <p className="dash-muted mt-0.5 text-[11px]">
                          {item.coach_name ? `مربی: ${item.coach_name}` : "بدون مربی"} ·{" "}
                          {isoToJalali(item.started_on)}
                          {item.ends_on ? ` تا ${isoToJalali(item.ends_on)}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {item.adherence_pct !== null && (
                        <span className="dash-chip rounded-lg px-2.5 py-1 font-bold">
                          {faNum(item.adherence_pct)}٪ پایبندی
                        </span>
                      )}
                      {item.result_note && (
                        <span className="rounded-lg border border-[var(--dash-line)] px-2.5 py-1">
                          {item.result_note}
                        </span>
                      )}
                      <Link
                        href="/dashboard/progress"
                        className="dash-control rounded-lg px-3 py-1.5 font-bold"
                      >
                        جزئیات
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      ) : data.purchased.length === 0 ? (
        <section className="dash-card rounded-2xl p-8 text-center space-y-3">
          <IconTrophy size={32} stroke={1.5} className="dash-muted mx-auto" />
          <h3 className="dash-heading text-base font-bold">
            هنوز برنامه‌ی تمرینی فعالی نداری
          </h3>
          <p className="dash-muted text-xs leading-relaxed">
            با خرید یک دوره، همین‌جا دکمه‌ی «شروع» را می‌بینی و برنامه‌ی مختصر
            حرکاتش ساخته می‌شود.
          </p>
          <Link
            href="/shop"
            className="btn-primary inline-block rounded-xl px-4 py-2 text-xs font-bold"
          >
            انتخاب برنامه
          </Link>
        </section>
      ) : null}
    </>
  );
}

function SetForm({
  exerciseName,
  onSubmit,
}: {
  exerciseName: string;
  onSubmit: (set: { setNo: number; weightKg?: number; reps?: number }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [setNo, setSetNo] = useState("1");
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");

  if (!open) {
    return (
      <div className="mr-1 shrink-0 self-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="dash-control rounded-lg px-2.5 py-1.5 text-[10px] font-bold"
          aria-label={`ثبت ست برای ${exerciseName}`}
        >
          + ست
        </button>
      </div>
    );
  }

  return (
    <div className="mb-3 mr-1 mt-1 flex flex-wrap items-end gap-1.5 rounded-lg border border-[var(--dash-line)] bg-[var(--dash-chip-bg)] p-2">
      <label className="block">
        <span className="dash-muted mb-0.5 block text-[9px]">ست</span>
        <input
          value={setNo}
          onChange={(e) => setSetNo(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          dir="ltr"
          className="dash-control w-12 rounded-md px-1.5 py-1 text-[10px]"
        />
      </label>
      <label className="block">
        <span className="dash-muted mb-0.5 block text-[9px]">وزن kg</span>
        <input
          value={weight}
          onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ""))}
          inputMode="decimal"
          dir="ltr"
          className="dash-control w-16 rounded-md px-1.5 py-1 text-[10px]"
        />
      </label>
      <label className="block">
        <span className="dash-muted mb-0.5 block text-[9px]">تکرار</span>
        <input
          value={reps}
          onChange={(e) => setReps(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          dir="ltr"
          className="dash-control w-14 rounded-md px-1.5 py-1 text-[10px]"
        />
      </label>
      <button
        type="button"
        className="btn-primary rounded-md px-2.5 py-1 text-[10px] font-bold"
        onClick={() => {
          onSubmit({
            setNo: Number(setNo) || 1,
            weightKg: weight ? Number(weight) : undefined,
            reps: reps ? Number(reps) : undefined,
          });
          setOpen(false);
          setWeight("");
          setReps("");
        }}
      >
        ثبت ست
      </button>
      <button
        type="button"
        className="dash-control rounded-md px-2 py-1 text-[10px]"
        onClick={() => setOpen(false)}
      >
        انصراف
      </button>
    </div>
  );
}
