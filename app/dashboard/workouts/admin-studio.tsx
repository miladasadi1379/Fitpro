"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  IconBarbell,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconEdit,
  IconEye,
  IconLoader2,
  IconNews,
  IconPlus,
  IconSend,
  IconSparkles,
  IconTrash,
} from "@tabler/icons-react";

import {
  adminCreateFitnessContent,
  adminCreateProgram,
  adminDeleteFitnessContent,
  adminDeleteProgram,
  adminUpdateFitnessContent,
  adminUpdateProgram,
  type AdminFitnessInput,
  type AdminProgramInput,
} from "@/src/lib/dashboard/actions";
import { faNum, formatToman } from "@/src/lib/dashboard/date";
import type { AdminContentData, AdminProgramDetail } from "@/src/lib/dashboard/queries";
import type { FitnessContentRow } from "@/src/lib/dashboard/types";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ThemedSelect } from "@/components/ui/select";

const fieldClass =
  "w-full rounded-lg border border-[var(--dash-line)] bg-[var(--dash-surface)] px-3 py-2 text-xs text-[var(--dash-heading)] placeholder:text-[var(--dash-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--hero-accent)]";

const labelClass = "text-[11px] font-bold text-[var(--dash-muted)]";

const WEEKDAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
] as const;

const EXERCISE_TYPES = [
  { value: "strength", label: "قدرتی" },
  { value: "hypertrophy", label: "حجمی" },
  { value: "cardio", label: "هوازی" },
  { value: "core", label: "شکم و مرکز بدن" },
  { value: "flexibility", label: "کششی" },
  { value: "warmup", label: "گرم‌کردن" },
  { value: "cooldown", label: "سردکردن" },
] as const;

export const exerciseTypeLabel = (value?: string | null) =>
  EXERCISE_TYPES.find((type) => type.value === value)?.label ?? "بدون نوع";

const categoryLabels: Record<string, string> = {
  movement: "حرکت تمرینی",
  injury: "آسیب ورزشی",
  tip: "نکته‌ی سلامت",
  nutrition: "تغذیه",
  equipment: "تجهیزات",
};

const goalLabels: Record<string, string> = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

const levelLabels: Record<string, string> = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};

/* ------------------------------------------------------------------ */
/* مدل فرم‌ها                                                          */
/* ------------------------------------------------------------------ */

type PostDraft = {
  title: string;
  slug: string;
  category: string;
  level: string;
  description: string;
  coverUrl: string;
  content: string;
  tags: string;
  published: boolean;
};

type ExerciseDraft = {
  key: string;
  name: string;
  type: string;
  sets: string;
  reps: string;
  rest: string;
};

type DayDraft = {
  key: string;
  label: string;
  focus: string;
  duration: string;
  isRest: boolean;
  exercises: ExerciseDraft[];
};

type ProgramDraft = {
  title: string;
  slug: string;
  coachName: string;
  description: string;
  goal: string;
  level: string;
  durationWeeks: string;
  sessionsCount: string;
  priceToman: string;
  coverUrl: string;
  published: boolean;
};

const draftKey = () => Math.random().toString(36).slice(2, 10);

const emptyExercise = (): ExerciseDraft => ({
  key: draftKey(),
  name: "",
  type: "strength",
  sets: "3",
  reps: "۱۰",
  rest: "60",
});

const emptyDay = (index: number): DayDraft => ({
  key: draftKey(),
  label: WEEKDAYS[index] ?? "شنبه",
  focus: "",
  duration: "45",
  isRest: false,
  exercises: [emptyExercise()],
});

function programToForm(program: AdminProgramDetail): {
  draft: ProgramDraft;
  days: DayDraft[];
} {
  return {
    draft: {
      title: program.title,
      slug: program.slug,
      coachName: program.coach_name ?? "",
      description: program.description ?? "",
      goal: program.goal ?? "fit",
      level: program.level ?? "beginner",
      durationWeeks: String(program.duration_weeks ?? 8),
      sessionsCount: String(program.sessions_count ?? 24),
      priceToman: String(program.price_toman ?? 0),
      coverUrl: program.cover_url ?? "",
      published: program.is_published,
    },
    days: program.days.map(({ day, exercises }) => ({
      key: day.id,
      label: day.label,
      focus: day.focus,
      duration: day.duration_min === null ? "" : String(day.duration_min),
      isRest: day.is_rest,
      exercises:
        exercises.length > 0
          ? exercises.map((exercise) => ({
            key: exercise.id,
            name: exercise.name,
            type: exercise.exercise_type ?? "strength",
            sets: exercise.sets === null ? "" : String(exercise.sets),
            reps: exercise.reps ?? "",
            rest: exercise.rest_seconds === null ? "" : String(exercise.rest_seconds),
          }))
          : [emptyExercise()],
    })),
  };
}

/* ------------------------------------------------------------------ */
/* فرم مطلب                                                            */
/* ------------------------------------------------------------------ */

function PostForm({
  initial,
  onClose,
}: {
  initial?: FitnessContentRow;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<PostDraft>(() => ({
    title: initial?.title ?? "",
    slug: initial?.slug ?? "",
    category: initial?.category ?? "movement",
    level: initial?.level ?? "",
    description: initial?.description ?? "",
    coverUrl: initial?.cover_url ?? "",
    content: initial?.content ?? "",
    tags: initial?.tags?.join("، ") ?? "",
    published: initial?.is_published ?? true,
  }));

  const set = (patch: Partial<PostDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload: AdminFitnessInput = {
      title: draft.title,
      slug: draft.slug,
      category: draft.category as AdminFitnessInput["category"],
      level: draft.level as AdminFitnessInput["level"],
      description: draft.description,
      coverUrl: draft.coverUrl,
      content: draft.content,
      tags: draft.tags,
      published: draft.published,
    };

    startTransition(async () => {
      const result = await (initial
        ? adminUpdateFitnessContent({ ...payload, id: initial.id })
        : adminCreateFitnessContent(payload));

      if (result.ok) {
        toast.success(initial ? "مطلب ویرایش شد." : "مطلب منتشر شد.");
        onClose();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <form onSubmit={submit} className="dash-card space-y-3 rounded-2xl p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="dash-heading flex items-center gap-2 text-sm font-extrabold">
          <IconNews size={16} stroke={2} />
          {initial ? "ویرایش مطلب" : "مطلب فیتنس جدید"}
        </h4>
        <button
          type="button"
          onClick={onClose}
          className="dash-muted rounded-lg px-2.5 py-1 text-[11px] font-bold hover:bg-[var(--dash-chip-bg)]"
        >
          بستن
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className={labelClass}>عنوان *</span>
          <input
            required
            minLength={3}
            value={draft.title}
            onChange={(event) => set({ title: event.target.value })}
            className={fieldClass}
            placeholder="مثلاً تمرین صحیح اسکوات"
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>اسلاگ (اختیاری، انگلیسی)</span>
          <input
            dir="ltr"
            value={draft.slug}
            onChange={(event) => set({ slug: event.target.value })}
            className={`${fieldClass} text-left`}
            placeholder="squat-form-guide"
          />
        </label>
        <div className="space-y-1">
          <span className={labelClass}>دسته *</span>
          <ThemedSelect
            value={draft.category}
            onValueChange={(next) => set({ category: next })}
            aria-label="دسته‌ی مطلب"
            options={Object.entries(categoryLabels).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </div>
        <div className="space-y-1">
          <span className={labelClass}>سطح</span>
          <ThemedSelect
            value={draft.level}
            onValueChange={(next) => set({ level: next })}
            aria-label="سطح مطلب"
            placeholder="همه‌ی سطوح"
            options={[
              { value: "", label: "همه‌ی سطوح" },
              { value: "beginner", label: "مبتدی" },
              { value: "intermediate", label: "متوسط" },
              { value: "advanced", label: "پیشرفته" },
            ]}
          />
        </div>
      </div>

      <label className="block space-y-1">
        <span className={labelClass}>توضیح کوتاه</span>
        <textarea
          rows={2}
          value={draft.description}
          onChange={(event) => set({ description: event.target.value })}
          className={fieldClass}
          placeholder="یک یا دو خط خلاصه…"
        />
      </label>

      <label className="block space-y-1">
        <span className={labelClass}>متن کامل</span>
        <textarea
          rows={5}
          value={draft.content}
          onChange={(event) => set({ content: event.target.value })}
          className={fieldClass}
          placeholder="توضیح کامل حرکت، اجرا، نکات ایمنی…"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className={labelClass}>آدرس تصویر کاور</span>
          <input
            dir="ltr"
            value={draft.coverUrl}
            onChange={(event) => set({ coverUrl: event.target.value })}
            className={`${fieldClass} text-left`}
            placeholder="https://…"
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>برچسب‌ها (با کاما)</span>
          <input
            value={draft.tags}
            onChange={(event) => set({ tags: event.target.value })}
            className={fieldClass}
            placeholder="پا، فرم صحیح، مبتدی"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[11px] font-bold">
          <input
            type="checkbox"
            checked={draft.published}
            onChange={(event) => set({ published: event.target.checked })}
            className="size-4 accent-[var(--hero-accent)]"
          />
          منتشر شود
        </label>
        <button
          type="submit"
          disabled={pending}
          className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-bold disabled:pointer-events-none disabled:opacity-60"
        >
          {pending ? <IconLoader2 size={14} className="animate-spin" /> : <IconPlus size={14} />}
          {pending ? "در حال ذخیره…" : initial ? "ذخیره‌ی تغییرات" : "انتشار مطلب"}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* فرم برنامه‌ی تخصصی                                                   */
/* ------------------------------------------------------------------ */

function ProgramForm({
  initial,
  onClose,
}: {
  initial?: AdminProgramDetail;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const prepared = initial ? programToForm(initial) : null;
  const [draft, setDraft] = useState<ProgramDraft>(
    () =>
      prepared?.draft ?? {
        title: "",
        slug: "",
        coachName: "",
        description: "",
        goal: "fit",
        level: "beginner",
        durationWeeks: "8",
        sessionsCount: "24",
        priceToman: "0",
        coverUrl: "",
        published: true,
      }
  );
  const [days, setDays] = useState<DayDraft[]>(() => prepared?.days ?? []);

  const set = (patch: Partial<ProgramDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  function addDay() {
    setDays((current) => [...current, emptyDay(current.length)]);
  }

  function updateDay(key: string, patch: Partial<DayDraft>) {
    setDays((current) =>
      current.map((day) => (day.key === key ? { ...day, ...patch } : day))
    );
  }

  function updateExercise(dayKey: string, exerciseKey: string, patch: Partial<ExerciseDraft>) {
    setDays((current) =>
      current.map((day) =>
        day.key === dayKey
          ? {
            ...day,
            exercises: day.exercises.map((exercise) =>
              exercise.key === exerciseKey ? { ...exercise, ...patch } : exercise
            ),
          }
          : day
      )
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload: AdminProgramInput = {
      title: draft.title,
      slug: draft.slug,
      coachName: draft.coachName,
      description: draft.description,
      goal: draft.goal as AdminProgramInput["goal"],
      level: draft.level as AdminProgramInput["level"],
      durationWeeks: Number(draft.durationWeeks) || 0,
      sessionsCount: Number(draft.sessionsCount) || 0,
      priceToman: Number(draft.priceToman) || 0,
      coverUrl: draft.coverUrl,
      published: draft.published,
      days: days.map((day) => ({
        label: day.label,
        focus: day.focus,
        durationMin: day.duration === "" ? null : Number(day.duration),
        isRest: day.isRest,
        exercises: day.exercises.map((exercise) => ({
          name: exercise.name,
          exerciseType: exercise.type,
          sets: exercise.sets === "" ? null : Number(exercise.sets),
          reps: exercise.reps,
          restSeconds: exercise.rest === "" ? null : Number(exercise.rest),
        })),
      })),
    };

    startTransition(async () => {
      const result = await (initial
        ? adminUpdateProgram({ ...payload, id: initial.id })
        : adminCreateProgram(payload));

      if (result.ok) {
        toast.success(initial ? "برنامه ویرایش شد." : "برنامه‌ی تخصصی منتشر شد.");
        onClose();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <form onSubmit={submit} className="dash-card space-y-3 rounded-2xl p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="dash-heading flex items-center gap-2 text-sm font-extrabold">
          <IconBarbell size={16} stroke={2} />
          {initial ? "ویرایش برنامه‌ی تخصصی" : "برنامه‌ی تخصصی جدید"}
        </h4>
        <button
          type="button"
          onClick={onClose}
          className="dash-muted rounded-lg px-2.5 py-1 text-[11px] font-bold hover:bg-[var(--dash-chip-bg)]"
        >
          بستن
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className={labelClass}>عنوان *</span>
          <input
            required
            minLength={3}
            value={draft.title}
            onChange={(event) => set({ title: event.target.value })}
            className={fieldClass}
            placeholder="مثلاً حجم تمرین ۸ هفته"
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>اسلاگ (اختیاری، انگلیسی)</span>
          <input
            dir="ltr"
            value={draft.slug}
            onChange={(event) => set({ slug: event.target.value })}
            className={`${fieldClass} text-left`}
            placeholder="mass-8-weeks"
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>نام مربی</span>
          <input
            value={draft.coachName}
            onChange={(event) => set({ coachName: event.target.value })}
            className={fieldClass}
            placeholder="آرش محمدی"
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>هدف *</span>
          <select
            value={draft.goal}
            onChange={(event) => set({ goal: event.target.value })}
            className={fieldClass}
          >
            {Object.entries(goalLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={labelClass}>سطح *</span>
          <select
            value={draft.level}
            onChange={(event) => set({ level: event.target.value })}
            className={fieldClass}
          >
            {Object.entries(levelLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={labelClass}>قیمت (تومان) *</span>
          <input
            type="number"
            min={0}
            step={10000}
            dir="ltr"
            value={draft.priceToman}
            onChange={(event) => set({ priceToman: event.target.value })}
            className={`${fieldClass} text-left`}
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>مدت (هفته) *</span>
          <input
            type="number"
            min={1}
            max={104}
            dir="ltr"
            value={draft.durationWeeks}
            onChange={(event) => set({ durationWeeks: event.target.value })}
            className={`${fieldClass} text-left`}
          />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>تعداد جلسه *</span>
          <input
            type="number"
            min={1}
            max={300}
            dir="ltr"
            value={draft.sessionsCount}
            onChange={(event) => set({ sessionsCount: event.target.value })}
            className={`${fieldClass} text-left`}
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className={labelClass}>آدرس تصویر کاور</span>
          <input
            dir="ltr"
            value={draft.coverUrl}
            onChange={(event) => set({ coverUrl: event.target.value })}
            className={`${fieldClass} text-left`}
            placeholder="https://…"
          />
        </label>
        <label className="flex items-end gap-2 pb-2 text-[11px] font-bold">
          <input
            type="checkbox"
            checked={draft.published}
            onChange={(event) => set({ published: event.target.checked })}
            className="size-4 accent-[var(--hero-accent)]"
          />
          در فروشگاه منتشر شود
        </label>
      </div>

      <label className="block space-y-1">
        <span className={labelClass}>توضیح</span>
        <textarea
          rows={3}
          value={draft.description}
          onChange={(event) => set({ description: event.target.value })}
          className={fieldClass}
          placeholder="این برنامه برای چه کسی مناسب است؟"
        />
      </label>

      {/* روزهای هفته و حرکت‌ها */}
      <div className="space-y-2 rounded-xl border border-[var(--dash-line)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>روزهای هفته و حرکت‌ها</span>
          <button
            type="button"
            onClick={addDay}
            disabled={days.length >= WEEKDAYS.length}
            className="dash-control inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold disabled:pointer-events-none disabled:opacity-50"
          >
            <IconPlus size={12} /> افزودن روز
          </button>
        </div>

        {days.length === 0 && (
          <p className="dash-muted text-[10.5px] leading-relaxed">
            هنوز روزی اضافه نشده است؛ با «افزودن روز» روزهای هفته، نوع حرکت، ست و تکرار
            هر حرکت را وارد کن.
          </p>
        )}

        {days.map((day) => (
          <div key={day.key} className="space-y-2 rounded-lg bg-[var(--dash-chip-bg)] p-3">
            <div className="grid gap-2 sm:grid-cols-4">
              <select
                value={day.label}
                onChange={(event) => updateDay(day.key, { label: event.target.value })}
                className={fieldClass}
                aria-label="روز هفته"
              >
                {WEEKDAYS.map((weekday) => (
                  <option key={weekday} value={weekday}>
                    {weekday}
                  </option>
                ))}
              </select>
              <input
                value={day.focus}
                onChange={(event) => updateDay(day.key, { focus: event.target.value })}
                className={fieldClass}
                placeholder="تمرکز (پا و باسن)"
                aria-label="تمرکز روز"
              />
              <input
                value={day.duration}
                onChange={(event) => updateDay(day.key, { duration: event.target.value })}
                type="number"
                min={0}
                dir="ltr"
                className={`${fieldClass} text-left`}
                placeholder="دقیقه"
                aria-label="مدت جلسه"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[10.5px] font-bold">
                  <input
                    type="checkbox"
                    checked={day.isRest}
                    onChange={(event) =>
                      updateDay(day.key, { isRest: event.target.checked })
                    }
                    className="size-3.5 accent-[var(--hero-accent)]"
                  />
                  استراحت
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDays((current) => current.filter((item) => item.key !== day.key))
                  }
                  aria-label="حذف روز"
                  className="dash-muted transition hover:text-red-500"
                >
                  <IconTrash size={14} />
                </button>
              </div>
            </div>

            {!day.isRest && (
              <div className="space-y-1.5">
                {day.exercises.map((exercise) => (
                  <div
                    key={exercise.key}
                    className="grid gap-1.5 sm:grid-cols-[1.5fr_1fr_repeat(3,0.7fr)_auto]"
                  >
                    <input
                      value={exercise.name}
                      onChange={(event) =>
                        updateExercise(day.key, exercise.key, { name: event.target.value })
                      }
                      className={fieldClass}
                      placeholder="نام حرکت"
                      aria-label="نام حرکت"
                    />
                    <select
                      value={exercise.type}
                      onChange={(event) =>
                        updateExercise(day.key, exercise.key, { type: event.target.value })
                      }
                      className={fieldClass}
                      aria-label="نوع حرکت"
                    >
                      {EXERCISE_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    <input
                      value={exercise.sets}
                      onChange={(event) =>
                        updateExercise(day.key, exercise.key, { sets: event.target.value })
                      }
                      type="number"
                      min={1}
                      dir="ltr"
                      className={`${fieldClass} text-left`}
                      placeholder="ست"
                      aria-label="تعداد ست"
                    />
                    <input
                      value={exercise.reps}
                      onChange={(event) =>
                        updateExercise(day.key, exercise.key, { reps: event.target.value })
                      }
                      className={fieldClass}
                      placeholder="تکرار"
                      aria-label="تکرار"
                    />
                    <input
                      value={exercise.rest}
                      onChange={(event) =>
                        updateExercise(day.key, exercise.key, { rest: event.target.value })
                      }
                      type="number"
                      min={0}
                      dir="ltr"
                      className={`${fieldClass} text-left`}
                      placeholder="استراحت (ثانیه)"
                      aria-label="استراحت"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDay(day.key, {
                          exercises: day.exercises.filter(
                            (item) => item.key !== exercise.key
                          ),
                        })
                      }
                      aria-label="حذف حرکت"
                      className="dash-muted inline-flex items-center justify-center transition hover:text-red-500"
                    >
                      <IconTrash size={13} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateDay(day.key, {
                      exercises: [...day.exercises, emptyExercise()],
                    })
                  }
                  className="dash-muted inline-flex items-center gap-1 text-[10.5px] font-bold transition hover:text-[var(--hero-accent)]"
                >
                  <IconPlus size={12} /> افزودن حرکت
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="submit"
          disabled={pending}
          className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-bold disabled:pointer-events-none disabled:opacity-60"
        >
          {pending ? <IconLoader2 size={14} className="animate-spin" /> : <IconPlus size={14} />}
          {pending ? "در حال ذخیره…" : initial ? "ذخیره‌ی تغییرات" : "انتشار برنامه"}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* حذف                                                                 */
/* ------------------------------------------------------------------ */

export function AdminDeleteButton({
  kind,
  id,
  title,
  label = "حذف",
  className,
}: {
  kind: "post" | "program";
  id: string;
  title: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function remove() {
    startTransition(async () => {
      const result =
        kind === "post"
          ? await adminDeleteFitnessContent(id)
          : await adminDeleteProgram(id);
      if (result.ok) {
        toast.success("حذف شد.");
        setConfirmOpen(false);
        router.push("/dashboard/workouts");
        router.refresh();
      } else {
        toast.error(result.error);
        setConfirmOpen(false);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        disabled={pending}
        className={
          className ??
          "dash-muted inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
        }
      >
        <IconTrash size={13} stroke={1.9} />
        {pending ? "در حال حذف…" : label}
      </button>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(next) => {
          if (pending) return;
          setConfirmOpen(next);
        }}
        title="حذف مورد"
        description={
          <>
            آیا از حذف «{title}» مطمئن هستید؟ این کار برگشت‌پذیر نیست.
          </>
        }
        confirmLabel="بله، حذف شود"
        cancelLabel="نه، بماند"
        pendingLabel="در حال حذف…"
        pending={pending}
        tone="danger"
        onConfirm={remove}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* استودیوی محتوا                                                      */
/* ------------------------------------------------------------------ */

type StudioItem = {
  kind: "post" | "program";
  id: string;
  title: string;
  subtitle: string;
  published: boolean;
  chips: string[];
  post?: FitnessContentRow;
  program?: AdminProgramDetail;
};

type Filter = "all" | "post" | "program";

/** تعداد کارت‌های هر صفحه در لیست برنامه‌ها/پست‌ها (۳ ستون × ۲ ردیف) */
const STUDIO_PER_PAGE = 12;

/** شماره‌صفحه‌های نمایش‌داده‌شده در نوار صفحه‌بندی (با «…» برای بازه‌های دور) */
function pageNumbers(current: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
}

const parseEdit = (raw: string | null): { kind: "post" | "program"; id: string } | null => {
  if (!raw) return null;
  const [kind, ...rest] = raw.split("-");
  const id = rest.join("-");
  if (!id) return null;
  if (kind !== "post" && kind !== "program") return null;
  return { kind, id };
};

export function AdminStudio({ data }: { data: AdminContentData }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editTarget = parseEdit(searchParams.get("edit"));

  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"closed" | "post" | "program">(
    editTarget?.kind ?? "closed"
  );
  const [editingId, setEditingId] = useState<string | null>(editTarget?.id ?? null);

  const items = useMemo<StudioItem[]>(() => {
    const programItems: StudioItem[] = data.programs.map((program) => ({
      kind: "program",
      id: program.id,
      title: program.title,
      subtitle: program.description ?? "برنامه‌ی تخصصی",
      published: program.is_published,
      chips: [
        goalLabels[program.goal ?? ""] ?? "بدون هدف",
        levelLabels[program.level ?? ""] ?? "بدون سطح",
        `${faNum(program.duration_weeks ?? 0)} هفته`,
        formatToman(program.price_toman),
        `${faNum(program.days.length)} روز`,
      ],
      program,
    }));

    const postItems: StudioItem[] = data.posts.map((post) => ({
      kind: "post",
      id: post.id,
      title: post.title,
      subtitle: post.description ?? "مطلب فیتنس",
      published: post.is_published,
      chips: [
        categoryLabels[post.category] ?? post.category,
        post.level ? levelLabels[post.level] ?? post.level : "همه‌ی سطوح",
      ],
      post,
    }));

    return [...postItems, ...programItems];
  }, [data]);

  const publishedCount = items.filter((item) => item.published).length;
  const draftCount = items.length - publishedCount;
  const visible = items.filter((item) => filter === "all" || item.kind === filter);

  // صفحه‌بندی لیست برنامه‌ها/پست‌ها (سمت کلاینت)
  const totalPages = Math.max(1, Math.ceil(visible.length / STUDIO_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * STUDIO_PER_PAGE;
  const pageItems = visible.slice(pageStart, pageStart + STUDIO_PER_PAGE);

  function goToPage(next: number) {
    setPage(Math.min(Math.max(1, next), totalPages));
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
  }

  const editingPost =
    mode === "post" && editingId
      ? data.posts.find((post) => post.id === editingId)
      : undefined;
  const editingProgram =
    mode === "program" && editingId
      ? data.programs.find((program) => program.id === editingId)
      : undefined;

  function openForm(next: "post" | "program", id: string | null = null) {
    setMode(next);
    setEditingId(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function closeForm() {
    setMode("closed");
    setEditingId(null);
    if (searchParams.get("edit")) router.replace("/dashboard/workouts");
  }

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl md:text-2xl font-extrabold">برنامه‌های من</h2>
          <p className="dash-muted text-xs md:text-sm mt-1.5">
            پست‌ها و برنامه‌های تخصصی که منتشر کرده‌اید؛ همین‌جا بسازید، ویرایش و حذف کنید.
          </p>
        </div>
        <div className="dash-chip flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
          <IconSparkles size={18} stroke={1.8} />
          <span>{faNum(publishedCount)} پست منتشرشده</span>
        </div>
      </section>

      {/* آمار */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="پست‌های منتشرشده" value={faNum(publishedCount)} />
        <StatCard label="پیش‌نویس‌ها" value={faNum(draftCount)} />
        <StatCard label="برنامه‌های تخصصی" value={faNum(data.programs.length)} />
        <StatCard label="مطالب فیتنس" value={faNum(data.posts.length)} />
      </section>

      {/* نوار ابزار */}
      <section className="dash-card flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "همه" },
              { key: "post", label: "پست‌ها" },
              { key: "program", label: "برنامه‌ها" },
            ] as { key: Filter; label: string }[]
          ).map((option) => {
            const active = filter === option.key;
            const count =
              option.key === "all"
                ? items.length
                : items.filter((item) => item.kind === option.key).length;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => changeFilter(option.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold transition ${active
                    ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                    : "dash-muted hover:bg-[var(--dash-chip-bg)]"
                  }`}
              >
                {option.label}
                <span className={active ? "opacity-70" : "opacity-60"}>{faNum(count)}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openForm("post")}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold"
          >
            <IconSend size={14} stroke={2} />
            افزودن پست
          </button>
          <button
            type="button"
            onClick={() => openForm("program")}
            className="dash-control inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold"
          >
            <IconBarbell size={14} stroke={2} />
            ارائه برنامه
            <IconChevronDown size={12} stroke={2} />
          </button>
        </div>
      </section>

      {mode !== "closed" && (
        <section>
          {mode === "post" ? (
            <PostForm key={editingPost?.id ?? "new-post"} initial={editingPost} onClose={closeForm} />
          ) : (
            <ProgramForm
              key={editingProgram?.id ?? "new-program"}
              initial={editingProgram}
              onClose={closeForm}
            />
          )}
        </section>
      )}

      {/* کارت پست‌ها و برنامه‌ها */}
      <div ref={listRef} id="admin-studio-list" className="scroll-mt-28 space-y-4">
        {visible.length === 0 ? (
          <section className="dash-card rounded-2xl p-10 text-center">
            <p className="dash-muted text-sm">هنوز پستی منتشر نکرده‌اید.</p>
          </section>
        ) : (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pageItems.map((item) => (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="dash-card flex flex-col overflow-hidden rounded-3xl transition duration-200 hover:-translate-y-0.5"
                >
                  <Link
                    href={`/dashboard/workouts/${item.kind}/${item.id}`}
                    className="flex flex-1 flex-col gap-3 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="dash-chip inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold">
                        {item.kind === "program" ? (
                          <IconBarbell size={12} stroke={2} />
                        ) : (
                          <IconNews size={12} stroke={2} />
                        )}
                        {item.kind === "program" ? "برنامه‌ی تخصصی" : "پست فیتنس"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.published
                            ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                            : "dash-control"
                          }`}
                      >
                        {item.published ? "منتشرشده" : "پیش‌نویس"}
                      </span>
                    </div>

                    <h3 className="dash-heading line-clamp-2 text-sm font-extrabold">{item.title}</h3>
                    <p className="dash-muted line-clamp-2 text-[11px] leading-relaxed">
                      {item.subtitle}
                    </p>

                    <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                      {item.chips.map((chip) => (
                        <span key={chip} className="dash-chip rounded-md px-2 py-0.5 text-[10px]">
                          {chip}
                        </span>
                      ))}
                    </div>
                  </Link>

                  <div className="flex items-center justify-between gap-1 border-t border-[var(--dash-line)] p-2">
                    <Link
                      href={`/dashboard/workouts/${item.kind}/${item.id}`}
                      className="dash-muted inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition hover:bg-[var(--dash-chip-bg)]"
                    >
                      <IconEye size={13} stroke={1.9} />
                      مشاهده
                    </Link>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openForm(item.kind, item.id)}
                        className="dash-muted inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition hover:bg-[var(--dash-chip-bg)]"
                      >
                        <IconEdit size={13} stroke={1.9} />
                        ویرایش
                      </button>
                      <AdminDeleteButton kind={item.kind} id={item.id} title={item.title} label="" />
                    </div>
                  </div>
                </article>
              ))}
            </section>

            {visible.length > STUDIO_PER_PAGE && (
              <nav
                aria-label="صفحه‌بندی برنامه‌ها"
                className="dash-card flex flex-col items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:flex-row"
              >
                <p className="text-[11px] text-[var(--dash-muted)]">
                  نمایش {faNum(pageStart + 1)} تا{" "}
                  {faNum(Math.min(pageStart + STUDIO_PER_PAGE, visible.length))} از{" "}
                  {faNum(visible.length)}
                </p>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="صفحه قبل"
                    className="dash-control inline-flex size-9 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <IconChevronRight size={16} stroke={2} />
                  </button>

                  {pageNumbers(currentPage, totalPages).map((number, index, all) => (
                    <span key={number} className="flex items-center gap-1">
                      {index > 0 && all[index - 1] !== number - 1 && (
                        <span className="px-0.5 text-[11px] text-[var(--dash-muted)]">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => goToPage(number)}
                        aria-current={number === currentPage ? "page" : undefined}
                        className={`size-9 rounded-lg text-[11px] font-bold transition ${number === currentPage
                            ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                            : "dash-control hover:bg-[var(--dash-chip-bg)]"
                          }`}
                      >
                        {faNum(number)}
                      </button>
                    </span>
                  ))}

                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="صفحه بعد"
                    className="dash-control inline-flex size-9 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <IconChevronLeft size={16} stroke={2} />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="dash-card rounded-2xl p-4">
      <p className="dash-muted text-[11px]">{label}</p>
      <p className="dash-heading mt-1 text-lg font-extrabold">{value}</p>
    </div>
  );
}
