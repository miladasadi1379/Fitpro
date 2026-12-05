"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ChangeEvent,
  type ComponentType,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBarbell,
  IconBell,
  IconCalendarEvent,
  IconCamera,
  IconCircleCheck,
  IconClock,
  IconDeviceLaptop,
  IconEye,
  IconEyeOff,
  IconFlame,
  IconHeartbeat,
  IconKey,
  IconLoader2,
  IconLock,
  IconMail,
  IconMapPin,
  IconPhone,
  IconScale,
  IconShieldCheck,
  IconSparkles,
  IconTarget,
  IconUser,
  IconYoga,
} from "@tabler/icons-react";

import {
  changePassword,
  deleteAccount,
  saveBodyGoals,
  saveNotifications,
  saveProfileInfo,
  uploadAvatar,
} from "@/src/lib/dashboard/actions";
import {
  ageFromBirthDate,
  faNum,
  isoToJalali,
} from "@/src/lib/dashboard/date";
import type {
  BodyMeasurementRow,
  NotificationRow,
  ProfileRole,
  ProfileRow,
} from "@/src/lib/dashboard/types";

type Icon = ComponentType<{
  className?: string;
  stroke?: number;
  "aria-hidden"?: boolean;
}>;

type TabId = "profile" | "body" | "security" | "notifications";

type Goal = "lose" | "muscle" | "fit" | "health";
type Activity = "low" | "medium" | "high" | "athlete";

type InfoForm = {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  city: string;
  gender: "male" | "female";
  bio: string;
};

type BodyForm = {
  height: string;
  weight: string;
  targetWeight: string;
  goal: Goal;
  activity: Activity;
  days: number;
};

type NotificationSettings = {
  workout: boolean;
  nutrition: boolean;
  weekly: boolean;
  sms: boolean;
  time: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toLatinDigits = (value: string) =>
  value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));

const fieldClass =
  "block w-full rounded-xl border border-[var(--dash-line)] bg-[var(--dash-surface)] px-3.5 py-2.5 text-sm text-[var(--dash-ink)] placeholder:text-[var(--dash-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--hero-accent)]";

const tabs: { id: TabId; label: string; icon: Icon }[] = [
  { id: "profile", label: "اطلاعات شخصی", icon: IconUser },
  { id: "body", label: "اهداف و بدن", icon: IconTarget },
  { id: "security", label: "امنیت حساب", icon: IconLock },
  { id: "notifications", label: "اعلان‌ها", icon: IconBell },
];

const goalOptions: { value: Goal; label: string; icon: Icon }[] = [
  { value: "lose", label: "کاهش وزن", icon: IconFlame },
  { value: "muscle", label: "عضله‌سازی", icon: IconBarbell },
  { value: "fit", label: "تناسب اندام", icon: IconYoga },
  { value: "health", label: "سلامت روزانه", icon: IconHeartbeat },
];

const activityLabels: Record<Activity, string> = {
  low: "کم‌تحرک",
  medium: "نسبتاً فعال",
  high: "فعال",
  athlete: "ورزشکار",
};

const dayOptions = [2, 3, 4, 5, 6];
const timeOptions = ["18", "19", "20", "21"];

const VALID_TABS: TabId[] = ["profile", "body", "security", "notifications"];

function readHashTab(): TabId {
  if (typeof window === "undefined") return "profile";
  const hash = window.location.hash.replace("#", "");
  return (VALID_TABS as string[]).includes(hash) ? (hash as TabId) : "profile";
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function bmiCategory(bmi: number) {
  if (bmi < 18.5) return "کمبود وزن";
  if (bmi < 25) return "وزن نرمال";
  if (bmi < 30) return "اضافه وزن";
  return "چاقی";
}

function useSaved() {
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function show() {
    setSaved(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2600);
  }

  return { saved, show };
}

function PanelHeader({
  icon: IconComponent,
  title,
  description,
  action,
}: {
  icon: Icon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--dash-line)] pb-4">
      <div className="flex items-start gap-3">
        <span className="dash-chip grid size-10 shrink-0 place-items-center rounded-xl">
          <IconComponent className="size-5" stroke={1.8} aria-hidden />
        </span>
        <div>
          <h3 className="dash-heading text-base font-bold">{title}</h3>
          <p className="dash-muted mt-1 text-xs leading-relaxed">
            {description}
          </p>
        </div>
      </div>
      {action}
    </div>
  );
}

function SaveIndicator({
  saved,
  label = "ذخیره شد",
}: {
  saved: boolean;
  label?: string;
}) {
  if (!saved) return null;
  return (
    <span className="animate-in fade-in inline-flex items-center gap-1.5 rounded-lg bg-[var(--dash-chip-bg)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--dash-ink)]">
      <IconCircleCheck className="size-3.5 text-[var(--hero-accent)]" aria-hidden />
      {label}
    </span>
  );
}

function Field({
  label,
  htmlFor,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-bold text-[var(--dash-ink)]"
      >
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-[11px] font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${checked
        ? "border-[var(--hero-accent)] bg-[var(--hero-accent)]"
        : "border-[var(--dash-line)] bg-[var(--dash-chip-bg)]"
        }`}
    >
      <span
        className={`absolute right-1 top-1/2 size-[18px] -translate-y-1/2 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? "-translate-x-[22px]" : ""
          }`}
      />
    </button>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} htmlFor={id} error={error}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          dir="ltr"
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${fieldClass} pe-11 text-left`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "پنهان کردن رمز" : "نمایش رمز"}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-[var(--dash-muted)] transition-colors hover:text-[var(--dash-ink)]"
        >
          {visible ? (
            <IconEyeOff className="size-4" aria-hidden />
          ) : (
            <IconEye className="size-4" aria-hidden />
          )}
        </button>
      </div>
    </Field>
  );
}

function ProfileHeader({
  profile,
  email,
  weight,
  hideStats = false,
}: {
  profile: ProfileRow | null;
  email: string | null;
  weight: number | null;
  hideStats?: boolean;
}) {
  const router = useRouter();
  const [avatar, setAvatar] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!avatar || !avatar.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(avatar);
  }, [avatar]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const localUrl = URL.createObjectURL(file);
    setAvatar(localUrl);
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const result = await uploadAvatar(formData);

    setUploading(false);

    if (result.ok) {
      setAvatar(result.url);
      toast.success("تصویر پروفایل به‌روز شد.");
      router.refresh();
    } else {
      setAvatar(null);
      toast.error(result.error);
    }
  }

  const name = profile?.full_name?.trim() || email?.split("@")[0] || "کاربر فیت‌پرو";
  const initial = name.trim().charAt(0) || "ف";
  const age = ageFromBirthDate(profile?.birth_date);
  const avatarUrl = avatar ?? profile?.avatar_url ?? null;

  // نشان دادن اطلاعات اصلی

  return (
    <section className="hero-panel fp-glow rounded-2xl p-5 md:p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div
              role="img"
              aria-label="تصویر پروفایل"
              className="grid size-20 place-items-center rounded-full border-2 border-[var(--hero-accent)] bg-white/10 bg-cover bg-center text-2xl font-extrabold"
              style={
                avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : undefined
              }
            >
              {!avatarUrl && initial}
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              aria-label={
                uploading ? "در حال آپلود تصویر" : "تغییر تصویر پروفایل"
              }
              aria-busy={uploading}
              className="absolute -bottom-1 -start-1 grid size-7 place-items-center rounded-full border border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow disabled:opacity-70"
            >
              {uploading ? (
                <IconLoader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <IconCamera className="size-4" aria-hidden />
              )}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              disabled={uploading}
              onChange={handleFile}
            />
          </div>

          <div className="min-w-0">
            <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">
              {name}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] opacity-80 max-sm:grid max-sm:justify-baseline">
              <span className="inline-flex items-center gap-1 Inter">
                <IconMail className="size-3.5" aria-hidden />
                {email ?? "—"}
              </span>
              <span className="inline-flex items-center gap-1" >
                <IconPhone className="size-3.5" aria-hidden />

                {profile?.phone ?? "---"}
              </span>
              <span className="inline-flex items-center gap-1">
                <IconMapPin className="size-3.5" aria-hidden />
                {profile?.city ?? "—"}
              </span>
            </div>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold">
              <IconSparkles className="size-3.5" aria-hidden />
              عضو فیت‌پرو
            </span>
          </div>
        </div>

        {/* ادمین/مربی کارت‌های سن/قد/وزن را نمی‌بیند. */}
        <div
          className={
            hideStats
              ? "hidden"
              : "grid grid-cols-3 gap-2 text-center sm:w-[300px]"
          }
        >
          {[
            { label: "سن", value: age !== null ? `${faNum(age)} سال` : "—" },
            {
              label: "قد",
              value: profile?.height_cm ? `${faNum(profile.height_cm)} سانت` : "—",
            },
            { label: "وزن", value: weight ? `${faNum(weight, 1)} کیلو` : "—" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/15 bg-white/5 px-2 py-2.5"
            >
              <p className="text-[10px] opacity-70">{item.label}</p>
              <p className="mt-1 text-sm font-extrabold">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function StaffInfoCard({
  role,
  email,
  joinedAt,
}: {
  role: Extract<ProfileRole, "admin" | "coach">;
  email: string | null;
  joinedAt: string | null;
}) {
  const isAdmin = role === "admin";
  const rows = [
    { label: "نقش حساب", value: isAdmin ? "ادمین" : "مربی" },
    {
      label: "سطح دسترسی",
      value: isAdmin
        ? "دسترسی کامل: ساخت، ویرایش و حذف پست‌ها و برنامه‌های تخصصی"
        : "انتشار و ویرایش پست‌ها و برنامه‌های تخصصی",
    },
    { label: "ایمیل حساب", value: email ?? "—" },
    { label: "تاریخ عضویت", value: isoToJalali(joinedAt) || "—" },
  ];

  return (
    <section className="dash-card rounded-2xl p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="dash-chip grid size-10 shrink-0 place-items-center rounded-xl">
            <IconShieldCheck className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="dash-heading text-sm font-bold md:text-base">
              اطلاعات مدیریتی
            </h3>
            <p className="dash-muted mt-1 text-[11px] leading-relaxed">
              دسترسی‌های حساب {isAdmin ? "ادمین" : "مربی"} شما در فیت‌پرو.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-[var(--hero-accent)] px-3 py-1 text-[10px] font-bold text-[var(--hero-accent)]">
          {isAdmin ? "ادمین" : "مربی"}
        </span>
      </div>

      <dl className="mt-4 grid gap-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-xl border border-[var(--dash-line)] px-3.5 py-2.5"
          >
            <dt className="dash-muted text-[10px]">{row.label}</dt>
            <dd className="dash-heading mt-1 text-xs font-bold leading-relaxed">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href="/dashboard/workouts"
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
        >
          استودیوی محتوا
          <IconArrowLeft className="size-4" aria-hidden />
        </Link>
        <Link
          href="/fitness"
          className="dash-control inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
        >
          کتابخانه فیتنس
          <IconArrowLeft className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function InfoPanel({ initial }: { initial: InfoForm }) {
  const router = useRouter();
  const [form, setForm] = useState<InfoForm>(initial);
  const [errors, setErrors] = useState<
    Partial<Record<keyof InfoForm, string>>
  >({});
  const { saved, show } = useSaved();
  const [pending, startTransition] = useTransition();

  function update<K extends keyof InfoForm>(key: K, value: InfoForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Partial<Record<keyof InfoForm, string>> = {};

    if (!form.fullName.trim()) {
      next.fullName = "نام و نام خانوادگی را وارد کنید.";
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      next.email = "یک ایمیل معتبر وارد کنید.";
    }
    if (!/^09\d{9}$/.test(toLatinDigits(form.phone))) {
      next.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    startTransition(async () => {
      const result = await saveProfileInfo(form);
      if (result.ok) {
        show();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <section className="dash-card rounded-2xl p-5 md:p-6">
      <PanelHeader
        icon={IconUser}
        title="اطلاعات شخصی"
        description="نام، راه‌های ارتباطی و مشخصات عمومی حساب کاربری."
        action={<SaveIndicator saved={saved} />}
      />

      <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
        <Field
          label="نام و نام خانوادگی"
          htmlFor="fullName"
          error={errors.fullName}
          className="sm:col-span-2"
        >
          <input
            id="fullName"
            value={form.fullName}
            onChange={(event) => update("fullName", event.target.value)}
            className={fieldClass}
            placeholder="مثلاً میلاد اسدی"
          />
        </Field>

        <Field label="ایمیل" htmlFor="email" error={errors.email}>
          <input
            id="email"
            type="email"
            dir="ltr"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            className={`${fieldClass} text-left Inter`}
            placeholder="example@mail.com"
          />
        </Field>

        <Field label="شماره موبایل" htmlFor="phone" error={errors.phone}>
          <input
            id="phone"
            dir="ltr"
            inputMode="tel"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            className={`${fieldClass} text-left`}
            placeholder="09123456789"
          />
        </Field>

        <Field label="تاریخ تولد" htmlFor="birthDate">
          <input
            id="birthDate"
            dir="ltr"
            value={form.birthDate}
            onChange={(event) => update("birthDate", event.target.value)}
            className={`${fieldClass} text-left`}
            placeholder="۱۳۷۸/۰۵/۱۲"
          />
        </Field>

        <Field label="شهر" htmlFor="city">
          <input
            id="city"
            value={form.city}
            onChange={(event) => update("city", event.target.value)}
            className={fieldClass}
            placeholder="تهران"
          />
        </Field>

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-xs font-bold text-[var(--dash-ink)]">
            جنسیت
          </p>
          <div
            role="radiogroup"
            aria-label="جنسیت"
            className="grid max-w-xs grid-cols-2 gap-2"
          >
            {[
              { value: "male" as const, label: "آقا" },
              { value: "female" as const, label: "خانم" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={form.gender === option.value}
                onClick={() => update("gender", option.value)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${form.gender === option.value
                  ? "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)] text-[var(--dash-ink)]"
                  : "dash-control"
                  }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <Field
          label="درباره من"
          htmlFor="bio"
          className="sm:col-span-2"
        >
          <textarea
            id="bio"
            rows={3}
            value={form.bio}
            onChange={(event) => update("bio", event.target.value)}
            className={`${fieldClass} resize-none leading-relaxed`}
            placeholder="یک جمله کوتاه درباره خودت بنویس."
          />
        </Field>

        <div className="flex items-center justify-between gap-3 sm:col-span-2">
          <p className="text-[11px] text-[var(--dash-muted)]">
            این اطلاعات فقط برای شخصی‌سازی برنامه و ارتباط با شما استفاده
            می‌شود.
          </p>
          <button
            type="submit"
            disabled={pending}
            className="btn-primary shrink-0 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {pending ? "در حال ذخیره…" : "ذخیره تغییرات"}
          </button>
        </div>
      </form>
    </section>
  );
}

function BodyPanel({ initial }: { initial: BodyForm }) {
  const router = useRouter();
  const [form, setForm] = useState<BodyForm>(initial);
  const [errors, setErrors] = useState<
    Partial<Record<"height" | "weight" | "targetWeight", string>>
  >({});
  const { saved, show } = useSaved();
  const [pending, startTransition] = useTransition();

  const height = Number(form.height);
  const weight = Number(form.weight);
  const target = Number(form.targetWeight);
  const bmi =
    height >= 100 && height <= 250 && weight >= 20 && weight <= 400
      ? weight / (height / 100) ** 2
      : null;
  const distance =
    weight >= 20 && weight <= 400 && target >= 30 && target <= 250
      ? Math.abs(weight - target)
      : null;

  function setNumeric(
    key: "height" | "weight" | "targetWeight",
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [key]: toLatinDigits(value).replace(/\D/g, "").slice(0, 3),
    }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Partial<Record<"height" | "weight" | "targetWeight", string>> =
      {};

    if (height < 120 || height > 220) {
      next.height = "قد را بین ۱۲۰ تا ۲۲۰ سانتی‌متر وارد کنید.";
    }
    if (weight < 30 || weight > 250) {
      next.weight = "وزن را بین ۳۰ تا ۲۵۰ کیلوگرم وارد کنید.";
    }
    if (target < 30 || target > 250) {
      next.targetWeight = "وزن هدف را بین ۳۰ تا ۲۵۰ کیلوگرم وارد کنید.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    startTransition(async () => {
      const result = await saveBodyGoals(form);
      if (result.ok) {
        show();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <section className="dash-card rounded-2xl p-5 md:p-6">
      <PanelHeader
        icon={IconTarget}
        title="اهداف و مشخصات بدن"
        description="اعداد بدن و هدف تمرینی‌ات را به‌روز نگه دار تا برنامه دقیق‌تر شود."
        action={<SaveIndicator saved={saved} />}
      />

      <form className="mt-5 space-y-5" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-wrap items-center gap-2">
          <span className="dash-chip inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold">
            <IconHeartbeat className="size-4" aria-hidden />
            BMI: {bmi !== null ? `${faNum(bmi, 1)} (${bmiCategory(bmi)})` : "—"}
          </span>
          {distance !== null && (
            <span className="dash-control inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold">
              <IconScale className="size-4 text-[var(--hero-accent)]" aria-hidden />
              {distance === 0
                ? "به وزن هدف رسیده‌ای!"
                : `${faNum(distance, 1)} کیلوگرم تا وزن هدف`}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="قد (سانتی‌متر)" htmlFor="height" error={errors.height}>
            <input
              id="height"
              inputMode="numeric"
              value={form.height}
              onChange={(event) => setNumeric("height", event.target.value)}
              className={fieldClass}
              placeholder="۱۷۵"
            />
          </Field>
          <Field label="وزن فعلی (کیلوگرم)" htmlFor="weight" error={errors.weight}>
            <input
              id="weight"
              inputMode="numeric"
              value={form.weight}
              onChange={(event) => setNumeric("weight", event.target.value)}
              className={fieldClass}
              placeholder="۷۸"
            />
          </Field>
          <Field
            label="وزن هدف (کیلوگرم)"
            htmlFor="targetWeight"
            error={errors.targetWeight}
          >
            <input
              id="targetWeight"
              inputMode="numeric"
              value={form.targetWeight}
              onChange={(event) =>
                setNumeric("targetWeight", event.target.value)
              }
              className={fieldClass}
              placeholder="۷۲"
            />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
            هدف اصلی
          </p>
          <div
            role="radiogroup"
            aria-label="هدف اصلی"
            className="grid gap-2 sm:grid-cols-2"
          >
            {goalOptions.map((option) => {
              const GoalIcon = option.icon;
              const active = form.goal === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      goal: option.value,
                    }))
                  }
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs  transition-colors ${active
                    ? "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)] text-[var(--dash-ink)]"
                    : "dash-control hover:text-[var(--dash-ink)]"
                    }`}
                >
                  <GoalIcon className="size-4" stroke={1.8} aria-hidden />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
              سطح فعالیت
            </p>
            <div
              role="radiogroup"
              aria-label="سطح فعالیت"
              className="flex flex-wrap gap-2"
            >
              {(Object.keys(activityLabels) as Activity[]).map((activity) => (
                <button
                  key={activity}
                  type="button"
                  role="radio"
                  aria-checked={form.activity === activity}
                  onClick={() =>
                    setForm((current) => ({ ...current, activity }))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-[11px]  transition-colors ${form.activity === activity
                    ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                    : "dash-control"
                    }`}
                >
                  {activityLabels[activity]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold text-[var(--dash-ink)]">
              روزهای تمرین در هفته
            </p>
            <div
              role="radiogroup"
              aria-label="روزهای تمرین"
              className="flex flex-wrap gap-2"
            >
              {dayOptions.map((days) => (
                <button
                  key={days}
                  type="button"
                  role="radio"
                  aria-checked={form.days === days}
                  aria-label={`${faNum(days)} روز در هفته`}
                  onClick={() =>
                    setForm((current) => ({ ...current, days }))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-[11px]  transition-colors ${form.days === days
                    ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                    : "dash-control"
                    }`}
                >
                  {faNum(days)} روز
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="btn-primary rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {pending ? "در حال ذخیره…" : "ذخیره اهداف"}
          </button>
        </div>
      </form>
    </section>
  );
}

function SecurityPanel({ email }: { email: string | null }) {
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<{
    current?: string;
    next?: string;
    confirm?: string;
  }>({});
  const passwordSaved = useSaved();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: typeof errors = {};

    if (!passwords.current) {
      next.current = "رمز فعلی را وارد کنید.";
    }
    if (!passwords.next) {
      next.next = "رمز جدید را وارد کنید.";
    } else if (passwords.next.length < 8) {
      next.next = "رمز جدید باید حداقل ۸ کاراکتر باشد.";
    } else if (passwords.next === passwords.current) {
      next.next = "رمز جدید باید با رمز فعلی متفاوت باشد.";
    }
    if (!passwords.confirm) {
      next.confirm = "تکرار رمز جدید را وارد کنید.";
    } else if (passwords.confirm !== passwords.next) {
      next.confirm = "رمز جدید و تکرار آن یکسان نیست.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    startTransition(async () => {
      const result = await changePassword({
        current: passwords.current,
        next: passwords.next,
      });
      if (result.ok) {
        setPasswords({ current: "", next: "", confirm: "" });
        passwordSaved.show();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <section className="dash-card rounded-2xl p-5 md:p-6">
      <PanelHeader
        icon={IconLock}
        title="امنیت حساب"
        description="رمز عبور، ورود دو مرحله‌ای و دستگاه‌های متصل به حساب."
      />

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--dash-line)] p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="dash-heading flex items-center gap-2 text-sm font-bold">
              <IconKey className="size-4 text-[var(--hero-accent)]" aria-hidden />
              تغییر رمز عبور
            </h4>
            <SaveIndicator saved={passwordSaved.saved} label="رمز تغییر کرد" />
          </div>

          <form className="mt-4 space-y-3.5" onSubmit={handleSubmit} noValidate>
            <PasswordField
              id="currentPassword"
              label="رمز فعلی"
              value={passwords.current}
              onChange={(value) => {
                setPasswords((current) => ({ ...current, current: value }));
                setErrors((current) => ({ ...current, current: undefined }));
              }}
              error={errors.current}
              autoComplete="current-password"
            />
            <PasswordField
              id="newPassword"
              label="رمز جدید"
              value={passwords.next}
              onChange={(value) => {
                setPasswords((current) => ({ ...current, next: value }));
                setErrors((current) => ({ ...current, next: undefined }));
              }}
              error={errors.next}
              autoComplete="new-password"
            />
            <PasswordField
              id="confirmPassword"
              label="تکرار رمز جدید"
              value={passwords.confirm}
              onChange={(value) => {
                setPasswords((current) => ({ ...current, confirm: value }));
                setErrors((current) => ({ ...current, confirm: undefined }));
              }}
              error={errors.confirm}
              autoComplete="new-password"
            />

            <div className="flex items-start gap-1.5 rounded-lg bg-[var(--dash-chip-bg)] px-3 py-2 text-[11px] leading-relaxed text-[var(--dash-muted)]">
              <IconAlertTriangle
                className="mt-0.5 size-3.5 shrink-0 text-[var(--hero-accent)]"
                aria-hidden
              />
              از رمزی استفاده کن که در سایت‌های دیگر تکرار نشده باشد.
            </div>

            <button
              type="submit"
              disabled={pending}
              className="btn-primary w-full rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
            >
              {pending ? "در حال تغییر…" : "تغییر رمز"}
            </button>
          </form>

          <p className="dash-muted mt-3 flex items-center gap-1.5 text-[11px] Inter" >
            <IconCalendarEvent className="size-3.5" aria-hidden />
            {email ?? "—"}
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--dash-line)] p-4 md:p-5">
            <div className="flex items-start gap-3">
              <span className="dash-chip grid size-10 shrink-0 place-items-center rounded-xl">
                <IconShieldCheck className="size-5" aria-hidden />
              </span>
              <div>
                <h4 className="dash-heading text-sm font-bold">
                  ورود دو مرحله‌ای
                </h4>
                <p className="dash-muted mt-1 text-[11px] leading-relaxed">
                  به‌زودی با تأیید پیامکی فعال می‌شود.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="dash-control rounded-lg px-2 py-1 text-[10px] font-bold text-[var(--dash-muted)]">
                غیرفعال
              </span>
              <Switch
                checked={false}
                onChange={() => { }}
                label="ورود دو مرحله‌ای"
                disabled
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--dash-line)] p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h4 className="dash-heading text-sm font-bold">
                دستگاه‌های فعال
              </h4>
            </div>

            <div className="mt-3 divide-y divide-[var(--dash-line)]">
              <div className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                <span className="dash-chip grid size-9 shrink-0 place-items-center rounded-lg">
                  <IconDeviceLaptop className="size-4.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--dash-ink)]">
                    این دستگاه
                    <span className="rounded-md bg-[var(--dash-chip-bg)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--hero-accent)]">
                      دستگاه فعلی
                    </span>
                  </p>
                  <p className="dash-muted mt-0.5 text-[10px] Inter">
                    {email ?? "—"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* حذف حساب */}
      <DeleteAccountSection />
    </section>
  );
}

function DeleteAccountSection() {
  const [pending, startTransition] = useTransition();
  const [confirmText, setConfirmText] = useState("");

  function handleDelete() {
    if (confirmText.trim() !== "حذف حساب") {
      toast.error("برای تأیید، عبارت «حذف حساب» را بنویس.");
      return;
    }
    startTransition(async () => {
      const result = await deleteAccount();
      if (!result?.ok) toast.error(result?.error ?? "حذف حساب انجام نشد.");
    });
  }

  return (
    <div className="mt-5 rounded-2xl border border-red-500/40 p-4 md:p-5">
      <h4 className="text-sm font-bold text-red-500">حذف حساب کاربری</h4>
      <p className="dash-muted mt-1.5 text-[11px] leading-relaxed">
        با حذف حساب، همه‌ی اطلاعات، برنامه‌ها، سفارش‌ها و سابقه‌ی فعالیت شما برای
        همیشه پاک می‌شود و قابل بازیابی نیست. برای تأیید عبارت «حذف حساب» را بنویس.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={confirmText}
          onChange={(event) => setConfirmText(event.target.value)}
          placeholder="حذف حساب"
          className="dash-control w-40 rounded-lg px-3 py-2 text-xs"
        />
        <button
          onClick={handleDelete}
          disabled={pending}
          className="rounded-xl border border-red-500/50 px-4 py-2 text-xs font-bold text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-60"
        >
          {pending ? "در حال حذف…" : "حذف کامل حساب"}
        </button>
      </div>
    </div>
  );
}

function NotificationsPanel({ initial }: { initial: NotificationSettings }) {
  const router = useRouter();
  const [settings, setSettings] = useState<NotificationSettings>(initial);
  const { saved, show } = useSaved();
  const [, startTransition] = useTransition();

  function persist(next: NotificationSettings) {
    setSettings(next);
    startTransition(async () => {
      const result = await saveNotifications({
        workout: next.workout,
        nutrition: next.nutrition,
        weekly: next.weekly,
        sms: next.sms,
        time: next.time,
      });
      if (result.ok) {
        show();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function toggle(
    key: "workout" | "nutrition" | "weekly" | "sms",
    value: boolean
  ) {
    persist({ ...settings, [key]: value });
  }

  function pickTime(time: string) {
    persist({ ...settings, time });
  }

  const rows: {
    key: "workout" | "nutrition" | "weekly" | "sms";
    title: string;
    description: string;
  }[] = [
      {
        key: "workout",
        title: "یادآور تمرین",
        description: "هر روز در ساعت انتخابی برای جلسه‌ی تمرین یادت می‌اندازیم.",
      },
      {
        key: "nutrition",
        title: "یادآور تغذیه",
        description: "ثبت وعده‌ها و دریافت نکته‌های تغذیه‌ای روزانه.",
      },
      {
        key: "weekly",
        title: "گزارش هفتگی",
        description: "خلاصه‌ی پیشرفت و آمار هفته، هر شنبه با ایمیل.",
      },
      {
        key: "sms",
        title: "پیامک",
        description: "اعلان‌های مهم مثل تغییر برنامه و یادآوری پرداخت.",
      },
    ];

  return (
    <section className="dash-card rounded-2xl p-5 md:p-6">
      <PanelHeader
        icon={IconBell}
        title="اعلان‌ها"
        description="انتخاب کن چه خبرهایی و از چه راهی به دستت برسد."
        action={<SaveIndicator saved={saved} label="ذخیره شد" />}
      />

      <div className="mt-2 divide-y divide-[var(--dash-line)]">
        {rows.map((row) => (
          <div
            key={row.key}
            className="flex items-start justify-between gap-4 py-4"
          >
            <div>
              <p className="text-sm font-bold text-[var(--dash-ink)]">
                {row.title}
              </p>
              <p className="dash-muted mt-1 text-[11px] leading-relaxed">
                {row.description}
              </p>
            </div>
            <Switch
              checked={settings[row.key]}
              onChange={(value) => toggle(row.key, value)}
              label={row.title}
            />
          </div>
        ))}
      </div>

      <div
        className={`mt-2 rounded-xl border border-[var(--dash-line)] p-4 transition-opacity ${settings.workout ? "" : "pointer-events-none opacity-50"
          }`}
      >
        <p className="flex items-center gap-2 text-xs font-bold text-[var(--dash-ink)]">
          <IconClock className="size-4 text-[var(--hero-accent)]" aria-hidden />
          ساعت یادآور تمرین
        </p>
        <div
          role="radiogroup"
          aria-label="ساعت یادآور تمرین"
          className="mt-2.5 flex flex-wrap gap-2"
        >
          {timeOptions.map((time) => (
            <button
              key={time}
              type="button"
              role="radio"
              aria-checked={settings.time === time}
              disabled={!settings.workout}
              onClick={() => pickTime(time)}
              className={`rounded-full border px-3.5 py-1.5 text-[11px] transition-colors ${settings.time === time
                ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                : "dash-control"
                }`}
            >
              {faNum(Number(time))}:۰۰
            </button>
          ))}
        </div>
      </div>

      <p className="dash-muted mt-4 text-[11px] leading-relaxed">
        تغییرات اعلان‌ها به‌صورت خودکار ذخیره می‌شوند.
      </p>
    </section>
  );
}

export function ProfileClient({
  profile,
  email,
  notifications,
  latestMeasurement,
}: {
  profile: ProfileRow | null;
  email: string | null;
  notifications: NotificationRow | null;
  latestMeasurement: BodyMeasurementRow | null;
}) {
  const [selectedTab, setSelectedTab] = useState<TabId | null>(null);
  const hashTab = useSyncExternalStore(
    subscribeToHash,
    readHashTab,
    () => "profile" as TabId
  );
  // ادمین/مربی تب «اهداف و بدن» را نمی‌بیند؛ اگر با هش #body وارد شد، تب اطلاعات شخصی باز می‌شود.
  const isStaff = profile?.role === "admin" || profile?.role === "coach";
  const requestedTab = selectedTab ?? hashTab;
  const tab: TabId = isStaff && requestedTab === "body" ? "profile" : requestedTab;
  const visibleTabs = isStaff ? tabs.filter((item) => item.id !== "body") : tabs;

  useEffect(() => {
    function handleHashChange() {
      setSelectedTab(null);
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  function selectTab(id: TabId) {
    setSelectedTab(id);
    const url =
      id === "profile"
        ? window.location.pathname
        : `${window.location.pathname}#${id}`;
    window.history.replaceState(null, "", url);
  }

  const info: InfoForm = {
    fullName: profile?.full_name ?? "",
    email: email ?? "",
    phone: profile?.phone ?? "",
    birthDate: isoToJalali(profile?.birth_date),
    city: profile?.city ?? "",
    gender: profile?.gender ?? "male",
    bio: profile?.bio ?? "",
  };

  const currentWeight =
    latestMeasurement?.weight_kg ?? profile?.weight_kg ?? null;

  const body: BodyForm = {
    height: profile?.height_cm ? String(profile.height_cm) : "",
    weight: currentWeight !== null ? String(currentWeight) : "",
    targetWeight: profile?.target_weight_kg
      ? String(profile.target_weight_kg)
      : "",
    goal: profile?.goal ?? "fit",
    activity: profile?.activity_level ?? "medium",
    days: profile?.weekly_days ?? 4,
  };

  const notificationSettings: NotificationSettings = {
    workout: notifications?.workout_reminder ?? true,
    nutrition: notifications?.nutrition_reminder ?? true,
    weekly: notifications?.weekly_report ?? true,
    sms: notifications?.sms ?? false,
    time: String(notifications?.reminder_hour ?? 19),
  };

  const staffRole =
    profile?.role === "admin" || profile?.role === "coach" ? profile.role : null;

  return (
    <>
      <ProfileHeader
        profile={profile}
        email={email}
        weight={currentWeight}
        hideStats={Boolean(staffRole)}
      />

      {staffRole ? (
        <StaffInfoCard
          role={staffRole}
          email={email}
          joinedAt={profile?.created_at ?? null}
        />
      ) : null}

      <div
        role="tablist"
        aria-label="بخش‌های پروفایل"
        className="dash-card flex gap-1.5 overflow-x-auto rounded-2xl p-1.5"
      >
        {visibleTabs.map((item) => {
          const TabIcon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${item.id}`}
              onClick={() => selectTab(item.id)}
              className={`flex min-w-fit flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3
                 py-2.5 text-xs font-bold transition-colors md:text-sm max-sm:grid
                 ${active
                  ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[0_10px_24px_-18px_var(--hero-accent)]"
                  : "dash-muted hover:bg-[var(--dash-chip-bg)] hover:text-[var(--dash-ink)]"
                }`}
            >
              <TabIcon className="size-4 max-sm:m-auto" stroke={1.8} aria-hidden />
              {item.label}
            </button>
          );
        })}
      </div>

      <div
        key={tab}
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="animate-in fade-in duration-200"
      >
        {tab === "profile" && <InfoPanel initial={info} />}
        {tab === "body" && <BodyPanel initial={body} />}
        {tab === "security" && <SecurityPanel email={email} />}
        {tab === "notifications" && (
          <NotificationsPanel initial={notificationSettings} />
        )}
      </div>
    </>
  );
}
