"use client";

/** پرسشنامه‌ی چندمرحله‌ای: جمع‌آوری هدف، بدن و ساخت برنامه. */

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/src/utils/supabase/client";
import {
  completeOnboarding,
  type OnboardingInput,
} from "@/src/lib/dashboard/actions";
import { flushPendingOnboarding, stashOnboarding } from "./onboarding-storage";
import {
  IconBarbell,
  IconCake,
  IconCalendarWeek,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconFlame,
  IconGenderFemale,
  IconGenderMale,
  IconHeartbeat,
  IconHome,
  IconRefresh,
  IconRuler,
  IconRun,
  IconScale,
  IconSparkles,
  IconStretching,
  IconTrophy,
  IconWalk,
  IconYoga,
} from "@tabler/icons-react";

type Icon = ComponentType<{
  className?: string;
  stroke?: number;
  "aria-hidden"?: boolean;
}>;

type Goal = "lose" | "muscle" | "fit" | "health";
type Activity = "low" | "medium" | "high" | "athlete";
type Place = "home" | "gym" | "both";
type Gender = "male" | "female";

type Answers = {
  goal: Goal | null;
  gender: Gender;
  age: string;
  height: string;
  weight: string;
  activity: Activity | null;
  place: Place | null;
  days: number;
  duration: number;
};

const STEP_COUNT = 4;

const stepTitles = ["هدف", "اطلاعات بدنی", "سطح فعالیت", "شرایط تمرین"];

const goalPlans: Record<
  Goal,
  { title: string; description: string; icon: Icon; hint: string }
> = {
  lose: {
    title: "چربیسوزی هوشمند",
    description:
      "ترکیب تمرین مقاومتی و هوازی برای کاهش چربی با حفظ عضله، همراه با تمرینات شکم و کور.",
    hint: "چربی بسوزان و سبک‌تر شو.",
    icon: IconFlame,
  },
  muscle: {
    title: "حجم و قدرت",
    description:
      "تمرکز روی حرکات چندمفصلی و اضافه‌بار تدریجی برای افزایش حجم و قدرت عضلانی.",
    hint: "حجم و قدرت عضلانی‌ات را بالا ببر.",
    icon: IconBarbell,
  },
  fit: {
    title: "تناسب اندام کامل",
    description: "تعادل بین قدرت، استقامت و انعطاف برای بدنی آماده و سرحال.",
    hint: "قدرت، استقامت و انعطاف متعادل.",
    icon: IconYoga,
  },
  health: {
    title: "حرکت و سلامت روزانه",
    description:
      "حرکات ساده و کم‌فشار برای انرژی روزانه، سلامت قلب و تحرک بیشتر.",
    hint: "فعال‌تر باش و انرژی روزانه‌ات را بیشتر کن.",
    icon: IconHeartbeat,
  },
};

const goals: Goal[] = ["lose", "muscle", "fit", "health"];

const activities: {
  value: Activity;
  title: string;
  description: string;
  icon: Icon;
}[] = [
  {
    value: "low",
    title: "کم‌تحرک",
    description: "بیشتر روزها نشسته‌ام و تمرین منظمی ندارم.",
    icon: IconWalk,
  },
  {
    value: "medium",
    title: "نسبتاً فعال",
    description: "هفته‌ای ۱ تا ۳ بار فعالیت سبک دارم.",
    icon: IconStretching,
  },
  {
    value: "high",
    title: "فعال",
    description: "هفته‌ای ۳ تا ۵ بار تمرین می‌کنم.",
    icon: IconRun,
  },
  {
    value: "athlete",
    title: "ورزشکار",
    description: "تقریباً هر روز تمرین یا مسابقه دارم.",
    icon: IconTrophy,
  },
];

const places: {
  value: Place;
  title: string;
  description: string;
  icon: Icon;
}[] = [
  {
    value: "home",
    title: "خانه",
    description: "با وزن بدن و تجهیزات ساده.",
    icon: IconHome,
  },
  {
    value: "gym",
    title: "باشگاه",
    description: "دسترسی به دستگاه و وزنه.",
    icon: IconBarbell,
  },
  {
    value: "both",
    title: "هر دو",
    description: "ترکیبی از خانه و باشگاه.",
    icon: IconSparkles,
  },
];

const placeLabels: Record<Place, string> = {
  home: "خانگی",
  gym: "باشگاهی",
  both: "ترکیبی",
};

const activityNotes: Record<Activity, string> = {
  low: "شدت شروع سبک است تا بدنت کم‌کم به تمرین عادت کند.",
  medium: "شدت برنامه متوسط است و هر هفته کمی بیشتر می‌شود.",
  high: "شدت برنامه متوسط تا بالا با تمرین‌های متنوع است.",
  athlete: "شدت برنامه بالا و چرخه‌ای است تا آمادگی‌ات حفظ شود.",
};

const weeklySplit: Record<number, string[]> = {
  2: ["فول‌بادی A", "فول‌بادی B"],
  3: ["فول‌بادی A", "بالاتنه", "پایین‌تنه"],
  4: ["بالاتنه", "پایین‌تنه", "بالاتنه", "پایین‌تنه"],
  5: ["سینه و پشت", "پا", "سرشانه و بازو", "فول‌بادی", "شکم و هوازی"],
  6: ["سینه", "پشت", "پا", "سرشانه", "بازو", "فول‌بادی سبک"],
};

const dayOptions = [2, 3, 4, 5, 6];
const durationOptions = [20, 30, 45, 60];

const inputClass =
  "block w-full rounded-lg border border-input bg-background py-2.5 pe-10 ps-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";

const faNumber = (value: number, maximumFractionDigits = 0) =>
  new Intl.NumberFormat("fa-IR", { maximumFractionDigits }).format(value);

function bmiCategory(bmi: number) {
  if (bmi < 18.5) return "کمبود وزن";
  if (bmi < 25) return "وزن نرمال";
  if (bmi < 30) return "اضافه وزن";
  return "چاقی";
}

function OptionCard({
  selected,
  onSelect,
  icon: IconComponent,
  title,
  description,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: Icon;
  title: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`group flex w-full items-start gap-3 rounded-xl border p-4 text-right transition-all duration-200 ${
        selected
          ? "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)] shadow-[0_10px_30px_-22px_var(--hero-accent)]"
          : "border-[var(--line)] bg-[var(--dash-surface)] hover:border-[var(--hero-accent)] hover:bg-[var(--dash-chip-bg)]"
      }`}
    >
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-lg border transition-colors ${
          selected
            ? "border-[var(--hero-accent)] text-[var(--hero-accent)]"
            : "border-[var(--line)] text-[var(--dash-muted)] group-hover:text-[var(--hero-accent)]"
        }`}
      >
        <IconComponent className="size-5" stroke={1.8} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[var(--dash-ink)]">
          {title}
        </span>
        {description && (
          <span className="mt-1 block text-xs  text-[var(--dash-muted)]">
            {description}
          </span>
        )}
      </span>
      {selected && (
        <IconCheck
          className="mt-0.5 size-4 shrink-0 text-[var(--hero-accent)]"
          aria-hidden
        />
      )}
    </button>
  );
}

function Pill({
  selected,
  onClick,
  children,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
  label: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
        selected
          ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
          : "border-[var(--line)] bg-[var(--dash-surface)] text-[var(--dash-ink)] hover:border-[var(--hero-accent)]"
      }`}
    >
      {children}
    </button>
  );
}

function SummaryItem({
  icon: IconComponent,
  label,
  value,
}: {
  icon: Icon;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--dash-surface)] p-3 text-center">
      <IconComponent
        className="mx-auto size-5 text-[var(--hero-accent)]"
        stroke={1.8}
        aria-hidden
      />
      <p className="mt-1.5 text-[11px] text-[var(--dash-muted)]">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-[var(--dash-ink)]">{value}</p>
    </div>
  );
}

/** پرسشنامه‌ی چندمرحله‌ای و ثبت نتیجه در پروفایل. */
export function Questionnaire() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [answers, setAnswers] = useState<Answers>({
    goal: null,
    gender: "male",
    age: "",
    height: "",
    weight: "",
    activity: null,
    place: null,
    days: 3,
    duration: 45,
  });

  const bmi = useMemo(() => {
    const height = Number(answers.height);
    const weight = Number(answers.weight);
    if (height < 100 || height > 250 || weight < 20 || weight > 400) {
      return null;
    }
    return weight / (height / 100) ** 2;
  }, [answers.height, answers.weight]);

  const goalPlan = answers.goal ? goalPlans[answers.goal] : null;
  const durationText =
    answers.duration >= 60
      ? "۶۰+ دقیقه"
      : `${faNumber(answers.duration)} دقیقه`;
  const split = weeklySplit[answers.days] ?? weeklySplit[3];

  function update<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function updateNumeric(key: "age" | "height" | "weight", value: string) {
    update(key, value.replace(/\D/g, "").slice(0, 3));
  }

  function validateStep(current: number): string | null {
    if (current === 0 && !answers.goal) {
      return "برای ادامه یک هدف انتخاب کن.";
    }

    if (current === 1) {
      const age = Number(answers.age);
      const height = Number(answers.height);
      const weight = Number(answers.weight);

      if (!answers.age || age < 12 || age > 90) {
        return "سن را بین ۱۲ تا ۹۰ سال وارد کن.";
      }
      if (!answers.height || height < 120 || height > 220) {
        return "قد را بین ۱۲۰ تا ۲۲۰ سانتی‌متر وارد کن.";
      }
      if (!answers.weight || weight < 30 || weight > 250) {
        return "وزن را بین ۳۰ تا ۲۵۰ کیلوگرم وارد کن.";
      }
    }

    if (current === 2 && !answers.activity) {
      return "سطح فعالیتت را انتخاب کن.";
    }

    if (current === 3 && !answers.place) {
      return "محل تمرین را انتخاب کن.";
    }

    return null;
  }

  function scrollToTop() {
    window.scrollTo({ top: 50, behavior: "smooth" });
  }

  // اگر پاسخ‌های ذخیره‌شده و کاربر وارد شده باشد، در اولین فرصت ذخیره کن
  useEffect(() => {
    void flushPendingOnboarding();
  }, []);

  function buildOnboardingInput(): OnboardingInput | null {
    if (!answers.goal) return null;
    const age = Number(answers.age);
    return {
      goal: answers.goal,
      gender: answers.gender,
      age: answers.age ? age : null,
      heightCm: Number(answers.height) || null,
      weightKg: Number(answers.weight) || null,
      activityLevel: answers.activity,
      place: answers.place,
      weeklyDays: answers.days,
      sessionMinutes: answers.duration,
    };
  }

  async function handleFinish() {
    const input = buildOnboardingInput();
    if (!input) return;

    setSaving(true);
    try {
      // همیشه یک نسخه محلی ذخیره کن (برای حالت ثبت‌نام‌نشده یا خطا)
      stashOnboarding(input);

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const result = await completeOnboarding(input);
        if (result.ok) {
          // اگر پاسخ قبلاً flush شده، پاک کن
          try {
            window.localStorage.removeItem("fitpro-quiz-answers");
          } catch {
            // نادیده گرفتن
          }
          router.push("/dashboard/workouts");
          router.refresh();
          return;
        }
        // ذخیره‌ی سرور شکست خورد؛ حداقل در اولین ورود flush می‌شود
      }

      router.push(user ? "/dashboard/workouts" : "/register");
    } catch {
      router.push("/dashboard/workouts");
    } finally {
      setSaving(false);
    }
  }

  function handleNext() {
    const message = validateStep(step);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setStep((current) => Math.min(current + 1, STEP_COUNT));
    scrollToTop();
  }

  function handleBack() {
    setError(null);
    setStep((current) => Math.max(current - 1, 0));
    scrollToTop();
  }

  const progress = step >= STEP_COUNT ? 100 : ((step + 1) / STEP_COUNT) * 100;

  return (
    <div className="flex flex-col">
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[var(--hero-meta)]">
          <span aria-live="polite">
            {step >= STEP_COUNT
              ? "پیشنهاد برنامه"
              : `قدم ${faNumber(step + 1)} از ${faNumber(STEP_COUNT)}`}
          </span>
          <span>{step >= STEP_COUNT ? "آماده‌ی شروع" : stepTitles[step]}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--line)]">
          <div
            className="h-full rounded-full bg-[var(--hero-accent)] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div key={step} className="animate-in fade-in duration-300">
        {step === 0 && (
          <>
            <h2 className="hero-title text-xl font-extrabold sm:text-2xl">
              هدفت از تمرین چیه؟
            </h2>
            <p className="hero-sub mt-1.5 text-xs  font-light">
              بر اساس هدف تو، نوع تمرین و شدت برنامه مشخص می‌شود.
            </p>
            <div
              role="radiogroup"
              aria-label="هدف تمرین"
              className="mt-6 grid gap-3 sm:grid-cols-2"
            >
              {goals.map((goal) => (
                <OptionCard
                  key={goal}
                  selected={answers.goal === goal}
                  onSelect={() => update("goal", goal)}
                  icon={goalPlans[goal].icon}
                  title={goalPlans[goal].title}
                  description={goalPlans[goal].hint}
                />
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="hero-title text-xl font-extrabold sm:text-2xl">
              یه کم درباره خودت بگو
            </h2>
            <p className="hero-sub mt-1.5 text-sm">
              این اطلاعات برای محاسبه‌ی شاخص توده بدنی و تنظیم برنامه استفاده
              می‌شود.
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
                  جنسیت
                </p>
                <div
                  role="radiogroup"
                  aria-label="جنسیت"
                  className="grid grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={answers.gender === "male"}
                    onClick={() => update("gender", "male")}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                      answers.gender === "male"
                        ? "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)] text-[var(--dash-ink)]"
                        : "border-[var(--line)] bg-[var(--dash-surface)] text-[var(--dash-muted)] hover:border-[var(--hero-accent)]"
                    }`}
                  >
                    <IconGenderMale className="size-4" aria-hidden />
                    آقا
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={answers.gender === "female"}
                    onClick={() => update("gender", "female")}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                      answers.gender === "female"
                        ? "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)] text-[var(--dash-ink)]"
                        : "border-[var(--line)] bg-[var(--dash-surface)] text-[var(--dash-muted)] hover:border-[var(--hero-accent)]"
                    }`}
                  >
                    <IconGenderFemale className="size-4" aria-hidden />
                    خانم
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="age"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--dash-ink)]"
                  >
                    <IconCake className="size-4" aria-hidden /> سن (سال)
                  </label>
                  <input
                    id="age"
                    inputMode="numeric"
                    placeholder="۲۸"
                    value={answers.age}
                    onChange={(event) =>
                      updateNumeric("age", event.target.value)
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="height"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--dash-ink)]"
                  >
                    <IconRuler className="size-4" aria-hidden /> قد (سانتی‌متر)
                  </label>
                  <input
                    id="height"
                    inputMode="numeric"
                    placeholder="۱۷۵"
                    value={answers.height}
                    onChange={(event) =>
                      updateNumeric("height", event.target.value)
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="weight"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--dash-ink)]"
                  >
                    <IconScale className="size-4" aria-hidden /> وزن (کیلوگرم)
                  </label>
                  <input
                    id="weight"
                    inputMode="numeric"
                    placeholder="۷۲"
                    value={answers.weight}
                    onChange={(event) =>
                      updateNumeric("weight", event.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {bmi !== null && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--dash-surface)] px-4 py-3">
                  <span className="flex items-center gap-2 text-xs font-medium text-[var(--dash-muted)]">
                    <IconHeartbeat className="size-4" aria-hidden />
                    شاخص توده بدنی (BMI)
                  </span>
                  <span className="text-sm font-bold text-[var(--dash-ink)]">
                    {faNumber(bmi, 1)}{" "}
                    <span className="text-xs font-medium text-[var(--hero-meta)]">
                      ({bmiCategory(bmi)})
                    </span>
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="hero-title text-xl font-extrabold sm:text-2xl">
              چقدر فعالی؟
            </h2>
            <p className="hero-sub mt-1.5 text-xs">
              با دونستن سطح فعالیتت، حجم تمرین را مناسب شروع می‌کنیم.
            </p>
            <div
              role="radiogroup"
              aria-label="سطح فعالیت"
              className="mt-6 grid gap-3 sm:grid-cols-2"
            >
              {activities.map((activity) => (
                <OptionCard
                  key={activity.value}
                  selected={answers.activity === activity.value}
                  onSelect={() => update("activity", activity.value)}
                  icon={activity.icon}
                  title={activity.title}
                  description={activity.description}
                />
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="hero-title text-xl font-extrabold sm:text-2xl">
              کجا و چطور تمرین می‌کنی؟
            </h2>
            <p className="hero-sub mt-1.5 text-xs">
              این دو سؤال، چیدمان هفته و مدت جلسه‌ها را مشخص می‌کند.
            </p>

            <div className="mt-6 space-y-6">
              <div>
                <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
                  محل تمرین
                </p>
                <div
                  role="radiogroup"
                  aria-label="محل تمرین"
                  className="grid gap-2 sm:grid-cols-3"
                >
                  {places.map((place) => (
                    <OptionCard
                      key={place.value}
                      selected={answers.place === place.value}
                      onSelect={() => update("place", place.value)}
                      icon={place.icon}
                      title={place.title}
                      description={place.description}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
                  چند روز در هفته؟
                </p>
                <div
                  role="radiogroup"
                  aria-label="روزهای تمرین در هفته"
                  className="flex flex-wrap gap-2"
                >
                  {dayOptions.map((days) => (
                    <Pill
                      key={days}
                      selected={answers.days === days}
                      onClick={() => update("days", days)}
                      label={`${faNumber(days)} روز در هفته`}
                    >
                      {`${faNumber(days)} روز`}
                    </Pill>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
                  هر جلسه چقدر وقت داری؟
                </p>
                <div
                  role="radiogroup"
                  aria-label="مدت هر جلسه"
                  className="flex flex-wrap gap-2"
                >
                  {durationOptions.map((duration) => (
                    <Pill
                      key={duration}
                      selected={answers.duration === duration}
                      onClick={() => update("duration", duration)}
                      label={
                        duration >= 60
                          ? "۶۰ دقیقه و بیشتر"
                          : `${faNumber(duration)} دقیقه`
                      }
                    >
                      {duration >= 60
                        ? "۶۰+ دقیقه"
                        : `${faNumber(duration)} دقیقه`}
                    </Pill>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {step >= STEP_COUNT && goalPlan && (
          <>
            <div className="text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--dash-chip-bg)] ring-1 ring-[var(--line)]">
                <IconTrophy
                  className="size-7 text-[var(--hero-accent)]"
                  stroke={1.8}
                  aria-hidden
                />
              </span>
              <h2 className="hero-title mt-4 text-xl font-extrabold sm:text-2xl">
                برنامه‌ی پیشنهادی تو آماده است
              </h2>
              <p className="hero-sub mx-auto mt-2 max-w-md text-xs leading-relaxed">
                {goalPlan.description}
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--dash-surface)] p-5 text-center">
              <span className="hero-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
                <IconSparkles className="size-3.5" aria-hidden />
                پیشنهاد فیت‌پرو
              </span>
              <h3 className="hero-title mt-3 text-xl font-extrabold sm:text-2xl">
                {goalPlan.title}{" "}
                {answers.place ? placeLabels[answers.place] : ""}
              </h3>
              <p className="mt-1 text-xs text-[var(--hero-meta)]">
                {answers.days ? `${faNumber(answers.days)} روز در هفته` : ""} •{" "}
                {durationText}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <SummaryItem
                icon={IconScale}
                label="وزن"
                value={`${faNumber(Number(answers.weight))} کیلو`}
              />
              <SummaryItem
                icon={IconHeartbeat}
                label="BMI"
                value={bmi !== null ? faNumber(bmi, 1) : "—"}
              />
              <SummaryItem
                icon={IconCalendarWeek}
                label="تمرین در هفته"
                value={`${faNumber(answers.days)} روز`}
              />
              <SummaryItem
                icon={IconClock}
                label="هر جلسه"
                value={durationText}
              />
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--line)]">
              <div className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--dash-chip-bg)] px-4 py-2.5 text-xs font-bold text-[var(--dash-ink)]">
                <IconCalendarWeek className="size-4" aria-hidden />
                چیدمان پیشنهادی هفته
              </div>
              <ul className="divide-y divide-[var(--line)]">
                {split.map((title, index) => (
                  <li
                    key={`${title}-${index}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                  >
                    <span className="text-[var(--dash-muted)]">
                      روز {faNumber(index + 1)}
                    </span>
                    <span className="font-medium text-[var(--dash-ink)]">
                      {title}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {answers.activity && (
              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-[var(--hero-meta)]">
                <IconHeartbeat
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden
                />
                {activityNotes[answers.activity]}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleFinish}
                disabled={saving}
                className="btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-60"
              >
                <IconBarbell className="size-5" aria-hidden />
                {saving ? "در حال ذخیره…" : "شروع این برنامه"}
              </button>
              <Link
                href="/register"
                className="btn-soft inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
              >
                ساخت حساب کاربری
              </Link>
            </div>

            <button
              type="button"
              onClick={() => {
                setStep(0);
                setError(null);
                scrollToTop();
              }}
              className="mx-auto mt-4 flex items-center gap-1.5 text-xs text-[var(--dash-muted)] transition-colors hover:text-[var(--hero-accent)]"
            >
              <IconRefresh className="size-4" aria-hidden />
              ویرایش پاسخ‌ها
            </button>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--hero-meta)]">
              این برنامه یک پیشنهاد اولیه است و جای مشاوره‌ی پزشک یا مربی را
              نمی‌گیرد.
            </p>
          </>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {error}
        </p>
      )}

      {step < STEP_COUNT && (
        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className={`btn-soft inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium ${
              step === 0 ? "invisible" : ""
            }`}
          >
            <IconChevronRight className="size-4" aria-hidden />
            قبلی
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            {step === STEP_COUNT - 1 ? "دیدن برنامه" : "بعدی"}
            {step === STEP_COUNT - 1 ? (
              <IconSparkles className="size-4" aria-hidden />
            ) : (
              <IconChevronLeft className="size-4" aria-hidden />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
