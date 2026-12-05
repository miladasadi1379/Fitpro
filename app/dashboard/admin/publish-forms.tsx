"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  IconBarbell,
  IconChevronDown,
  IconLoader2,
  IconNews,
  IconPlus,
  IconSend,
  IconTrash,
} from "@tabler/icons-react";

import {
  adminCreateFitnessContent,
  adminCreateProgram,
  type AdminFitnessInput,
  type AdminProgramInput,
} from "@/src/lib/dashboard/actions";

const fieldClass =
  "w-full rounded-lg border border-[var(--dash-line)] bg-[var(--dash-surface)] px-3 py-2 text-xs text-[var(--dash-heading)] placeholder:text-[var(--dash-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--hero-accent)]";

const labelClass = "text-[11px] font-bold text-[var(--dash-muted)]";

type OpenForm = "fitness" | "program" | null;

const WEEKDAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
] as const;

type ExerciseDraft = {
  key: string;
  name: string;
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

function draftKey() {
  return Math.random().toString(36).slice(2, 10);
}

function emptyExercise(): ExerciseDraft {
  return { key: draftKey(), name: "", sets: "3", reps: "۱۰", rest: "60" };
}

export function PublishPanel() {
  const router = useRouter();
  const [open, setOpen] = useState<OpenForm>(null);
  const [pending, startTransition] = useTransition();
  const [days, setDays] = useState<DayDraft[]>([]);

  function addDay() {
    setDays((current) => [
      ...current,
      {
        key: draftKey(),
        label: WEEKDAYS[current.length] ?? "شنبه",
        focus: "",
        duration: "45",
        isRest: false,
        exercises: [emptyExercise()],
      },
    ]);
  }

  function updateDay(key: string, patch: Partial<DayDraft>) {
    setDays((current) =>
      current.map((day) => (day.key === key ? { ...day, ...patch } : day))
    );
  }

  function removeDay(key: string) {
    setDays((current) => current.filter((day) => day.key !== key));
  }

  function addExercise(dayKey: string) {
    setDays((current) =>
      current.map((day) =>
        day.key === dayKey
          ? { ...day, exercises: [...day.exercises, emptyExercise()] }
          : day
      )
    );
  }

  function updateExercise(dayKey: string, exerciseKey: string, patch: Partial<ExerciseDraft>) {
    setDays((current) =>
      current.map((day) =>
        day.key === dayKey
          ? {
              ...day,
              exercises: day.exercises.map((exercise) =>
                exercise.key === exerciseKey
                  ? { ...exercise, ...patch }
                  : exercise
              ),
            }
          : day
      )
    );
  }

  function removeExercise(dayKey: string, exerciseKey: string) {
    setDays((current) =>
      current.map((day) =>
        day.key === dayKey
          ? {
              ...day,
              exercises: day.exercises.filter(
                (exercise) => exercise.key !== exerciseKey
              ),
            }
          : day
      )
    );
  }

  function finish(
    result: { ok: boolean; error?: string },
    message: string,
    form: HTMLFormElement
  ) {
    if (result.ok) {
      toast.success(message);
      form.reset();
      router.refresh();
    } else {
      toast.error(result.error ?? "انجام نشد.");
    }
  }

  function submitFitness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);

    startTransition(async () => {
      const result = await adminCreateFitnessContent({
        title: String(fd.get("title") ?? ""),
        slug: String(fd.get("slug") ?? ""),
        category: String(fd.get("category") ?? "tip") as AdminFitnessInput["category"],
        level: String(fd.get("level") ?? "") as AdminFitnessInput["level"],
        description: String(fd.get("description") ?? ""),
        coverUrl: String(fd.get("coverUrl") ?? ""),
        content: String(fd.get("content") ?? ""),
        tags: String(fd.get("tags") ?? ""),
        published: fd.get("published") === "on",
      });
      finish(result, "مطلب فیتنس منتشر شد.", form);
    });
  }

  function submitProgram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);

    startTransition(async () => {
      const result = await adminCreateProgram({
        title: String(fd.get("title") ?? ""),
        slug: String(fd.get("slug") ?? ""),
        coachName: String(fd.get("coachName") ?? ""),
        description: String(fd.get("description") ?? ""),
        goal: String(fd.get("goal") ?? "fit") as AdminProgramInput["goal"],
        level: String(fd.get("level") ?? "beginner") as AdminProgramInput["level"],
        durationWeeks: Number(fd.get("durationWeeks") ?? 0),
        sessionsCount: Number(fd.get("sessionsCount") ?? 0),
        priceToman: Number(fd.get("priceToman") ?? 0),
        coverUrl: String(fd.get("coverUrl") ?? ""),
        published: fd.get("published") === "on",
        days: days.map((day) => ({
          label: day.label,
          focus: day.focus,
          durationMin: day.duration === "" ? null : Number(day.duration),
          isRest: day.isRest,
          exercises: day.exercises.map((exercise) => ({
            name: exercise.name,
            exerciseType: "strength",
            sets: exercise.sets === "" ? null : Number(exercise.sets),
            reps: exercise.reps,
            restSeconds: exercise.rest === "" ? null : Number(exercise.rest),
          })),
        })),
      });
      if (result.ok) setDays([]);
      finish(result, "برنامه‌ی تخصصی منتشر شد.", form);
    });
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="dash-heading flex items-center gap-2 text-base font-bold">
            <IconSend size={18} stroke={2} /> انتشار محتوا
          </h3>
          <p className="dash-muted mt-1 text-[11px]">
            مطلب برای کتابخانه‌ی فیتنس یا برنامه‌ی تخصصی برای فروشگاه — مستقیم در دیتابیس ذخیره می‌شود.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOpen(open === "fitness" ? null : "fitness")}
            data-active={open === "fitness" ? "true" : "false"}
            className="dash-control inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold"
          >
            <IconNews size={15} stroke={2} />
            مطلب فیتنس
            <IconChevronDown
              size={13}
              stroke={2}
              className={`transition-transform ${open === "fitness" ? "rotate-180" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={() => setOpen(open === "program" ? null : "program")}
            data-active={open === "program" ? "true" : "false"}
            className="dash-control inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold"
          >
            <IconBarbell size={15} stroke={2} />
            برنامه‌ی تخصصی
            <IconChevronDown
              size={13}
              stroke={2}
              className={`transition-transform ${open === "program" ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {open === "fitness" && (
        <form
          onSubmit={submitFitness}
          className="dash-card space-y-3 rounded-2xl p-4 md:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className={labelClass}>عنوان *</span>
              <input name="title" required minLength={3} className={fieldClass} placeholder="مثلاً تمرین صحیح اسکوات" />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>اسلاگ (اختیاری، انگلیسی)</span>
              <input name="slug" dir="ltr" className={`${fieldClass} text-left`} placeholder="squat-form-guide" />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>دسته *</span>
              <select name="category" defaultValue="movement" className={fieldClass}>
                <option value="movement">حرکت تمرینی</option>
                <option value="injury">آسیب ورزشی</option>
                <option value="tip">نکته‌ی سلامت</option>
                <option value="nutrition">تغذیه</option>
                <option value="equipment">تجهیزات</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className={labelClass}>سطح</span>
              <select name="level" defaultValue="" className={fieldClass}>
                <option value="">همه‌ی سطوح</option>
                <option value="beginner">مبتدی</option>
                <option value="intermediate">متوسط</option>
                <option value="advanced">پیشرفته</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className={labelClass}>توضیح کوتاه</span>
            <textarea name="description" rows={2} className={fieldClass} placeholder="یک یا دو خط خلاصه…" />
          </label>

          <label className="block space-y-1">
            <span className={labelClass}>آدرس تصویر کاور</span>
            <input name="coverUrl" dir="ltr" className={`${fieldClass} text-left`} placeholder="https://…" />
          </label>

          <label className="block space-y-1">
            <span className={labelClass}>متن کامل</span>
            <textarea name="content" rows={5} className={fieldClass} placeholder="توضیح کامل حرکت، اجرا، نکات ایمنی…" />
          </label>

          <label className="block space-y-1">
            <span className={labelClass}>برچسب‌ها (با کاما)</span>
            <input name="tags" className={fieldClass} placeholder="پا، فرم صحیح، مبتدی" />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-[11px] font-bold">
              <input type="checkbox" name="published" defaultChecked className="size-4 accent-[var(--hero-accent)]" />
              همین حالا منتشر شود
            </label>
            <button
              type="submit"
              disabled={pending}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-bold disabled:pointer-events-none disabled:opacity-60"
            >
              {pending ? <IconLoader2 size={14} className="animate-spin" /> : <IconPlus size={14} />}
              {pending ? "در حال ذخیره…" : "انتشار مطلب"}
            </button>
          </div>
        </form>
      )}

      {open === "program" && (
        <form
          onSubmit={submitProgram}
          className="dash-card space-y-3 rounded-2xl p-4 md:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className={labelClass}>عنوان *</span>
              <input name="title" required minLength={3} className={fieldClass} placeholder="مثلاً حجم تمرین ۸ هفته" />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>اسلاگ (اختیاری، انگلیسی)</span>
              <input name="slug" dir="ltr" className={`${fieldClass} text-left`} placeholder="mass-8-weeks" />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>نام مربی (اختیاری)</span>
              <input name="coachName" className={fieldClass} placeholder="آرش محمدی" />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>هدف *</span>
              <select name="goal" defaultValue="fit" className={fieldClass}>
                <option value="lose">کاهش وزن</option>
                <option value="muscle">عضله‌سازی</option>
                <option value="fit">تناسب اندام</option>
                <option value="health">سلامت روزانه</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className={labelClass}>سطح *</span>
              <select name="level" defaultValue="beginner" className={fieldClass}>
                <option value="beginner">مبتدی</option>
                <option value="intermediate">متوسط</option>
                <option value="advanced">پیشرفته</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className={labelClass}>قیمت (تومان) *</span>
              <input name="priceToman" type="number" min={0} step={10000} required defaultValue={0} dir="ltr" className={`${fieldClass} text-left`} />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>مدت (هفته) *</span>
              <input name="durationWeeks" type="number" min={1} max={104} required defaultValue={8} dir="ltr" className={`${fieldClass} text-left`} />
            </label>
            <label className="space-y-1">
              <span className={labelClass}>تعداد جلسه *</span>
              <input name="sessionsCount" type="number" min={1} max={300} required defaultValue={24} dir="ltr" className={`${fieldClass} text-left`} />
            </label>
          </div>

          <label className="block space-y-1">
            <span className={labelClass}>آدرس تصویر کاور</span>
            <input name="coverUrl" dir="ltr" className={`${fieldClass} text-left`} placeholder="https://…" />
          </label>

          <label className="block space-y-1">
            <span className={labelClass}>توضیح</span>
            <textarea name="description" rows={3} className={fieldClass} placeholder="این برنامه برای چه کسی مناسب است؟" />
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
                هنوز روزی اضافه نشده است؛ با «افزودن روز» روزهای هفته و حرکت‌هایشان را وارد کن.
              </p>
            )}

            {days.map((day) => (
              <div
                key={day.key}
                className="space-y-2 rounded-lg bg-[var(--dash-chip-bg)] p-3"
              >
                <div className="grid gap-2 sm:grid-cols-4">
                  <select
                    value={day.label}
                    onChange={(event) =>
                      updateDay(day.key, { label: event.target.value })
                    }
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
                    onChange={(event) =>
                      updateDay(day.key, { focus: event.target.value })
                    }
                    className={fieldClass}
                    placeholder="تمرکز (پا و باسن)"
                    aria-label="تمرکز روز"
                  />
                  <input
                    value={day.duration}
                    onChange={(event) =>
                      updateDay(day.key, { duration: event.target.value })
                    }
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
                      onClick={() => removeDay(day.key)}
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
                        className="grid gap-1.5 sm:grid-cols-[1.6fr_repeat(3,0.7fr)_auto]"
                      >
                        <input
                          value={exercise.name}
                          onChange={(event) =>
                            updateExercise(day.key, exercise.key, {
                              name: event.target.value,
                            })
                          }
                          className={fieldClass}
                          placeholder="نام حرکت"
                          aria-label="نام حرکت"
                        />
                        <input
                          value={exercise.sets}
                          onChange={(event) =>
                            updateExercise(day.key, exercise.key, {
                              sets: event.target.value,
                            })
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
                            updateExercise(day.key, exercise.key, {
                              reps: event.target.value,
                            })
                          }
                          className={fieldClass}
                          placeholder="تکرار"
                          aria-label="تکرار"
                        />
                        <input
                          value={exercise.rest}
                          onChange={(event) =>
                            updateExercise(day.key, exercise.key, {
                              rest: event.target.value,
                            })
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
                          onClick={() => removeExercise(day.key, exercise.key)}
                          aria-label="حذف حرکت"
                          className="dash-muted inline-flex items-center justify-center transition hover:text-red-500"
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addExercise(day.key)}
                      className="dash-muted inline-flex items-center gap-1 text-[10.5px] font-bold transition hover:text-[var(--hero-accent)]"
                    >
                      <IconPlus size={12} /> افزودن حرکت
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-[11px] font-bold">
              <input type="checkbox" name="published" defaultChecked className="size-4 accent-[var(--hero-accent)]" />
              همین حالا در فروشگاه منتشر شود
            </label>
            <button
              type="submit"
              disabled={pending}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-bold disabled:pointer-events-none disabled:opacity-60"
            >
              {pending ? <IconLoader2 size={14} className="animate-spin" /> : <IconPlus size={14} />}
              {pending ? "در حال ذخیره…" : "انتشار برنامه"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
