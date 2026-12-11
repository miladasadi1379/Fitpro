"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  IconArrowLeft,
  IconBarbell,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { buildBriefPlan } from "@/src/lib/dashboard/brief-plans";
import { exerciseImage } from "@/src/lib/dashboard/exercise-images";
import { faNum } from "@/src/lib/dashboard/date";

/**
 * گروه‌های حرکات یک دوره: هر روز برنامه با تیتر همان روز.
 * اگر دوره در پایگاه‌داده روز/حرکت نداشته باشد، همان برنامه‌ی مختصری که در
 * «برنامه‌های من» از تیتر دوره ساخته می‌شود نمایش داده می‌شود تا کارت خالی نماند.
 */
function programGroups(program) {
  const days = (program.days ?? [])
    .filter((day) => !day.isRest && day.exercises.length > 0)
    .map((day) => ({
      key: day.id,
      title: day.label,
      subtitle: day.focus,
      exercises: day.exercises,
    }));

  if (days.length > 0) return days;

  const plan = buildBriefPlan(program.title);
  return [
    {
      key: `${program.key}-brief`,
      title: plan.focus,
      subtitle: plan.summary,
      exercises: plan.exercises.map((exercise, index) => ({
        id: `${program.key}-${index}`,
        ...exercise,
        imageUrl: null,
      })),
    },
  ];
}

/**
 * کارت «برنامه‌ی ورزشی من» در داشبورد.
 * هر دوره‌ی خریداری‌شده یک ردیف است؛ با کلیک روی آن، حرکات برنامه روز‌به‌روز
 * (با تیتر همان روز) و به شکل گالری تصویری زیر همان ردیف باز می‌شود.
 */
export function ProgramPlanCard({
  programs = [],
  fallbackExercises = [],
  savedPlan = null,
  activeTitle = null,
  activeCoach = null,
  weekNo = 1,
  todayLabel = null,
  todayFocus = null,
  todayIsToday = false,
  isRest = false,
}) {
  const entries = useMemo(() => {
    const purchased = programs
      .map((program) => {
        const hasRealDays = (program.days ?? []).some(
          (day) => !day.isRest && day.exercises.length > 0,
        );
        return {
          key: program.key,
          title: program.title,
          generated: !hasRealDays,
          groups: programGroups(program),
        };
      })
      // دوره‌ای که هیچ حرکتی برایش پیدا نشد در فهرست نمی‌آید.
      .filter((entry) => entry.groups.some((group) => group.exercises.length > 0));

    if (purchased.length > 0) return purchased;

    // بدون خرید: حرکات امروزِ برنامه‌ی مربی یا برنامه‌ی ذخیره‌شده.
    const savedExercises = (savedPlan?.items ?? []).map((item, index) => ({
      id: `saved-${index}`,
      name: item.name,
      sets: item.sets,
      reps: item.reps,
      restSeconds: item.restSeconds,
      imageUrl: null,
    }));
    const exercises =
      fallbackExercises.length > 0 ? fallbackExercises : savedExercises;
    const title = activeTitle ?? savedPlan?.title ?? null;
    if (!title || exercises.length === 0) return [];

    return [
      {
        key: "current",
        title,
        generated: true,
        groups: [
          {
            key: "current",
            title: todayLabel ?? "برنامه‌ی امروز",
            subtitle: todayFocus ?? savedPlan?.focus ?? "",
            exercises,
          },
        ],
      },
    ];
  }, [programs, fallbackExercises, savedPlan, activeTitle, todayLabel, todayFocus]);

  const [openKey, setOpenKey] = useState(
    () =>
      entries.find((entry) => entry.title === activeTitle)?.key ??
      entries[0]?.key ??
      null,
  );

  const headerTitle =
    activeTitle ?? entries[0]?.title ?? savedPlan?.title ?? null;
  const subtitle = activeCoach
    ? `مربی: ${activeCoach}${activeTitle ? ` · هفته ${faNum(weekNo)}` : ""}`
    : (savedPlan?.focus ?? "دوره‌های خریداری‌شده");

  return (
    <div className="hero-panel rounded-2xl p-5 flex-1">
      <div className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/10">
          <IconBarbell size={26} stroke={1.7} />
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-base font-extrabold md:text-lg">
            {headerTitle ?? "هنوز برنامه‌ای نداری"}
          </h4>
          <p className="dash-panel-muted text-[12px]">{subtitle}</p>
        </div>
      </div>

      {todayLabel && (
        <p className="mt-3 text-sm font-bold">
          {todayIsToday ? "امروز" : "برنامه‌ی ذخیره‌شده"}: {todayLabel}
          {todayFocus ? ` — ${todayFocus}` : ""}
        </p>
      )}
      {isRest && (
        <p className="dash-panel-muted mt-1 text-[12px] leading-relaxed">
          امروز روز استراحت است؛ ریکاوری هم بخشی از برنامه است.
        </p>
      )}

      {entries.length > 0 ? (
        <div className="mt-4 space-y-2">
          {entries.map((entry) => {
            const isOpen = entry.key === openKey;
            const exerciseCount = entry.groups.reduce(
              (sum, group) => sum + group.exercises.length,
              0,
            );

            return (
              <div
                key={entry.key}
                className={`overflow-hidden rounded-xl border transition ${
                  isOpen
                    ? "border-[var(--hero-accent)] bg-white/5"
                    : "border-white/15 hover:bg-white/5"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenKey(isOpen ? null : entry.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-right"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold">
                      {entry.title}
                    </span>
                    <span className="dash-panel-muted mt-0.5 block text-[12px]">
                      {entry.generated
                        ? "برنامه‌ی مختصر"
                        : `${faNum(entry.groups.length)} روز`}{" "}
                      · {faNum(exerciseCount)} حرکت
                    </span>
                  </span>
                  <IconChevronDown
                    size={17}
                    stroke={2}
                    className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isOpen && (
                  <div className="space-y-3 border-t border-white/10 p-2.5">
                    {entry.groups.map((group) => (
                      <div key={group.key}>
                        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 px-0.5">
                          <p className="text-[12px] font-extrabold">
                            {group.title}
                          </p>
                          {group.subtitle && (
                            <p className="dash-panel-muted truncate text-[12px]">
                              {group.subtitle}
                            </p>
                          )}
                        </div>
                        <ExerciseGallery
                          key={group.key}
                          exercises={group.exercises}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="dash-panel-muted mt-3 text-xs leading-relaxed">
          برای دریافت برنامه‌ی اختصاصی، از فروشگاه یک دوره انتخاب کن یا با
          پشتیبانی در ارتباط باش.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {headerTitle ? (
          <Link
            href="/dashboard/workouts"
            className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold sm:w-auto"
          >
            مشاهده‌ی برنامه
            <IconArrowLeft size={16} />
          </Link>
        ) : (
          <Link
            href="/shop"
            className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold sm:w-auto"
          >
            خرید برنامه
            <IconArrowLeft size={16} />
          </Link>
        )}
      </div>
    </div>
  );
}

/** گالری افقی حرکات یک روز: عکس حرکت، ست، تکرار و استراحت. */
function ExerciseGallery({ exercises }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);

  /** عرض یک کارت + فاصله‌ی بین کارت‌ها */
  function cardStep(track) {
    const card = track.firstElementChild;
    return card
      ? card.getBoundingClientRect().width + 10
      : track.clientWidth * 0.7;
  }

  function scrollByCard(direction) {
    const track = trackRef.current;
    if (!track) return;
    const rtl = getComputedStyle(track).direction === "rtl";
    const sign = direction === "next" ? (rtl ? -1 : 1) : rtl ? 1 : -1;
    track.scrollBy({ left: sign * cardStep(track), behavior: "smooth" });
  }

  function handleScroll() {
    const track = trackRef.current;
    if (!track) return;
    const max = Math.max(0, exercises.length - 1);
    const next = Math.round(Math.abs(track.scrollLeft) / cardStep(track));
    setIndex(Math.max(0, Math.min(next, max)));
  }

  function goToSlide(target) {
    const track = trackRef.current;
    if (!track) return;
    const rtl = getComputedStyle(track).direction === "rtl";
    track.scrollTo({
      left: (rtl ? -1 : 1) * target * cardStep(track),
      behavior: "smooth",
    });
    setIndex(target);
  }

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {exercises.map((exercise, exerciseIndex) => {
          const image = exerciseImage(exercise.name);
          const meta = [
            exercise.sets ? `${faNum(exercise.sets)} ست` : null,
            exercise.reps ? `× ${exercise.reps}` : null,
            exercise.restSeconds
              ? `استراحت ${faNum(exercise.restSeconds)} ثانیه`
              : null,
          ]
            .filter(Boolean)
            .join(" · ");

          return (
            <div
              key={exercise.id}
              className="group relative aspect-4/5 w-full shrink-0 snap-start overflow-hidden rounded-xl border border-white/15 sm:w-[54%]"
            >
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
                  sizes="(max-width: 640px) 70vw, 300px"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-white/10">
                  <IconBarbell size={34} stroke={1.4} className="opacity-60" />
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

              <span className="absolute end-2 top-2 z-10 flex h-6 min-w-6 items-center justify-center rounded-lg bg-black/55 px-1.5 text-[12px] font-extrabold text-white backdrop-blur-sm">
                {faNum(exerciseIndex + 1)}
              </span>

              <div className="absolute inset-x-2 bottom-2 z-10 rounded-lg bg-white/15 px-2 py-1.5 text-center ring-1 ring-white/25 backdrop-blur-md">
                <p className="truncate text-[12px] font-extrabold text-white">
                  {exercise.name}
                </p>
                <p className="mt-0.5 truncate text-[12px] font-bold text-white/85">
                  {meta || "—"}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {exercises.length > 1 && (
        <>
          <div className="mt-2 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => scrollByCard("prev")}
              aria-label="کارت قبل"
              className="dash-control inline-flex size-8 items-center justify-center rounded-full transition hover:bg-white/10"
            >
              <IconChevronRight size={16} stroke={2} />
            </button>
            <span className="dash-panel-muted text-[12px] font-bold">
              {faNum(index + 1)} از {faNum(exercises.length)}
            </span>
            <button
              type="button"
              onClick={() => scrollByCard("next")}
              aria-label="کارت بعد"
              className="dash-control inline-flex size-8 items-center justify-center rounded-full transition hover:bg-white/10"
            >
              <IconChevronLeft size={16} stroke={2} />
            </button>
          </div>

          <div className="mt-1.5 flex items-center justify-center gap-1.5">
            {exercises.map((exercise, dotIndex) => (
              <button
                key={exercise.id}
                type="button"
                onClick={() => goToSlide(dotIndex)}
                aria-label={`رفتن به حرکت ${dotIndex + 1}`}
                aria-current={dotIndex === index ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  dotIndex === index
                    ? "w-5 bg-[var(--hero-accent)]"
                    : "w-1.5 bg-white/25 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
