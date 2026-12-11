"use client";

/** کلاینت صفحه‌ی تمرین: دوره‌های خریداری‌شده، حرکات روز و هفته‌ی جاری. */
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  IconBarbell,
  IconBookmark,
  IconBookmarkFilled,
  IconCalendarEvent,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconDroplet,
  IconFlame,
  IconHeart,
  IconHeartFilled,
  IconPlayerPlay,
  IconRepeat,
  IconRun,
  IconTrophy,
} from "@tabler/icons-react";
import {
  deleteSavedPlan,
  finishWorkoutSession,
  logSet,
  logWorkoutSession,
  setExerciseDone,
  startWorkoutSession,
  toggleCourseReaction,
} from "@/src/lib/dashboard/actions";
import { buildBriefPlan } from "@/src/lib/dashboard/brief-plans";
import { exerciseImage } from "@/src/lib/dashboard/exercise-images";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
const stateStyles = {
  done: "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)]",
  today: "border-[var(--hero-accent)] ring-2 ring-[var(--hero-accent)]",
  rest: "border-[var(--dash-line)] bg-transparent",
  upcoming: "border-[var(--dash-line)]",
};
const goalLabels = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};
function daysBetween(startISO, endISO) {
  const start = new Date(`${startISO}T00:00:00Z`).getTime();
  const end = new Date(`${endISO}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - start) / 86_400_000));
}
export function WorkoutsClient({ data }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [startedKey, setStartedKey] = useState(null);
  // پنل دوره‌های خریداری‌شده فقط با دکمه‌های پسندیدن/ذخیره باز می‌شود.
  const [coursePanel, setCoursePanel] = useState(null);
  const panelRef = useRef(null);
  // carousel حرکات روز انتخاب‌شده؛ هر بار یک حرکت.
  const dayCarouselRef = useRef(null);
  const [dayIndex, setDayIndex] = useState(0);
  // برنامه‌هایی که کاربر همان لحظه حذف کرده تا بعد از پاسخ سرور هم مخفی بمانند
  const [removedPlans, setRemovedPlans] = useState(() => new Set());
  const carouselRef = useRef(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0 });
  // قلب و ذخیره‌ی هر دوره؛ از داده‌ی سرور مقدار می‌گیرد و سپس محلی به‌روز می‌شود.
  const [reactions, setReactions] = useState(() => {
    const map = {};
    for (const course of data.purchased) {
      map[course.key] = { liked: course.liked, saved: course.saved };
    }
    return map;
  });
  const todayDay = data.days.find(
    (item) => item.day.day_of_week === data.weekday,
  );
  const [activeId, setActiveId] = useState(
    todayDay?.day.id ?? data.days[0]?.day.id ?? "",
  );
  const manualSession = data.manualSession;
  const manualLogged = manualSession?.status === "done";
  const loggedMinutes = manualSession?.duration_min ?? 0;
  const loggedCalories =
    (manualSession?.calories_burned ?? 0) > 0
      ? (manualSession?.calories_burned ?? 0)
      : Math.round(loggedMinutes * 7);
  const [manualMinutes, setManualMinutes] = useState(
    String(manualSession?.duration_min ?? todayDay?.day.duration_min ?? 45),
  );
  const [manualCalories, setManualCalories] = useState(
    String(manualSession?.calories_burned ?? todayDay?.day.est_calories ?? 0),
  );
  const [done, setDone] = useState(() => {
    const map = {};
    for (const item of data.days) {
      for (const log of item.logs) {
        if (log.is_done) map[`${item.day.id}:${log.exercise_name}`] = true;
      }
    }
    return map;
  });
  const active =
    data.days.find((item) => item.day.id === activeId) ?? data.days[0];
  // با عوض شدن روز، carousel حرکات به حرکت اول برمی‌گردد.
  function selectDay(dayId) {
    setActiveId(dayId);
    setDayIndex(0);
    dayCarouselRef.current?.scrollTo({ left: 0 });
  }
  const views = useMemo(
    () =>
      data.days.map((item) => {
        const sessionDone = item.session?.status === "done";
        const state = item.day.is_rest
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
          duration: item.day.duration_min
            ? `${faNum(item.day.duration_min)} دقیقه`
            : "—",
          calories: item.day.est_calories
            ? `${faNum(item.day.est_calories)} کالری`
            : "—",
          state,
        };
      }),
    [data.days, data.weekday],
  );
  // فهرست پنل: پسندیدن فقط دوره‌های پسندیده، ذخیره فقط دوره‌های ذخیره‌شده.
  const panelCourses = useMemo(() => {
    if (!coursePanel) return [];
    if (coursePanel === "all") return data.purchased;
    return data.purchased.filter((course) =>
      coursePanel === "liked"
        ? Boolean(reactions[course.key]?.liked)
        : Boolean(reactions[course.key]?.saved),
    );
  }, [coursePanel, data.purchased, reactions]);
  const panelTitle =
    coursePanel === "liked"
      ? "دوره‌های پسندیده"
      : coursePanel === "saved"
        ? "دوره‌های ذخیره‌شده"
        : "دوره‌های خریداری‌شده";
  const doneCount = active
    ? active.exercises.filter(
      (exercise) => done[`${active.day.id}:${exercise.name}`],
    ).length
    : 0;
  const progress = active?.exercises.length
    ? Math.round((doneCount / active.exercises.length) * 100)
    : 0;
  const activeSessionDone = active?.session?.status === "done";
  const activeStartedAt = active?.session?.started_at ?? null;
  // برای روز بدون حرکت (استراحت یا برنامه‌ی بدون روزبندی) دکمه‌ی «پایان جلسه»
  // وجود ندارد؛ در این حالت فرم ثبت دستی جلسه نمایش داده می‌شود. ملاک، روز
  // «امروز» است نه روز انتخاب‌شده تا با جابه‌جایی بین روزها پنهان نشود.
  const todayHasExercises = Boolean(todayDay && todayDay.exercises.length > 0);
  function toggle(exerciseName, nextDone) {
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
  function submitSet(exerciseName, set) {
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
  /** ثبت دستی جلسه‌ی امروز، بدون نیاز به روز برنامه‌ی مربی. */
  function logManualSession() {
    const minutes = Number(manualMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      toast.error("مدت جلسه را به دقیقه وارد کن.");
      return;
    }
    startTransition(async () => {
      const result = await logWorkoutSession({
        scheduledOn: data.today,
        durationMin: minutes,
        caloriesBurned: Number(manualCalories) || 0,
      });
      if (result.ok) {
        toast.success("جلسه‌ی تمرین ثبت شد.");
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
  const weekNo = program
    ? Math.floor(daysBetween(program.started_on, data.today) / 7) + 1
    : 0;
  const totalWeeks = program?.ends_on
    ? Math.max(
      1,
      Math.ceil(daysBetween(program.started_on, program.ends_on) / 7),
    )
    : null;
  const daysLeft = program?.ends_on
    ? daysBetween(data.today, program.ends_on)
    : null;
  const programProgress =
    program?.adherence_pct ??
    (data.weekStats.total > 0
      ? Math.round((data.weekStats.done / data.weekStats.total) * 100)
      : 0);
  /** قلب/ذخیره‌ی دوره؛ اول حالت صفحه عوض می‌شود و در صورت خطا برمی‌گردد. */
  function toggleReaction(course, field) {
    const current = reactions[course.key] ?? { liked: false, saved: false };
    const next = !current[field];

    setReactions((prev) => ({
      ...prev,
      [course.key]: { ...current, [field]: next },
    }));

    startTransition(async () => {
      const result = await toggleCourseReaction({
        courseKey: course.key,
        courseTitle: course.title,
        orderId: course.orderId,
        field,
        value: next,
      });

      if (result.ok) {
        toast.success(
          field === "liked"
            ? next
              ? "دوره پسندیده شد."
              : "پسندیدن دوره برداشته شد."
            : next
              ? "دوره در برنامه‌های ذخیره‌شده اضافه شد."
              : "دوره از برنامه‌های ذخیره‌شده حذف شد.",
        );
        // داده‌ی برنامه‌های ذخیره‌شده از سرور می‌آید؛ بعد از تغییر دوباره بخوان.
        router.refresh();
      } else {
        setReactions((prev) => ({ ...prev, [course.key]: current }));
        toast.error(result.error);
      }
    });
  }

  /** باز/بسته کردن پنل دوره‌های خریداری‌شده از دکمه‌های پسندیدن و ذخیره. */
  function toggleCoursePanel(panel) {
    setCoursePanel((prev) => (prev === panel ? null : panel));
    setStartedKey(null);
    setCarouselIndex(0);
  }

  // پنل پایین صفحه است؛ با باز شدنش صفحه به بالای پنل می‌رود تا دیده شود.
  useEffect(() => {
    if (!coursePanel) return;
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [coursePanel]);

  /** حذف برنامه‌ی ذخیره‌شده با همان آیکون ذخیره (بوکمارک) */
  function removeSavedPlan(plan) {
    setRemovedPlans((prev) => new Set(prev).add(plan.id));
    startTransition(async () => {
      const result = await deleteSavedPlan(plan.id);
      if (result.ok) {
        toast.success("برنامه از ذخیره‌ها حذف شد.");
        router.refresh();
      } else {
        setRemovedPlans((prev) => {
          const next = new Set(prev);
          next.delete(plan.id);
          return next;
        });
        toast.error(result.error);
      }
    });
  }

  /** عرض یک کارت + فاصله‌ی بین کارت‌ها */
  function carouselStep(track) {
    const card = track.firstElementChild;
    return card ? card.getBoundingClientRect().width + 12 : track.clientWidth * 0.8;
  }

  /** جابه‌جایی carousel حرکات؛ در RTL جهت اسکرول برعکس است. */
  function scrollCarousel(direction) {
    const track = carouselRef.current;
    if (!track) return;

    const rtl = getComputedStyle(track).direction === "rtl";
    const sign = direction === "next" ? (rtl ? -1 : 1) : rtl ? 1 : -1;

    track.scrollBy({ left: sign * carouselStep(track), behavior: "smooth" });
  }

  /** هم‌زمان‌سازی نقطه‌های پایین با اسکرول */
  function handleCarouselScroll() {
    const track = carouselRef.current;
    if (!track) return;
    const max = Math.max(0, track.children.length - 1);
    const index = Math.round(Math.abs(track.scrollLeft) / carouselStep(track));
    setCarouselIndex(Math.max(0, Math.min(index, max)));
  }

  /** پرش به یک اسلاید با کلیک روی نقطه */
  function goToSlide(index) {
    const track = carouselRef.current;
    if (!track) return;
    const rtl = getComputedStyle(track).direction === "rtl";
    track.scrollTo({
      left: (rtl ? -1 : 1) * index * carouselStep(track),
      behavior: "smooth",
    });
    setCarouselIndex(index);
  }

  /** عرض یک کارت حرکات روز + فاصله */
  function dayStep(track) {
    const card = track.firstElementChild;
    return card ? card.getBoundingClientRect().width + 12 : track.clientWidth;
  }

  /** هم‌زمان‌سازی شماره‌ی حرکت با اسکرول */
  function handleDayScroll() {
    const track = dayCarouselRef.current;
    if (!track) return;
    const max = Math.max(0, track.children.length - 1);
    const index = Math.round(Math.abs(track.scrollLeft) / dayStep(track));
    setDayIndex(Math.max(0, Math.min(index, max)));
  }

  /** رفتن به حرکت شماره‌ی index (در RTL جهت اسکرول برعکس است) */
  function goToDay(index) {
    const track = dayCarouselRef.current;
    if (!track) return;
    const target = Math.max(0, Math.min(index, track.children.length - 1));
    const rtl = getComputedStyle(track).direction === "rtl";
    track.scrollTo({
      left: (rtl ? -1 : 1) * target * dayStep(track),
      behavior: "smooth",
    });
    setDayIndex(target);
  }

  /* کشیدن با موس (مثل اسکرول لمسی) */  function onDragStart(event) {
    if (event.pointerType !== "mouse") return;
    const track = carouselRef.current;
    if (!track) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startScroll: track.scrollLeft,
    };
    track.setPointerCapture(event.pointerId);
  }

  function onDragMove(event) {
    const track = carouselRef.current;
    if (!track || !dragRef.current.active) return;
    event.preventDefault();
    const dx = event.clientX - dragRef.current.startX;
    track.scrollLeft = dragRef.current.startScroll - dx;
  }

  function onDragEnd(event) {
    const track = carouselRef.current;
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (track?.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId);
    }
  }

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
            <IconBarbell size={14} stroke={2} className="text-[var(--hero-accent)]" />
            باشگاه شخصی من
          </span>
          <h2 className="dash-heading mt-3 text-2xl md:text-3xl font-extrabold">
            برنامه‌های من
          </h2>
          <p className="dash-muted mt-2 max-w-xl text-xs md:text-sm leading-relaxed">
            برنامه تمرینی فعلی، جلسات هفته و سابقه دوره‌های قبلی
          </p>
        </div>
        <div className="flex max-sm:justify-between max-sm:w-full flex-wrap items-center gap-2 ">

          <div className="glass-chip flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold">
            <IconCalendarEvent
              size={18}
              stroke={1.8}
              className="text-[var(--hero-accent)]"
            />
            <span>
              {program
                ? `هفته ${faNum(weekNo)}${totalWeeks ? ` از ${faNum(totalWeeks)} برنامه` : ""}`
                : "بدون برنامه‌ی فعال"}
            </span>
          </div>

          <div className="glass-chip flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold">
            <IconTrophy
              size={18}
              stroke={1.8}
              className="text-[var(--hero-accent)]"
            />
            <span>{faNum(programProgress)}٪ پایبندی</span>
          </div>

          {/* ورودی دوره‌های خریداری‌شده: پسندیدن و ذخیره */}
          <button
            type="button"
            onClick={() => toggleCoursePanel("liked")}
            aria-pressed={coursePanel === "liked"}
            aria-controls="purchased-courses"
            className={`glass-chip flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${coursePanel === "liked"
              ? "border-[var(--hero-accent)] text-[var(--hero-accent)]"
              : ""
              }`}
          >
            <IconHeart size={18} stroke={1.8} />
            <span>پسندیدن</span>
          </button>
          <button
            type="button"
            onClick={() => toggleCoursePanel("saved")}
            aria-pressed={coursePanel === "saved"}
            aria-controls="purchased-courses"
            className={`glass-chip flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${coursePanel === "saved"
              ? "border-[var(--hero-accent)] text-[var(--hero-accent)]"
              : ""
              }`}
          >
            <IconBookmark size={18} stroke={1.8} />
            <span>ذخیره</span>
          </button>
        </div>
      </section>

      {/* آمار سریع */}
      <section className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <div className="glass-card glass-lift rounded-3xl p-4 md:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="dash-muted text-[12px] font-bold">جلسات این هفته</p>
            <span className="glass-icon size-9 shrink-0 rounded-xl">
              <IconRun size={18} stroke={1.9} />
            </span>
          </div>
          <p className="dash-heading mt-2.5 text-2xl font-extrabold tabular-nums">
            {faNum(data.weekStats.done)}
            <span className="dash-muted ms-1 text-sm font-bold">
              از {faNum(data.weekStats.total)}
            </span>
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--dash-line)]">
            <div
              className="h-full rounded-full bg-[var(--hero-accent)]"
              style={{
                width: `${data.weekStats.total > 0 ? Math.round((data.weekStats.done / data.weekStats.total) * 100) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="glass-card glass-lift rounded-3xl p-4 md:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="dash-muted text-[12px] font-bold">کالری سوزانده‌شده</p>
            <span className="glass-icon size-9 shrink-0 rounded-xl">
              <IconFlame size={18} stroke={1.9} />
            </span>
          </div>
          <p className="dash-heading mt-2.5 text-2xl font-extrabold tabular-nums">
            {faNum(data.weekStats.calories)}
          </p>
          <p className="dash-muted mt-3 text-[12px]">در جلسات ثبت‌شده‌ی هفته</p>
        </div>

        <div className="glass-card glass-lift rounded-3xl p-4 md:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="dash-muted text-[12px] font-bold">حرکات امروز</p>
            <span className="glass-icon size-9 shrink-0 rounded-xl">
              <IconBarbell size={18} stroke={1.9} />
            </span>
          </div>
          <p className="dash-heading mt-2.5 text-2xl font-extrabold tabular-nums">
            {faNum(todayDay?.exercises.length ?? 0)}
          </p>
          <p className="dash-muted mt-3 truncate text-[12px]">
            {todayDay?.day.focus ?? "روز استراحت"}
          </p>
        </div>

        <div className="glass-card glass-lift rounded-3xl p-4 md:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="dash-muted text-[12px] font-bold">پایبندی برنامه</p>
            <span className="glass-icon size-9 shrink-0 rounded-xl">
              <IconTrophy size={18} stroke={1.9} />
            </span>
          </div>
          <p className="dash-heading mt-2.5 text-2xl font-extrabold tabular-nums">
            {faNum(programProgress)}٪
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--dash-line)]">
            <div
              className="h-full rounded-full bg-[var(--hero-accent)]"
              style={{ width: `${Math.min(100, programProgress)}%` }}
            />
          </div>
        </div>
      </section>

      {/* ثبت دستی جلسه‌ی تمرین — برای روز استراحت یا برنامه‌ی بدون روزبندی */}
      {!todayHasExercises && (
        <section className="glass-card rounded-3xl p-4 md:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="glass-icon size-10 shrink-0 rounded-2xl">
                <IconFlame size={19} stroke={1.9} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="dash-heading text-sm font-bold">
                    ثبت جلسه‌ی تمرین امروز
                  </h3>
                  {manualLogged && (
                    <span className="quick-log-tag">
                      <IconCheck size={12} stroke={3} />
                      ثبت شد
                    </span>
                  )}
                </div>
                <p className="dash-muted mt-1 text-[12px] leading-relaxed">
                  {manualLogged
                    ? `${faNum(loggedMinutes)} دقیقه و ${faNum(loggedCalories)} کالری برای امروز ثبت شده است.`
                    : "تمرین امروز خارج از برنامه بود؟ مدت و کالری را وارد کن؛ کالری را خالی بگذاری از روی مدت تخمین زده می‌شود."}
                </p>
              </div>
            </div>

            <div className="flex max-sm:justify-between flex-wrap items-stretch gap-2.5">
              <QuickStepper
                label="مدت"
                unit="دقیقه"
                value={manualMinutes}
                onChange={setManualMinutes}
                step={5}
                max={600}
                placeholder="45"
              />
              <QuickStepper
                label="کالری"
                unit="کیلوکالری"
                value={manualCalories}
                onChange={setManualCalories}
                step={50}
                max={3000}
                placeholder="خودکار"
              />
              <button
                type="button"
                onClick={logManualSession}
                disabled={pending}
                className="btn-primary quick-log-submit disabled:opacity-60"
              >
                {pending
                  ? "در حال ثبت…"
                  : manualLogged
                    ? "به‌روزرسانی"
                    : "ثبت جلسه"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* دوره‌های خریداری‌شده — فقط با دکمه‌های پسندیدن/ذخیره باز می‌شود */}
      {coursePanel && data.purchased.length > 0 && (
        <section
          id="purchased-courses"
          ref={panelRef}
          className="scroll-mt-28"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="dash-heading text-base font-bold">{panelTitle}</h3>
            <div className="flex items-center gap-2">
              <span className="dash-muted text-xs">
                {faNum(panelCourses.length)} دوره
              </span>
              <button
                type="button"
                onClick={() => setCoursePanel(null)}
                className="dash-control rounded-lg px-2.5 py-1 text-[12px] font-bold"
              >
                بستن
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {panelCourses.map((course) => {
              const isOpen = startedKey === course.key;
              const plan = isOpen ? buildBriefPlan(course.title) : null;
              const reaction = reactions[course.key] ?? {
                liked: false,
                saved: false,
              };
              // اگر program_exercises برای این دوره فراخوانی شد، همان حرکات واقعی
              // به‌صورت مرحله‌به‌مرحله نمایش داده می‌شوند؛ وگرنه برنامه‌ی مختصر.
              const steps =
                isOpen && course.exercises.length > 0
                  ? course.exercises
                  : plan
                    ? plan.exercises.map((exercise) => ({
                      id: `${course.key}-${exercise.name}`,
                      name: exercise.name,
                      sets: exercise.sets,
                      reps: exercise.reps,
                      restSeconds: exercise.restSeconds,
                      imageUrl: null,
                    }))
                    : [];
              return (
                <div
                  key={course.key}
                  className={`glass-card overflow-hidden rounded-3xl ${isOpen
                    ? "border-[var(--hero-accent)] ring-2 ring-[var(--hero-accent)]"
                    : ""
                    }`}
                >
                  <div className="flex items-center gap-1.5 p-3 ps-4">
                    <button
                      type="button"
                      onClick={() => {
                        setStartedKey(isOpen ? null : course.key);
                        setCarouselIndex(0);
                      }}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 items-center gap-3 py-1 text-right"
                    >
                      <span className="dash-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                        <IconBarbell size={20} stroke={1.8} />
                      </span>
                      <span className="block min-w-0 flex-1">
                        <span className="dash-heading block truncate text-sm font-bold">
                          {course.title}
                        </span>
                        <span className="dash-muted mt-0.5 block truncate text-[12px]">
                          {course.orderCode} · {isoToJalali(course.placedOn)}
                        </span>
                      </span>
                      <IconChevronDown
                        size={18}
                        stroke={2}
                        className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {/* قلب و ذخیره — مثل اینستاگرام */}
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleReaction(course, "liked")}
                        aria-pressed={reaction.liked}
                        aria-label={
                          reaction.liked
                            ? "برداشتن پسندیدن دوره"
                            : "پسندیدن دوره"
                        }
                        title={reaction.liked ? "پسندیده شد" : "پسندیدن"}
                        className={`course-action ${reaction.liked ? "is-liked" : ""}`}
                      >
                        {reaction.liked ? (
                          <IconHeartFilled size={18} />
                        ) : (
                          <IconHeart size={18} stroke={1.9} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleReaction(course, "saved")}
                        aria-pressed={reaction.saved}
                        aria-label={
                          reaction.saved
                            ? "برداشتن ذخیره‌ی دوره"
                            : "ذخیره‌ی دوره"
                        }
                        title={reaction.saved ? "ذخیره شد" : "ذخیره"}
                        className={`course-action ${reaction.saved ? "is-saved" : ""}`}
                      >
                        {reaction.saved ? (
                          <IconBookmarkFilled size={18} />
                        ) : (
                          <IconBookmark size={18} stroke={1.9} />
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && plan && (
                    <div className="border-t border-[var(--dash-line)] p-4 md:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
                        <div>
                          <h4 className="dash-heading text-sm font-bold">
                            {course.exercises.length > 0
                              ? `حرکات دوره — ${plan.title}`
                              : `برنامه‌ی مختصر — ${plan.title}`}
                          </h4>
                          <p className="dash-muted mt-1.5 text-[12px] leading-relaxed">
                            {plan.focus} · {plan.summary}
                          </p>
                        </div>
                        <div className="dash-chip rounded-xl px-3 py-2 text-center">
                          <p className="text-sm font-extrabold leading-none">
                            {faNum(steps.length)}
                          </p>
                          <p className="mt-1 text-[12px] opacity-70">حرکت</p>
                        </div>
                      </div>

                      {/* هر مرحله: کارت مجزا با تصویر و شماره — به صورت carousel */}
                      <div className="relative">
                        <div
                          ref={carouselRef}
                          onScroll={handleCarouselScroll}
                          onPointerDown={onDragStart}
                          onPointerMove={onDragMove}
                          onPointerUp={onDragEnd}
                          onPointerCancel={onDragEnd}
                          className="flex cursor-grab snap-x snap-mandatory gap-3 select-none overflow-x-auto pb-2 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                          {steps.map((exercise, index) => {
                            const image = exerciseImage(exercise.name);
                            return (
                              <div
                                key={exercise.id}
                                className="group relative aspect-square w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--dash-line)] sm:w-[46%] md:w-[32%]"
                              >
                                {/* کل لایه‌ی کارت = تصویر */}
                                <div className="absolute inset-0">
                                  {exercise.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={exercise.imageUrl}
                                      alt={exercise.name}
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                  ) : image ? (
                                    <Image
                                      src={image}
                                      alt={exercise.name}
                                      fill
                                      sizes="(max-width: 640px) 100vw, 50vw"
                                      className="object-cover transition duration-500 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-[var(--dash-chip-bg)]">
                                      <IconBarbell
                                        size={48}
                                        stroke={1.4}
                                        className="dash-muted"
                                      />
                                    </div>
                                  )}
                                </div>

                                {/* لایه‌ی تیره برای خوانایی متن */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-black/10" />

                                <span className="absolute end-2 top-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-lg bg-black/55 px-1.5 text-[12px] font-extrabold text-white backdrop-blur-sm">
                                  {faNum(index + 1)}
                                </span>

                                {/* نوشته‌ها: کادر گلس، وسطِ پایین کارت */}
                                <div className="absolute inset-x-3 bottom-3 z-10 rounded-xl bg-white/15 p-2.5 text-center ring-1 ring-white/25 backdrop-blur-md">
                                  <p className="text-sm font-extrabold text-white drop-shadow-md">
                                    {exercise.name}
                                  </p>
                                  <p className="mt-0.5 text-[12px] font-bold text-white/85">
                                    {[
                                      exercise.sets ? `${faNum(exercise.sets)} ست` : null,
                                      exercise.reps ? `× ${exercise.reps}` : null,
                                      exercise.restSeconds
                                        ? `استراحت ${faNum(exercise.restSeconds)} ثانیه`
                                        : null,
                                    ]
                                      .filter(Boolean)
                                      .join(" · ") || "—"}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {steps.length > 1 && (
                          <>
                            <div className="mt-3 flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => scrollCarousel("prev")}
                                aria-label="کارت قبل"
                                className="dash-control inline-flex size-9 items-center justify-center rounded-full transition hover:bg-[var(--dash-chip-bg)]"
                              >
                                <IconChevronRight size={17} stroke={2} />
                              </button>
                              <span className="dash-muted text-[12px] font-bold">
                                {faNum(steps.length)} حرکت
                              </span>
                              <button
                                type="button"
                                onClick={() => scrollCarousel("next")}
                                aria-label="کارت بعد"
                                className="dash-control inline-flex size-9 items-center justify-center rounded-full transition hover:bg-[var(--dash-chip-bg)]"
                              >
                                <IconChevronLeft size={17} stroke={2} />
                              </button>
                            </div>

                            {/* نقطه‌ها مثل اینستاگرام */}
                            <div className="mt-2 flex items-center justify-center gap-1.5">
                              {steps.map((exercise, index) => {
                                const activeDot = index === carouselIndex;
                                return (
                                  <button
                                    key={exercise.id}
                                    type="button"
                                    onClick={() => goToSlide(index)}
                                    aria-label={`رفتن به حرکت ${index + 1}`}
                                    aria-current={activeDot ? "true" : undefined}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${activeDot
                                      ? "w-5 bg-[var(--hero-accent)]"
                                      : "w-1.5 bg-[var(--dash-line)] hover:bg-[var(--dash-muted)]"
                                      }`}
                                  />
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-4">
                        <span className="dash-muted text-[12px]">
                          بر اساس حرکات دوره‌ی «{course.title}» ساخته شد.
                        </span>
                        <span className="dash-muted text-[12px]">
                          برای نگه‌داشتن این دوره، آیکون ذخیره‌ی بالای کارت را
                          بزن.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {panelCourses.length === 0 && (
            <div className="glass-card rounded-3xl p-6 text-center">
              <p className="dash-heading text-sm font-bold">
                {coursePanel === "liked"
                  ? "هنوز دوره‌ای را نپسندیده‌اید."
                  : "هنوز دوره‌ای را ذخیره نکرده‌اید."}
              </p>
              <p className="dash-muted mt-1.5 text-[12px]">
                روی قلب یا نشان ذخیره‌ی هر دوره بزنید تا اینجا بیاید.
              </p>
              <button
                type="button"
                onClick={() => setCoursePanel("all")}
                className="dash-control mt-3 rounded-lg px-3 py-1.5 text-[12px] font-bold"
              >
                نمایش همه دوره‌ها
              </button>
            </div>
          )}
        </section>
      )}

      {/* برنامه‌های ذخیره‌شده */}
      {data.savedPlans.some((plan) => !removedPlans.has(plan.id)) && (
        <section id="saved-plans" className="scroll-mt-28">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="dash-heading text-base font-bold">
              برنامه‌های ذخیره‌شده
            </h3>
            <span className="dash-muted text-xs">
              {faNum(
                data.savedPlans.filter((plan) => !removedPlans.has(plan.id))
                  .length,
              )}{" "}
              برنامه
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.savedPlans
              .filter((plan) => !removedPlans.has(plan.id))
              .map((plan) => (
              <div key={plan.id} className="glass-card rounded-3xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="dash-heading text-sm font-bold">
                      {plan.title}
                    </p>
                    <p className="dash-muted mt-0.5 text-[12px]">
                      {plan.focus ?? "برنامه‌ی ذخیره‌شده"} ·{" "}
                      {isoToJalali(plan.created_at.slice(0, 10))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSavedPlan(plan)}
                    disabled={pending}
                    aria-label="حذف از برنامه‌های ذخیره‌شده"
                    title="حذف از برنامه‌های ذخیره‌شده"
                    className="course-action shrink-0 text-[var(--hero-accent)] transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                  >
                    <IconBookmarkFilled size={18} />
                  </button>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {plan.items.map((item, index) => (
                    <li
                      key={`${plan.id}-${item.name}-${index}`}
                      className="dash-muted flex items-center justify-between gap-2 text-[12px]"
                    >
                      <span className="dash-heading font-bold">
                        {item.name}
                      </span>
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
            <div className="glass-hero rounded-3xl p-6 md:p-7 lg:col-span-2 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[12px] font-bold">
                    <IconTrophy size={14} stroke={1.8} />
                    {program ? "برنامه فعال" : "برنامه‌ی امروز"}
                  </span>
                  <h3 className="mt-3 text-lg md:text-xl font-extrabold">
                    {program?.title ??
                      `${todayDay?.day.label ?? "امروز"} — ${todayDay?.day.focus ?? ""}`}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                    {program
                      ? `${program.coach_name ? `مربی: ${program.coach_name}` : "برنامه اختصاصی"}${program.goal ? ` — هدف: ${goalLabels[program.goal] ?? program.goal}` : ""}`
                      : "جلسات این هفته بر اساس برنامه‌ی روزهای تمرین"}
                  </p>
                </div>
                <div className="dash-chip rounded-xl px-3 py-2 text-center shrink-0">
                  <p className="text-lg font-extrabold leading-none">
                    {faNum(programProgress)}٪
                  </p>
                  <p className="mt-1 text-[12px] opacity-70">پیشرفت کل</p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[12px] opacity-75 mb-2">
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
                    if (!target) return;
                    selectDay(target.day.id);
                    if (target.session?.status === "done") return;
                    startTransition(async () => {
                      const result = await startWorkoutSession({
                        programDayId: target.day.id,
                        scheduledOn: data.today,
                      });
                      if (result.ok) {
                        toast.success(
                          "جلسه شروع شد؛ زمان تمرین از همین لحظه ثبت می‌شود.",
                        );
                        router.refresh();
                      } else {
                        toast.error(result.error);
                      }
                    });
                  }}
                  disabled={pending}
                  className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60"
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

            {/* وضعیت امروز */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
              <div className="glass-card rounded-3xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="dash-muted text-[12px] font-bold">تمرین امروز</p>
                  <span className="glass-icon size-9 shrink-0 rounded-xl">
                    <IconClock size={18} stroke={1.9} />
                  </span>
                </div>
                <p className="dash-heading mt-2.5 text-lg font-extrabold">
                  {active?.day.duration_min
                    ? `${faNum(active.day.duration_min)} دقیقه`
                    : "روز استراحت"}
                </p>
                <p className="dash-muted mt-1 truncate text-[12px]">
                  {active?.day.focus ?? "ریکاوری"}
                </p>
              </div>
              <div className="glass-card rounded-3xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="dash-muted text-[12px] font-bold">
                    حرکات باقی‌مانده
                  </p>
                  <span className="glass-icon size-9 shrink-0 rounded-xl">
                    <IconRepeat size={18} stroke={1.9} />
                  </span>
                </div>
                <p className="dash-heading mt-2.5 text-lg font-extrabold tabular-nums">
                  {faNum(Math.max(0, (active?.exercises.length ?? 0) - doneCount))}
                  <span className="dash-muted ms-1 text-sm font-bold">
                    از {faNum(active?.exercises.length ?? 0)}
                  </span>
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[var(--hero-accent)]"
                    style={{ width: `${progress}%` }}
                  />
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
            <div className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-7 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
              {views.map((day) => {
                const isActive = day.id === activeId;
                return (
                  <button
                    key={day.id}
                    onClick={() => selectDay(day.id)}
                    className={`glass-card w-[42%] shrink-0 snap-start rounded-2xl p-2.5 text-center transition-transform duration-200 sm:w-auto md:p-3 ${stateStyles[day.state]} ${isActive ? "-translate-y-1" : "hover:-translate-y-0.5"}`}
                  >
                    <p className="dash-muted text-[12px]">{day.label}</p>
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
                    <p className="dash-heading text-[12px] md:text-[12px] font-bold leading-tight">
                      {day.focus}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* جزئیات روز انتخاب‌شده */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="glass-card rounded-3xl p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dash-line)] pb-4">
                <div>
                  <h3 className="dash-heading text-base font-bold">
                    {active?.day.label} — {active?.day.focus}
                  </h3>
                  <div className="dash-muted mt-1.5 flex flex-wrap items-center gap-3 text-[12px]">
                    <span className="flex items-center gap-1">
                      <IconClock size={14} stroke={1.8} />
                      {active?.day.duration_min
                        ? `${faNum(active.day.duration_min)} دقیقه`
                        : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconFlame size={14} stroke={1.8} />
                      {active?.day.est_calories
                        ? `${faNum(active.day.est_calories)} کالری`
                        : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconRepeat size={14} stroke={1.8} />
                      {faNum(active?.exercises.length ?? 0)} حرکت
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activeStartedAt && !activeSessionDone && (
                    <div
                      className="dash-chip flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold"
                      title="زمان شروع جلسه"
                    >
                      <IconClock size={14} stroke={2} />
                      <ElapsedTimer startedAt={activeStartedAt} />
                    </div>
                  )}
                  <div className="dash-chip rounded-xl px-3 py-2 text-center">
                    <p className="text-sm font-extrabold leading-none">
                      {faNum(progress)}٪
                    </p>
                    <p className="mt-1 text-[12px] opacity-70">تکمیل</p>
                  </div>
                </div>
              </div>

              {active && active.exercises.length ? (
                <div className="mt-4">
                  {/* حرکات روز به صورت کارت و کروسل؛ هر بار یک حرکت */}
                  <div
                    ref={dayCarouselRef}
                    onScroll={handleDayScroll}
                    className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {active.exercises.map((exercise, index) => {
                      const isDone = !!done[`${active.day.id}:${exercise.name}`];
                      const image = exerciseImage(exercise.name);
                      const sets =
                        exercise.sets && exercise.reps
                          ? `${faNum(exercise.sets)} × ${exercise.reps}`
                          : (exercise.reps ??
                            (exercise.sets ? `${faNum(exercise.sets)} ست` : "—"));
                      const rest = exercise.rest_seconds
                        ? `استراحت ${faNum(exercise.rest_seconds)} ثانیه`
                        : "بدون استراحت";
                      return (
                        <div
                          key={exercise.id}
                          className="group relative h-[300px] w-full shrink-0 snap-center overflow-hidden rounded-2xl border border-[var(--dash-line)] sm:h-[330px]"
                        >
                          <div className="absolute inset-0">
                            {image ? (
                              <Image
                                src={image}
                                alt={exercise.name}
                                fill
                                sizes="(max-width: 640px) 100vw, 60vw"
                                className="object-cover transition duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[var(--dash-chip-bg)]">
                                <IconBarbell
                                  size={48}
                                  stroke={1.4}
                                  className="dash-muted"
                                />
                              </div>
                            )}
                          </div>

                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/10" />

                          <span className="absolute end-2 top-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-lg bg-black/55 px-1.5 text-[12px] font-extrabold text-white backdrop-blur-sm">
                            {faNum(index + 1)} / {faNum(active.exercises.length)}
                          </span>

                          {isDone && (
                            <span className="absolute start-2 top-2 z-10 flex items-center gap-1 rounded-lg bg-[var(--hero-accent)] px-2 py-1 text-[12px] font-extrabold text-[var(--hero-accent-ink)]">
                              <IconCheck size={13} stroke={3} />
                              انجام شد
                            </span>
                          )}

                          <div className="absolute inset-x-3 bottom-3 z-10 rounded-xl bg-white/15 p-3 text-center ring-1 ring-white/25 backdrop-blur-md">
                            <p className="text-sm font-extrabold text-white drop-shadow-md">
                              {exercise.name}
                            </p>
                            <p className="mt-0.5 text-[12px] font-bold text-white/85">
                              {sets} · {rest}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                if (!isDone) toggle(exercise.name, true);
                                goToDay(index + 1);
                              }}
                              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--hero-accent)] px-3 py-2 text-[12px] font-extrabold text-[var(--hero-accent-ink)]"
                            >
                              <IconCheck size={14} stroke={3} />
                              {isDone ? "حرکت بعدی" : "تیک زدم · حرکت بعدی"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToDay(dayIndex - 1)}
                      aria-label="حرکت قبل"
                      className="dash-control inline-flex size-9 items-center justify-center rounded-full transition hover:bg-[var(--dash-chip-bg)]"
                    >
                      <IconChevronRight size={17} stroke={2} />
                    </button>
                    <span className="dash-muted text-[12px] font-bold">
                      {faNum(dayIndex + 1)} از {faNum(active.exercises.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToDay(dayIndex + 1)}
                      aria-label="حرکت بعد"
                      className="dash-control inline-flex size-9 items-center justify-center rounded-full transition hover:bg-[var(--dash-chip-bg)]"
                    >
                      <IconChevronLeft size={17} stroke={2} />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    {active.exercises.map((exercise, index) => (
                      <button
                        key={exercise.id}
                        type="button"
                        onClick={() => goToDay(index)}
                        aria-label={`رفتن به حرکت ${index + 1}`}
                        aria-current={index === dayIndex ? "true" : undefined}
                        className={`h-1.5 rounded-full transition-all duration-300 ${index === dayIndex
                          ? "w-5 bg-[var(--hero-accent)]"
                          : "w-1.5 bg-[var(--dash-line)] hover:bg-[var(--dash-muted)]"
                          }`}
                      />
                    ))}
                  </div>

                  <div className="mt-3">
                    <SetForm
                      key={
                        active.exercises[
                          Math.min(dayIndex, active.exercises.length - 1)
                        ].id
                      }
                      exerciseName={
                        active.exercises[
                          Math.min(dayIndex, active.exercises.length - 1)
                        ].name
                      }
                      onSubmit={(set) =>
                        submitSet(
                          active.exercises[
                            Math.min(dayIndex, active.exercises.length - 1)
                          ].name,
                          set,
                        )
                      }
                    />
                  </div>
                </div>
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
                  <span className="dash-muted text-[12px]">
                    {faNum(doneCount)} از {faNum(active.exercises.length)} حرکت
                    انجام شد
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
              <div className="glass-card rounded-3xl p-5">
                <h4 className="dash-heading text-sm font-bold">یادداشت مربی</h4>
                <p className="dash-muted mt-2 text-xs leading-relaxed">
                  {program?.coach_note ??
                    "یادداشت اختصاصی مربی هنوز ثبت نشده است. اگر نکته‌ای درباره فرم حرکات داری، از پشتیبانی بپرس."}
                </p>
                {program?.coach_note_at && (
                  <p className="dash-muted mt-3 text-[12px] opacity-70">
                    آخرین به‌روزرسانی:{" "}
                    {isoToJalali(program.coach_note_at.slice(0, 10))}
                  </p>
                )}
              </div>

              <div className="glass-card rounded-3xl p-5">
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
              <h3 className="dash-heading text-base font-bold">
                برنامه‌های قبلی
              </h3>
              <span className="dash-muted text-xs">
                {faNum(data.archive.length)} دوره
              </span>
            </div>
            <div className="glass-card overflow-hidden rounded-3xl">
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
                        <p className="dash-heading text-sm font-bold">
                          {item.title}
                        </p>
                        <p className="dash-muted mt-0.5 text-[12px]">
                          {item.coach_name
                            ? `مربی: ${item.coach_name}`
                            : "بدون مربی"}{" "}
                          · {isoToJalali(item.started_on)}
                          {item.ends_on
                            ? ` تا ${isoToJalali(item.ends_on)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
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
        <section className="glass-card rounded-3xl p-8 text-center space-y-3">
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
    </div>
  );
}
/** زمان گذشته از شروع جلسه؛ ساعت هر ثانیه به‌روز می‌شود. */
function ElapsedTimer({ startedAt }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const tick = () =>
      setElapsed(
        Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 1000)),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const hours = Math.floor(elapsed / 3600);
  const minutes = Math.floor((elapsed % 3600) / 60);
  const seconds = elapsed % 60;
  const pad = (value) => String(value).padStart(2, "0");

  return (
    <span dir="ltr" className="tabular-nums">
      {faNum(pad(hours))}:{faNum(pad(minutes))}:{faNum(pad(seconds))}
    </span>
  );
}

/** ورودی پیل‌شکل با دکمه‌های کم/زیاد برای اعداد کوتاه (مدت، کالری). */
function QuickStepper({ label, unit, value, onChange, step, max, placeholder }) {
  const nudge = (delta) => {
    const next = (Number(value) || 0) + delta;
    onChange(String(Math.min(max, Math.max(0, next))));
  };

  return (
    <div className="log-field">
      <span className="log-field-label">
        {label}
        <em className="log-field-unit">{unit}</em>
      </span>
      <div className="log-stepper">
        <button
          type="button"
          onClick={() => nudge(-step)}
          aria-label={`کاهش ${label}`}
        >
          −
        </button>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          dir="ltr"
          placeholder={placeholder}
          aria-label={`${label} به ${unit}`}
        />
        <button
          type="button"
          onClick={() => nudge(step)}
          aria-label={`افزایش ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

function SetForm({ exerciseName, onSubmit }) {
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
          className="dash-control rounded-lg px-2.5 py-1.5 text-[12px] font-bold"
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
        <span className="dash-muted mb-0.5 block text-[12px]">ست</span>
        <input
          value={setNo}
          onChange={(e) => setSetNo(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          dir="ltr"
          className="dash-control w-12 rounded-md px-1.5 py-1 text-[12px]"
        />
      </label>
      <label className="block">
        <span className="dash-muted mb-0.5 block text-[12px]">وزن kg</span>
        <input
          value={weight}
          onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ""))}
          inputMode="decimal"
          dir="ltr"
          className="dash-control w-16 rounded-md px-1.5 py-1 text-[12px]"
        />
      </label>
      <label className="block">
        <span className="dash-muted mb-0.5 block text-[12px]">تکرار</span>
        <input
          value={reps}
          onChange={(e) => setReps(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          dir="ltr"
          className="dash-control w-14 rounded-md px-1.5 py-1 text-[12px]"
        />
      </label>
      <button
        type="button"
        className="btn-primary rounded-md px-2.5 py-1 text-[12px] font-bold"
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
        className="dash-control rounded-md px-2 py-1 text-[12px]"
        onClick={() => setOpen(false)}
      >
        انصراف
      </button>
    </div>
  );
}
