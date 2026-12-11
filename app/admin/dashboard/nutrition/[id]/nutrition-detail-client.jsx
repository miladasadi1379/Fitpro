"use client";

/** کلاینت ویرایش رژیم: روزها، وعده‌ها، آیتم‌های غذایی و اختصاص به دانشجو. */

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  IconApple,
  IconCheck,
  IconDroplet,
  IconLeaf,
  IconMoonStars,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconSend,
  IconTargetArrow,
  IconTrash,
  IconX,
  IconClock,
  IconFlame,
} from "@tabler/icons-react";
import {
  AdminCover,
  EmptyState,
  Pct,
} from "@/src/components/admin/ui";
import {
  assignDietToStudent,
  createAdminDietPlan,
  createAdminMeal,
  createAdminMealItem,
  deleteAdminDietPlan,
  deleteAdminMeal,
  deleteAdminMealItem,
  updateAdminDietPlan,
  updateAdminMeal,
  updateDietDay,
} from "@/src/lib/admin/actions";
import { uploadAdminImage } from "@/src/lib/admin/upload";
import { faNum } from "@/src/lib/dashboard/date";

const macroStyles = {
  emerald:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  sky:
    "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  amber:
    "bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

function MacroBox({ title, value, color }) {
  return (
    <div
      className={`
        min-w-0 rounded-xl px-2 py-2.5
        text-center sm:px-3 sm:py-3
        ${macroStyles[color]}
      `}
    >
      <span className="block truncate text-[10px] opacity-80 sm:text-xs">
        {title}
      </span>

      <strong className="mt-1 block text-sm font-bold tabular-nums sm:text-base">
        {faNum(Math.round(value))}
        <span className="mr-1 text-[9px] font-medium opacity-70 sm:text-[10px]">
          گرم
        </span>
      </strong>
    </div>
  );
}

const DAY_NAMES = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

const MEAL_IMAGES = {
  breakfast: "/nutrition/breakfast.jpg",
  lunch: "/nutrition/lunch.jpg",
  dinner: "/nutrition/dinner.jpg",
  snack: "/nutrition/snack.jpg",
};

const KIND_LABELS = { cut: "کاهش وزن", bulk: "افزایش وزن", maintain: "تثبیت وزن" };

/** کلاس مشترک فیلدهای فرم تا در چند جا تکرار نشود. */
const fieldClass =
  "h-11 w-full rounded-xl border border-white/70 bg-white/45 px-3 text-sm outline-none backdrop-blur-xl transition placeholder:text-muted-foreground/60 focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-white/5";

/** برچسب کوچک بالای هر فیلد. */
const labelClass = "mb-1.5 block text-xs font-medium text-muted-foreground";

function mealImage(title) {
  const name = title ?? "";
  if (name.includes("صبح")) return MEAL_IMAGES.breakfast;
  if (name.includes("ناهار")) return MEAL_IMAGES.lunch;
  if (name.includes("شام")) return MEAL_IMAGES.dinner;
  return MEAL_IMAGES.snack;
}

const emptyMeal = { title: "", time: "08:00", calories: 400 };
const emptyItem = { name: "", amount: "", calories: 0, protein: 0, carb: 0, fat: 0 };

export function NutritionDetailClient({ data, plan }) {
  const router = useRouter();
  const [dayIndex, setDayIndex] = useState(0);
  const [studentId, setStudentId] = useState(data.students[0]?.id ?? "");
  const [targetDraft, setTargetDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [planForm, setPlanForm] = useState(null);
  const [mealForm, setMealForm] = useState(null);
  const [itemForm, setItemForm] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newPlan, setNewPlan] = useState({ title: "", kind: "maintain", targetCalories: 2000 });
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  const day = plan.days.find((row) => row.dayOfWeek === dayIndex) ?? plan.days[0] ?? null;

  const macros = useMemo(() => {
    const meals = day?.meals ?? [];
    const protein = meals.reduce((sum, meal) => sum + meal.protein, 0);
    const carb = meals.reduce((sum, meal) => sum + meal.carb, 0);
    const fat = meals.reduce((sum, meal) => sum + meal.fat, 0);
    const total = protein * 4 + carb * 4 + fat * 9 || 1;
    return {
      protein: { grams: protein, pct: Math.round(((protein * 4) / total) * 100) },
      carb: { grams: carb, pct: Math.round(((carb * 4) / total) * 100) },
      fat: { grams: fat, pct: Math.round(((fat * 9) / total) * 100) },
    };
  }, [day]);

  const calories = day?.meals.reduce((sum, meal) => sum + meal.calories, 0) ?? 0;
  const target = Number(targetDraft || day?.targetCalories || 0);

  function selectDay(index) {
    setDayIndex(index);
    setTargetDraft("");
    setNoteDraft("");
  }

  function saveDay() {
    if (!day) return;
    startTransition(async () => {
      const result = await updateDietDay({
        dayId: day.id,
        targetCalories: Number(targetDraft || day.targetCalories),
        note: noteDraft || day.note || "",
      });
      if (result.ok) {
        toast.success("روز رژیم ذخیره شد.");
        setTargetDraft("");
        setNoteDraft("");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function assign() {
    startTransition(async () => {
      const result = await assignDietToStudent({
        studentId,
        dietPlanId: plan.id,
      });
      if (result.ok) {
        toast.success("رژیم به دانشجو اختصاص یافت.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function openPlanEdit() {
    setPlanForm({
      title: plan.title,
      kind: plan.kind ?? "maintain",
      nutritionist: plan.nutritionist ?? "",
      targetCalories: plan.targetCalories ?? 2000,
      coverUrl: plan.coverUrl ?? "",
      published: true,
    });
  }

  async function pickCover(event) {
    const file = event.target.files?.[0];
    if (!file || !planForm) return;
    setUploading(true);
    const result = await uploadAdminImage(file, "diets");
    setUploading(false);
    if (result.ok) {
      setPlanForm((current) => (current ? { ...current, coverUrl: result.url } : current));
      toast.success("تصویر آپلود شد؛ برای ثبت، ذخیره کن.");
    } else {
      toast.error(result.error);
    }
  }

  function savePlan(event) {
    event.preventDefault();
    if (!planForm) return;
    startTransition(async () => {
      const result = await updateAdminDietPlan({ id: plan.id, ...planForm });
      if (result.ok) {
        toast.success("برنامه‌ی غذایی ذخیره شد.");
        setPlanForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function removePlan() {
    if (!window.confirm(`رژیم «${plan.title}» و همه‌ی وعده‌هایش حذف شود؟`)) return;
    startTransition(async () => {
      const result = await deleteAdminDietPlan(plan.id);
      if (result.ok) {
        toast.success("رژیم حذف شد.");
        router.push("/admin/dashboard/nutrition");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function createPlan(event) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createAdminDietPlan({
        ...newPlan,
        nutritionist: "",
        coverUrl: "",
      });
      if (result.ok) {
        toast.success("برنامه‌ی غذایی ساخته شد.");
        setCreateOpen(false);
        router.push(`/admin/dashboard/nutrition/${result.id}`);
      } else {
        toast.error(result.error);
      }
    });
  }

  function saveMeal(event) {
    event.preventDefault();
    if (!mealForm) return;
    startTransition(async () => {
      const result = mealForm.id
        ? await updateAdminMeal({
          id: mealForm.id,
          title: mealForm.title,
          time: mealForm.time,
          calories: mealForm.calories,
        })
        : await createAdminMeal({
          dayId: day.id,
          title: mealForm.title,
          time: mealForm.time,
          calories: mealForm.calories,
        });
      if (result.ok) {
        toast.success(mealForm.id ? "وعده ویرایش شد." : "وعده اضافه شد.");
        setMealForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function removeMeal(meal) {
    if (!window.confirm(`وعده «${meal.title}» حذف شود؟`)) return;
    startTransition(async () => {
      const result = await deleteAdminMeal(meal.id);
      if (result.ok) {
        toast.success("وعده حذف شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function addItem(event) {
    event.preventDefault();
    if (!itemForm?.mealId) return;
    startTransition(async () => {
      const { mealId, ...values } = itemForm;
      const result = await createAdminMealItem({ mealId, ...values });
      if (result.ok) {
        toast.success("آیتم اضافه شد.");
        setItemForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function removeItem(item) {
    startTransition(async () => {
      const result = await deleteAdminMealItem(item.id);
      if (result.ok) {
        toast.success("آیتم حذف شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (

    <div
      dir="rtl"
      className="
    relative min-h-screen overflow-hidden rounded-[32px]
    bg-gradient-to-br from-emerald-50 via-slate-50 to-sky-50
    p-3 sm:p-5 lg:p-7
    dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/40
  "
    >
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="
      pointer-events-none absolute -right-32 -top-32
      h-96 w-96 rounded-full bg-emerald-400/20 blur-[100px]
      dark:bg-emerald-500/10
    "
      />
      <div
        aria-hidden="true"
        className="
      pointer-events-none absolute -bottom-36 -left-28
      h-[420px] w-[420px] rounded-full bg-sky-400/20 blur-[110px]
      dark:bg-sky-500/10
      
    "
      />
      <div
        aria-hidden="true"
        className="
      pointer-events-none absolute left-1/2 top-1/3
      h-72 w-72 -translate-x-1/2 rounded-full
      bg-violet-400/10 blur-[100px]
      
    "
      />

      <div className="relative z-10 space-y-5 ">
        {/* Header */}
        <section
          className="
        overflow-hidden rounded-[28px]
        border border-white/70 bg-white/50
        p-4 shadow-[0_24px_70px_-35px_rgba(15,23,42,0.45)]
        backdrop-blur-2xl sm:p-6
        dark:border-white/10 dark:bg-white/[0.05]
      "
        >
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between ">
            <div className="flex min-w-0 items-center gap-4 max-sm:grid max-sm:grid-cols-1">
              {plan.coverUrl ? (
                <div
                  className="
                relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl
                border border-white/70 bg-white/50 shadow-xl
                sm:h-24 sm:w-24 dark:border-white/10
                max-sm:m-auto
              "
                >
                  <AdminCover
                    src={plan.coverUrl}
                    alt={plan.title}
                    sizes="96px"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
              ) : (
                <div
                  className="
                flex h-20 w-20 shrink-0 items-center justify-center
                rounded-3xl border border-white/70
                bg-gradient-to-br from-emerald-400/20 to-sky-400/20
                text-emerald-700 shadow-xl backdrop-blur-xl
                sm:h-24 sm:w-24 dark:border-white/10 dark:text-emerald-300
                max-sm:m-auto

              "
                >
                  <IconApple size={36} stroke={1.5} />
                </div>
              )}

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className="
                  rounded-full border border-emerald-200/70
                  bg-emerald-50/70 px-3 py-1
                  text-xs font-semibold text-emerald-700 backdrop-blur-xl
                  dark:border-emerald-400/20 dark:bg-emerald-500/10
                  dark:text-emerald-300
                  max-sm:text-right
                "
                  >
                    جزئیات رژیم غذایی
                  </span>

                  <span
                    className="
                  rounded-full border border-white/60 bg-white/45
                  px-3 py-1 text-xs text-muted-foreground
                  backdrop-blur-xl dark:border-white/10 dark:bg-white/5
                "
                  >
                    {KIND_LABELS[plan.kind ?? "maintain"]}
                  </span>

                  {plan.published && (
                    <span
                      className="
                    rounded-full bg-sky-500/10 px-3 py-1
                    text-xs font-semibold text-sky-700 dark:text-sky-300
                  "
                    >
                      منتشرشده
                    </span>
                  )}
                </div>

                <h1 className="truncate text-xl font-black tracking-tight text-foreground sm:text-3xl">
                  {plan.title}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:text-sm">
                  <span className="flex items-center gap-1.5">
                    <IconApple size={15} stroke={1.8} />
                    هدف {faNum(plan.targetCalories ?? 0)} کالری
                  </span>

                  <span className="flex items-center gap-1.5">
                    <IconTargetArrow size={15} stroke={1.8} />
                    {plan.nutritionist || "مربی تغذیه"}
                  </span>
                </div>
              </div>
            </div>

            {/* Main actions */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={openPlanEdit}
                className="
              h-10 rounded-xl border-white/70 bg-white/45
              px-4 shadow-sm backdrop-blur-xl
              hover:bg-white/80 dark:border-white/10
              dark:bg-white/5 dark:hover:bg-white/10
            "
              >
                <IconPencil size={16} stroke={1.9} />
                ویرایش
              </Button>

              <Button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="
              h-10 rounded-xl border border-emerald-400/20
              bg-emerald-600 px-4 text-white
              shadow-lg shadow-emerald-600/20
              hover:bg-emerald-700
            "
              >
                <IconPlus size={17} stroke={2.2} />
                برنامه جدید
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={removePlan}
                disabled={pending}
                aria-label="حذف برنامه"
                title="حذف برنامه"
                className="
              h-10 w-10 rounded-xl text-rose-500
              hover:bg-rose-500/10 hover:text-rose-600
            "
              >
                <IconTrash size={17} stroke={1.9} />
              </Button>
            </div>
          </div>
        </section>

        {/* Day navigation */}
        <section
          className="
        rounded-[24px] border border-white/70 bg-white/45
        p-2 shadow-[0_18px_50px_-30px_rgba(15,23,42,0.4)]
        backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04]
      "
        >
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {DAY_NAMES.map((name, index) => {
              const row = plan.days.find((item) => item.dayOfWeek === index);
              const active = index === dayIndex;

              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => selectDay(index)}
                  disabled={!row}
                  className={`
                relative min-w-[112px] flex-1 rounded-[18px]
                 px-3 py-3  transition-all duration-300
                text-center
                ${active
                      ? `
                      border-emerald-400/30 bg-emerald-600
                      text-white shadow-lg shadow-emerald-600/20
                    `
                      : `
                                      border border-forest
 bg-white/30 text-foreground
                      hover:border-white/70 hover:bg-white/65
                      dark:bg-white/[0.03] dark:hover:bg-white/[0.07]
                    `
                    }
                disabled:cursor-not-allowed disabled:opacity-35
              `}
                >
                  <span className="block text-sm font-bold">{name}</span>
                  <span
                    className={`
                  mt-1 block text-[10px]
                  ${active ? "text-white/75" : "text-muted-foreground"}
                `}
                  >
                    {row ? `${faNum(row.targetCalories)} کالری` : "ثبت نشده"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {!day ? (
          <section
            className="
          rounded-[28px] border border-white/70 bg-white/45
          p-8 shadow-xl backdrop-blur-2xl
          dark:border-white/10 dark:bg-white/[0.04]
        "
          >
            <EmptyState
              title="این روز وعده‌ای ندارد"
              text="روز دیگری را انتخاب کنید یا یک وعده جدید اضافه کنید."
            />
          </section>
        ) : (
          <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
            {/* Sidebar */}
            <aside className="space-y-4 xl:sticky xl:top-5">
              {/* Calories */}
              <section
                className="
              overflow-hidden rounded-[28px]
              border border-white/70 bg-white/50
              p-5 shadow-[0_22px_60px_-32px_rgba(15,23,42,0.5)]
              backdrop-blur-2xl
              dark:border-white/10 dark:bg-white/[0.05]
            "
              >
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">خلاصه امروز</p>
                    <h2 className="mt-1 text-base font-bold text-foreground">
                      کالری و درشت‌مغذی‌ها
                    </h2>
                  </div>

                  <span
                    className="
                  flex h-10 w-10 items-center justify-center rounded-2xl
                  bg-orange-500/10 text-orange-600 dark:text-orange-300
                "
                  >
                    <IconFlame size={20} stroke={1.8} />
                  </span>
                </div>

                <div className="flex justify-center">
                  <div
                    className="relative flex h-44 w-44 items-center justify-center rounded-full p-[10px]"
                    style={{
                      background: `conic-gradient(
                    #059669 ${target
                          ? Math.min(
                            100,
                            Math.round((calories / target) * 100)
                          )
                          : 0
                        }%,
                    rgba(16, 185, 129, 0.12) 0
                  )`,
                    }}
                  >
                    <div
                      className="
                    flex h-full w-full flex-col items-center justify-center
                    rounded-full border border-white/70 bg-white/80
                    shadow-inner backdrop-blur-2xl
                    dark:border-white/10 dark:bg-slate-950/80
                  "
                    >
                      <strong className="text-3xl font-black tabular-nums text-foreground">
                        {faNum(calories)}
                      </strong>
                      <span className="mt-1 text-xs text-muted-foreground">
                        کیلوکالری
                      </span>
                      <span className="mt-2 text-[10px] text-emerald-700 dark:text-emerald-300">
                        از {faNum(target)} کالری
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-2">
                  {[
                    {
                      key: "protein",
                      label: "پروتئین",
                      color: "bg-emerald-500",
                      surface: "bg-emerald-500/10",
                    },
                    {
                      key: "carb",
                      label: "کربوهیدرات",
                      color: "bg-sky-500",
                      surface: "bg-sky-500/10",
                    },
                    {
                      key: "fat",
                      label: "چربی",
                      color: "bg-amber-500",
                      surface: "bg-amber-500/10",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="
                    flex items-center gap-3 rounded-2xl
                    border border-white/60 bg-white/35
                    p-3 backdrop-blur-xl
                    dark:border-white/10 dark:bg-white/[0.03]
                  "
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.surface}`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">{item.label}</p>
                        <p className="mt-0.5 text-sm font-bold text-foreground">
                          {faNum(Math.round(macros[item.key].grams))} گرم
                        </p>
                      </div>

                      <span className="text-xs font-bold text-muted-foreground">
                        <Pct value={macros[item.key].pct} />
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Day settings */}
              <section
                className="
              rounded-[24px] border border-white/70 bg-white/45
              p-4 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.4)]
              backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04]
            "
              >
                <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
                  <IconTargetArrow size={17} stroke={1.9} />
                  تنظیمات روز
                </h2>

                <div className="space-y-3">
                  <label className="block">
                    <span className={labelClass}>
                      هدف کالری
                    </span>
                    <input
                      type="number"
                      min="800"
                      max="5000"
                      value={targetDraft || day.targetCalories || ""}
                      onChange={(event) => setTargetDraft(event.target.value)}
                      placeholder="مثلاً ۲۲۰۰"
                      className={fieldClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>
                      یادداشت روز
                    </span>
                    <textarea
                      rows={3}
                      value={noteDraft || day.note || ""}
                      onChange={(event) => setNoteDraft(event.target.value)}
                      placeholder="مثلاً روز تمرین سنگین؛ کربوهیدرات بالاتر"
                      className="
                    w-full resize-none rounded-xl border border-white/70
                    bg-white/45 px-3 py-3 text-sm outline-none
                    backdrop-blur-xl transition
                    placeholder:text-muted-foreground/60
                    focus:border-emerald-500/50
                    focus:ring-4 focus:ring-emerald-500/10
                    dark:border-white/10 dark:bg-white/5
                  "
                    />
                  </label>

                  <Button
                    type="button"
                    onClick={saveDay}
                    disabled={pending || !day}
                    className="
                  h-11 w-full rounded-xl bg-emerald-600
                  text-white shadow-lg shadow-emerald-600/15
                  hover:bg-emerald-700
                "
                  >
                    <IconCheck size={16} stroke={2.2} />
                    {pending ? "در حال ذخیره..." : "ذخیره تنظیمات روز"}
                  </Button>
                </div>
              </section>

              {/* Assignment */}
              <section
                className="
              rounded-[24px] border border-white/70 bg-white/45
              p-4 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.4)]
              backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04]
            "
              >
                <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
                  <IconSend size={17} stroke={1.9} />
                  اختصاص رژیم
                </h2>

                <select
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                  className="
                h-11 w-full rounded-xl border border-white/70
                bg-white/50 px-3 text-sm outline-none
                backdrop-blur-xl transition
                focus:border-emerald-500/50
                focus:ring-4 focus:ring-emerald-500/10
                dark:border-white/10 dark:bg-slate-900
              "
                >
                  {data.students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  onClick={assign}
                  disabled={pending || !studentId}
                  className="
                mt-3 h-11 w-full rounded-xl
                bg-slate-900 text-white shadow-lg
                hover:bg-slate-800
                dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100
              "
                >
                  <IconSend size={16} stroke={1.9} />
                  اختصاص به دانشجو
                </Button>
              </section>

              {/* Tip */}
              <section
                className="
              rounded-[24px] border border-emerald-200/50
              bg-gradient-to-br from-emerald-500/10 to-sky-500/10
              p-4 backdrop-blur-2xl
              dark:border-emerald-400/15
            "
              >
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                  <IconLeaf size={18} stroke={1.9} />
                  <h2 className="text-sm font-bold">توصیه کلیدی</h2>
                </div>

                <p className="mt-3 text-xs leading-6 text-muted-foreground">
                  مصرف آب کافی و خواب منظم به اجرای بهتر برنامه غذایی کمک می‌کند.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="flex items-center gap-1 rounded-full bg-white/50 px-2.5 py-1 text-[11px] dark:bg-white/5">
                    <IconDroplet size={13} />
                    ۸ لیوان آب
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-white/50 px-2.5 py-1 text-[11px] dark:bg-white/5">
                    <IconMoonStars size={13} />
                    ۷ ساعت خواب
                  </span>
                </div>
              </section>
            </aside>

            {/* Meals */}
            <main className="min-w-0 space-y-4">
              <div
                className="
              flex flex-col gap-3 rounded-[24px]
              border border-white/70 bg-white/40
              p-4 backdrop-blur-2xl sm:flex-row
              sm:items-center sm:justify-between
              dark:border-white/10 dark:bg-white/[0.04]
            "
              >
                <div>
                  <p className="text-xs text-muted-foreground">
                    برنامه روز {DAY_NAMES[dayIndex]}
                  </p>
                  <h2 className="mt-1 text-lg font-black text-foreground">
                    وعده‌های غذایی
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="
                  rounded-full border border-white/60 bg-white/45
                  px-3 py-1.5 text-xs font-medium backdrop-blur-xl
                  dark:border-white/10 dark:bg-white/5
                "
                  >
                    {faNum(day.meals.length)} وعده
                  </span>

                  <span
                    className="
                  rounded-full bg-orange-500/10
                  px-3 py-1.5 text-xs font-medium text-orange-700
                  dark:text-orange-300
                "
                  >
                    {faNum(calories)} کالری
                  </span>
                </div>
              </div>

              {day.meals.length === 0 ? (
                <section
                  className="
                rounded-[28px] border-2 border-dashed
                border-emerald-500/20 bg-white/30
                px-6 py-16 text-center backdrop-blur-2xl
                dark:bg-white/[0.03]
              "
                >
                  <span
                    className="
                  mx-auto flex h-16 w-16 items-center justify-center
                  rounded-3xl bg-emerald-500/10 text-emerald-600
                  dark:text-emerald-300
                "
                  >
                    <IconApple size={30} stroke={1.6} />
                  </span>

                  <h3 className="mt-4 text-base font-bold">
                    هنوز وعده‌ای ثبت نشده است
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    اولین وعده غذایی این روز را اضافه کنید.
                  </p>

                  <Button
                    type="button"
                    onClick={() => setMealForm({ ...emptyMeal })}
                    className="mt-5 rounded-xl bg-emerald-600 hover:bg-emerald-700"
                  >
                    <IconPlus size={17} stroke={2.2} />
                    افزودن اولین وعده
                  </Button>
                </section>
              ) : (
                <section className="space-y-4">
                  {day.meals.map((meal) => (
                    <article
                      key={meal.id}
                      className="
                    group relative overflow-hidden rounded-[28px]
                    border border-white/70 bg-white/50
                    shadow-[0_22px_65px_-35px_rgba(15,23,42,0.5)]
                    backdrop-blur-2xl transition-all duration-300
                    hover:-translate-y-0.5 hover:border-white
                    hover:shadow-[0_30px_75px_-38px_rgba(15,23,42,0.55)]
                    dark:border-white/10 dark:bg-white/[0.05]
                    dark:hover:border-white/20
                  "
                    >
                      <div
                        aria-hidden="true"
                        className="
                      pointer-events-none absolute -right-20 -top-20
                      h-52 w-52 rounded-full bg-emerald-400/15
                      blur-3xl transition-opacity duration-300
                      group-hover:opacity-100
                    "
                      />

                      <header className="relative p-4 sm:p-5">
                        <div className="flex items-start gap-3 sm:gap-5">
                          <div
                            className="
                          relative h-20 w-20 shrink-0 overflow-hidden
                          rounded-[22px] border border-white/70
                          bg-white/40 shadow-lg
                          sm:h-28 sm:w-28 dark:border-white/10
                        "
                          >
                            <Image
                              src={mealImage(meal.title)}
                              alt={meal.title}
                              fill
                              sizes="(max-width: 640px) 80px, 112px"
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                  وعده غذایی
                                </p>
                                <h3 className="mt-1 truncate text-base font-black sm:text-xl">
                                  {meal.title}
                                </h3>
                              </div>

                              <div
                                className="
                              flex shrink-0 items-center gap-1 rounded-xl
                              border border-white/60 bg-white/40 p-1
                              backdrop-blur-xl
                              dark:border-white/10 dark:bg-white/5
                            "
                              >
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-lg"
                                  aria-label="ویرایش وعده"
                                  title="ویرایش وعده"
                                  onClick={() =>
                                    setMealForm({
                                      id: meal.id,
                                      title: meal.title,
                                      time: meal.time?.slice(0, 5) ?? "",
                                      calories: meal.calories,
                                    })
                                  }
                                >
                                  <IconPencil size={15} stroke={1.8} />
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="
                                h-8 w-8 rounded-lg text-rose-500
                                hover:bg-rose-500/10 hover:text-rose-600
                              "
                                  aria-label="حذف وعده"
                                  title="حذف وعده"
                                  onClick={() => removeMeal(meal)}
                                >
                                  <IconTrash size={15} stroke={1.8} />
                                </Button>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              <span
                                className="
                              flex items-center gap-1.5 rounded-full
                              border border-white/60 bg-white/45
                              px-2.5 py-1 text-xs backdrop-blur-xl
                              dark:border-white/10 dark:bg-white/5
                            "
                              >
                                <IconClock size={13} />
                                <span dir="ltr">
                                  {meal.time ? meal.time.slice(0, 5) : "—"}
                                </span>
                              </span>

                              <span
                                className="
                              flex items-center gap-1.5 rounded-full
                              bg-orange-500/10 px-2.5 py-1
                              text-xs text-orange-700 dark:text-orange-300
                            "
                              >
                                <IconFlame size={13} />
                                {faNum(meal.calories)} کیلوکالری
                              </span>
                            </div>
                          </div>
                        </div>
                      </header>

                      <div className="relative px-4 pb-4 sm:px-5 sm:pb-5">
                        <Separator className="mb-4 bg-slate-900/5 dark:bg-white/10" />

                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-xs font-bold text-muted-foreground">
                            مواد غذایی
                          </p>
                          <span className="text-[11px] text-muted-foreground">
                            {faNum(meal.items.length)} آیتم
                          </span>
                        </div>

                        {meal.items.length > 0 ? (
                          <ul className="space-y-2">
                            {meal.items.map((item) => (
                              <li
                                key={item.id}
                                className="
                              flex flex-col gap-3 rounded-2xl
                              border border-white/60 bg-white/35
                              p-3 backdrop-blur-xl transition
                              hover:bg-white/65 sm:flex-row sm:items-center
                              dark:border-white/10 dark:bg-white/[0.03]
                              dark:hover:bg-white/[0.06]
                            "
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <span
                                    className="
                                  flex h-10 w-10 shrink-0 items-center
                                  justify-center rounded-xl
                                  bg-gradient-to-br
                                  from-emerald-500/15 to-sky-500/15
                                  text-sm font-black text-emerald-700
                                  dark:text-emerald-300
                                "
                                  >
                                    {item.name?.trim()?.charAt(0) || "•"}
                                  </span>

                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-bold">
                                      {item.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                      {item.amount}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="rounded-lg bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                      پ {faNum(Math.round(item.protein))}
                                    </span>
                                    <span className="rounded-lg bg-sky-500/10 px-2 py-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                                      ک {faNum(Math.round(item.carb))}
                                    </span>
                                    <span className="rounded-lg bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                      چ {faNum(Math.round(item.fat))}
                                    </span>
                                  </div>

                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="
                                  h-8 w-8 shrink-0 rounded-lg
                                  text-muted-foreground
                                  hover:bg-rose-500/10 hover:text-rose-600
                                "
                                    aria-label={`حذف ${item.name}`}
                                    title="حذف آیتم"
                                    onClick={() => removeItem(item)}
                                  >
                                    <IconTrash size={14} stroke={1.8} />
                                  </Button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div
                            className="
                          rounded-2xl border border-dashed border-border/70
                          bg-white/20 px-4 py-7 text-center
                          dark:bg-white/[0.02]
                        "
                          >
                            <p className="text-sm text-muted-foreground">
                              هنوز ماده غذایی ثبت نشده است.
                            </p>
                          </div>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          className="
                        mt-3 h-11 w-full rounded-xl
                        border-white/70 bg-white/35
                        shadow-sm backdrop-blur-xl
                        hover:border-emerald-500/30
                        hover:bg-emerald-500/10
                        hover:text-emerald-700
                        dark:border-white/10 dark:bg-white/5
                        dark:hover:text-emerald-300
                      "
                          onClick={() =>
                            setItemForm({
                              mealId: meal.id,
                              ...emptyItem,
                            })
                          }
                        >
                          <IconPlus size={16} stroke={2.1} />
                          افزودن آیتم غذایی
                        </Button>
                        <div
                          className="
                        mt-4 grid grid-cols-3 gap-2 rounded-2xl
                        border border-white/60 bg-slate-950/[0.025]
                        p-2 backdrop-blur-xl sm:p-3
                        dark:border-white/10 dark:bg-white/[0.03]
                      "
                        >
                          <MacroBox
                            title="پروتئین"
                            value={meal.protein}
                            color="emerald"
                          />
                          <MacroBox
                            title="کربوهیدرات"
                            value={meal.carb}
                            color="sky"
                          />
                          <MacroBox
                            title="چربی"
                            value={meal.fat}
                            color="amber"
                          />
                        </div>


                      </div>
                    </article>
                  ))}
                </section>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => setMealForm({ ...emptyMeal })}
                className="
              h-16 w-full rounded-[24px]
              border-2 border-dashed border-emerald-500/25
              bg-emerald-500/[0.04]
              text-emerald-700 shadow-sm backdrop-blur-xl
              transition-all duration-300
              hover:-translate-y-0.5
              hover:border-emerald-500/50
              hover:bg-emerald-500/10
              dark:text-emerald-300
            "
              >
                <span
                  className="
                flex h-9 w-9 items-center justify-center
                rounded-xl bg-emerald-500/15
              "
                >
                  <IconPlus size={18} stroke={2.2} />
                </span>
                افزودن وعده به این روز
              </Button>
            </main>
          </div>
        )}

        {/* ------------------------------ دیالوگ‌های فرم ------------------------------ */}

        {/* ویرایش مشخصات برنامه */}
        {planForm && (
          <Dialog title="ویرایش برنامه‌ی غذایی" onClose={() => setPlanForm(null)}>
            <form onSubmit={savePlan} className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/70 dark:border-white/10">
                  <AdminCover
                    src={planForm.coverUrl}
                    alt={planForm.title || plan.title}
                    sizes="64px"
                  />
                </div>
                <label className="admin-btn admin-btn-ghost admin-btn-sm cursor-pointer">
                  <IconPhoto size={15} stroke={1.9} />
                  {uploading ? "در حال آپلود…" : "تغییر تصویر"}
                  <input type="file" accept="image/*" onChange={pickCover} hidden />
                </label>
              </div>

              <label className="block">
                <span className={labelClass}>عنوان برنامه</span>
                <input
                  required
                  minLength={3}
                  value={planForm.title}
                  onChange={(event) =>
                    setPlanForm({ ...planForm, title: event.target.value })
                  }
                  className={fieldClass}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>نوع برنامه</span>
                  <select
                    value={planForm.kind}
                    onChange={(event) =>
                      setPlanForm({ ...planForm, kind: event.target.value })
                    }
                    className={fieldClass}
                  >
                    {Object.entries(KIND_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>هدف کالری</span>
                  <input
                    type="number"
                    min="800"
                    max="5000"
                    value={planForm.targetCalories}
                    onChange={(event) =>
                      setPlanForm({
                        ...planForm,
                        targetCalories: Number(event.target.value),
                      })
                    }
                    className={fieldClass}
                  />
                </label>
              </div>

              <label className="block">
                <span className={labelClass}>مربی تغذیه</span>
                <input
                  value={planForm.nutritionist}
                  onChange={(event) =>
                    setPlanForm({ ...planForm, nutritionist: event.target.value })
                  }
                  placeholder="مثلاً سارا محمدی"
                  className={fieldClass}
                />
              </label>

              <Button
                type="submit"
                disabled={pending || uploading}
                className="h-11 w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <IconCheck size={16} stroke={2.2} />
                {pending ? "در حال ذخیره..." : "ذخیره‌ی تغییرات"}
              </Button>
            </form>
          </Dialog>
        )}

        {/* ساخت برنامه‌ی جدید */}
        {createOpen && (
          <Dialog title="برنامه‌ی غذایی جدید" onClose={() => setCreateOpen(false)}>
            <form onSubmit={createPlan} className="space-y-3">
              <label className="block">
                <span className={labelClass}>عنوان برنامه</span>
                <input
                  required
                  minLength={3}
                  value={newPlan.title}
                  onChange={(event) =>
                    setNewPlan({ ...newPlan, title: event.target.value })
                  }
                  placeholder="مثلاً رژیم چربی‌سوزی ۷ روزه"
                  className={fieldClass}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>نوع برنامه</span>
                  <select
                    value={newPlan.kind}
                    onChange={(event) =>
                      setNewPlan({ ...newPlan, kind: event.target.value })
                    }
                    className={fieldClass}
                  >
                    {Object.entries(KIND_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>هدف کالری</span>
                  <input
                    type="number"
                    min="800"
                    max="5000"
                    value={newPlan.targetCalories}
                    onChange={(event) =>
                      setNewPlan({
                        ...newPlan,
                        targetCalories: Number(event.target.value),
                      })
                    }
                    className={fieldClass}
                  />
                </label>
              </div>

              <Button
                type="submit"
                disabled={pending}
                className="h-11 w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <IconPlus size={16} stroke={2.2} />
                {pending ? "در حال ساخت..." : "ساخت برنامه"}
              </Button>
            </form>
          </Dialog>
        )}

        {/* افزودن یا ویرایش وعده */}
        {mealForm && (
          <Dialog
            title={mealForm.id ? "ویرایش وعده" : "وعده‌ی جدید"}
            onClose={() => setMealForm(null)}
          >
            <form onSubmit={saveMeal} className="space-y-3">
              <label className="block">
                <span className={labelClass}>عنوان وعده</span>
                <input
                  required
                  value={mealForm.title}
                  onChange={(event) =>
                    setMealForm({ ...mealForm, title: event.target.value })
                  }
                  placeholder="مثلاً صبحانه"
                  className={fieldClass}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>ساعت</span>
                  <input
                    type="time"
                    value={mealForm.time}
                    onChange={(event) =>
                      setMealForm({ ...mealForm, time: event.target.value })
                    }
                    className={fieldClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>کالری</span>
                  <input
                    type="number"
                    min="0"
                    value={mealForm.calories}
                    onChange={(event) =>
                      setMealForm({
                        ...mealForm,
                        calories: Number(event.target.value),
                      })
                    }
                    className={fieldClass}
                  />
                </label>
              </div>

              <Button
                type="submit"
                disabled={pending || (!mealForm.id && !day)}
                className="h-11 w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <IconCheck size={16} stroke={2.2} />
                {pending ? "در حال ذخیره..." : "ذخیره‌ی وعده"}
              </Button>
            </form>
          </Dialog>
        )}

        {/* افزودن آیتم غذایی */}
        {itemForm && (
          <Dialog title="آیتم غذایی جدید" onClose={() => setItemForm(null)}>
            <form onSubmit={addItem} className="space-y-3">
              <label className="block">
                <span className={labelClass}>نام ماده‌ی غذایی</span>
                <input
                  required
                  value={itemForm.name}
                  onChange={(event) =>
                    setItemForm({ ...itemForm, name: event.target.value })
                  }
                  placeholder="مثلاً سینه‌ی مرغ"
                  className={fieldClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>مقدار</span>
                <input
                  value={itemForm.amount}
                  onChange={(event) =>
                    setItemForm({ ...itemForm, amount: event.target.value })
                  }
                  placeholder="مثلاً ۱۰۰ گرم"
                  className={fieldClass}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "calories", label: "کالری" },
                  { key: "protein", label: "پروتئین (گرم)" },
                  { key: "carb", label: "کربوهیدرات (گرم)" },
                  { key: "fat", label: "چربی (گرم)" },
                ].map((field) => (
                  <label key={field.key} className="block">
                    <span className={labelClass}>{field.label}</span>
                    <input
                      type="number"
                      min="0"
                      value={itemForm[field.key]}
                      onChange={(event) =>
                        setItemForm({
                          ...itemForm,
                          [field.key]: Number(event.target.value),
                        })
                      }
                      className={fieldClass}
                    />
                  </label>
                ))}
              </div>

              <Button
                type="submit"
                disabled={pending}
                className="h-11 w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <IconCheck size={16} stroke={2.2} />
                {pending ? "در حال ذخیره..." : "افزودن آیتم"}
              </Button>
            </form>
          </Dialog>
        )}
      </div>
    </div>
  );
}

/** قاب شیشه‌ای دیالوگ؛ یک‌بار نوشته شده و هر چهار فرم از آن استفاده می‌کنند. */
function Dialog({ title, onClose, children }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-[24px] border border-white/70 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/95">
        <div className="flex items-center justify-between border-b border-slate-900/5 px-4 py-3 dark:border-white/10">
          <h2 className="text-sm font-bold">{title}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg"
            aria-label="بستن"
            onClick={onClose}
          >
            <IconX size={16} stroke={1.9} />
          </Button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
