"use client";

/** کلاینت پیشرفت: ثبت وزن، اندازه‌ها و نمودار روند. */
import {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconBarbell,
  IconCalendarEvent,
  IconCheck,
  IconClock,
  IconFlame,
  IconPlus,
  IconScale,
  IconTarget,
  IconTrophy,
} from "@tabler/icons-react";
import {
  addPersonalRecord,
  deleteProgressPhoto,
  generateWeeklyReport,
  saveMeasurement,
  uploadProgressPhoto,
} from "@/src/lib/dashboard/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
/* همه‌ی اعداد با جداکننده‌ی سه‌رقمی و ممیز فارسی از faNum می‌آیند. */
const fa = (value, digits = 0) => faNum(value, digits);
const signed = (value, digits = 0) => {
  const abs = Math.abs(value);
  const body = fa(abs, digits);
  if (value === 0) return fa(0, digits);
  return `${value > 0 ? "+" : "−"}${body}`;
};
const buildPoints = (values) => {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  return values.map((value, index) => ({
    value,
    x: 46 + (index / Math.max(1, values.length - 1)) * 254,
    // محور عمودی: مقدار بیشتر بالاتر (y کوچک‌تر) رسم می‌شود.
    y: 106 - ((value - min) / span) * 68,
  }));
};
const measurementFields = [
  { key: "weight", label: "وزن", hint: "کیلوگرم — اختیاری" },
  { key: "waist", label: "دور کمر", hint: "سانتی‌متر" },
  { key: "chest", label: "دور سینه", hint: "سانتی‌متر" },
  { key: "arm", label: "دور بازو", hint: "سانتی‌متر" },
  { key: "thigh", label: "دور ران", hint: "سانتی‌متر" },
  { key: "hip", label: "دور باسن", hint: "سانتی‌متر" },
];
function daysBetween(startISO, endISO) {
  const start = new Date(`${startISO}T00:00:00Z`).getTime();
  const end = new Date(`${endISO}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - start) / 86_400_000));
}
/* mount شدن بدون setState در effect (سازگار با React Compiler) */
const subscribeNoop = () => () => { };
const readMounted = () => true;
const readServerMounted = () => false;
function useMounted() {
  return useSyncExternalStore(subscribeNoop, readMounted, readServerMounted);
}
const GAUGE_ARC = Math.PI * 42;
/** مسئله‌ی نیم‌دایره‌ای تغییر هر اندازه از ابتدای دوره. */
function DeltaGauge({ item, peak }) {
  const ratio = Math.min(Math.abs(item.delta) / peak, 1);
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <p className="dash-heading text-[11px] font-bold">{item.label}</p>
      <p className="dash-muted text-[10px]">({item.unit})</p>
      <div className="relative mt-2 w-full max-w-[104px]">
        <svg viewBox="0 0 100 58" className="w-full" aria-hidden="true">
          <path
            d="M 8 50 A 42 42 0 0 1 92 50"
            fill="none"
            stroke="var(--dash-chip-bg)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {ratio > 0 ? (
            <path
              d="M 8 50 A 42 42 0 0 1 92 50"
              fill="none"
              stroke="#16a34a"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${ratio * GAUGE_ARC} ${GAUGE_ARC}`}
            />
          ) : null}
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center ltr">
          <p className="dash-heading text-sm font-extrabold leading-none ltr" dir='ltr'>
            {signed(item.delta, 1)}
          </p>
          <p className="dash-muted mt-1 text-[9px]">از ابتدا</p>
        </div>
      </div>
    </div>
  );
}
/** حلقه‌ی درصد هدف روی کارت سبز. */
function GoalRing({ value }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(Math.max(value, 0), 100) / 100) * circumference;
  return (
    <div className="relative shrink-0">
      <svg viewBox="0 0 88 88" className="h-[88px] w-[88px] -rotate-90">
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.24)"
          strokeWidth="7"
        />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="#eafff3"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-base font-extrabold leading-none">
          {fa(value)}٪
        </span>
        <span className="mt-1 text-[9px] opacity-80">از هدف</span>
      </div>
    </div>
  );
}
export function ProgressClient({ data }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const mounted = useMounted();
  const [metricKey, setMetricKey] = useState("weight");
  const [showMeasurement, setShowMeasurement] = useState(false);
  const [openField, setOpenField] = useState("weight");
  const [showRecord, setShowRecord] = useState(false);
  const [measurement, setMeasurement] = useState({
    weight: "",
    waist: "",
    chest: "",
    arm: "",
    thigh: "",
    hip: "",
  });
  const [record, setRecord] = useState({
    exerciseName: "",
    value: "",
    unit: "kg",
  });
  const profile = data.viewer.profile;
  const series = useMemo(() => {
    const pick = (key) =>
      data.measurements
        .filter((item) => item[key] !== null)
        .map((item) => ({ date: item.measured_on, value: item[key] }));
    return {
      weight: pick("weight_kg"),
      waist: pick("waist_cm"),
      chest: pick("chest_cm"),
      arm: pick("arm_cm"),
      thigh: pick("thigh_cm"),
      hip: pick("hip_cm"),
    };
  }, [data.measurements]);
  const metricMeta = {
    weight: { label: "وزن", unit: "کیلوگرم", digits: 1 },
    waist: { label: "دور کمر", unit: "سانتی‌متر", digits: 1 },
    chest: { label: "دور سینه", unit: "سانتی‌متر", digits: 1 },
    arm: { label: "دور بازو", unit: "سانتی‌متر", digits: 1 },
    thigh: { label: "دور ران", unit: "سانتی‌متر", digits: 1 },
    hip: { label: "دور باسن", unit: "سانتی‌متر", digits: 1 },
  };
  const meta = metricMeta[metricKey];
  const all = series[metricKey];
  const sliced = all.slice(Math.max(0, all.length - 8));
  const values = sliced.map((point) => point.value);
  const points = buildPoints(values);
  const linePath = points.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPath = points.length
    ? `M ${points[0].x},106 ${points.map((point) => `L ${point.x},${point.y}`).join(" ")} L ${points[points.length - 1].x},106 Z`
    : "";
  const current = values[values.length - 1] ?? null;
  const weightGoal = profile?.target_weight_kg ?? null;
  const weightStart = series.weight[0]?.value ?? null;
  const weightNow =
    series.weight[series.weight.length - 1]?.value ??
    profile?.weight_kg ??
    null;
  // فاصله‌ی باقی‌مانده تا هدف از وزن فعلی حساب می‌شود، نه از وزن شروع.
  const weightToGoal =
    weightNow !== null && weightGoal !== null
      ? Math.abs(weightNow - weightGoal)
      : null;
  const reachedGoal =
    weightNow !== null && weightGoal !== null
      ? (weightGoal >= (weightStart ?? weightNow)
        ? weightNow >= weightGoal
        : weightNow <= weightGoal)
      : false;
  // درصد از هدف: سهم مسیر پیموده‌شده میان وزن شروع و وزن هدف.
  const goalProgress = (() => {
    if (weightNow === null || weightGoal === null) return 0;
    if (reachedGoal) return 100;
    const start = weightStart ?? weightNow;
    const span = start - weightGoal;
    if (span === 0) return 100;
    const ratio = ((start - weightNow) / span) * 100;
    if (!Number.isFinite(ratio)) return 0;
    return Math.max(0, Math.min(100, Math.round(ratio)));
  })();
  const bodyRows = [
    { key: "waist_cm", label: "دور کمر", unit: "سانتی‌متر" },
    { key: "chest_cm", label: "دور سینه", unit: "سانتی‌متر" },
    { key: "arm_cm", label: "دور بازو", unit: "سانتی‌متر" },
    { key: "thigh_cm", label: "دور ران", unit: "سانتی‌متر" },
    { key: "hip_cm", label: "دور باسن", unit: "سانتی‌متر" },
  ]
    .map((row) => {
      const withValue = data.measurements.filter(
        (item) => item[row.key] !== null,
      );
      if (withValue.length === 0) return null;
      const start = withValue[0][row.key];
      const latest = withValue[withValue.length - 1][row.key];
      return { ...row, start, current: latest };
    })
    .filter((row) => row !== null);
  // گیج تغییر وزن، دور کمر و دور سینه از اولین اندازه‌گیری دوره.
  const gauges = [
    { key: "chest", label: "دور سینه", unit: "سانتی‌متر" },
    { key: "waist", label: "دور کمر", unit: "سانتی‌متر" },
    { key: "weight", label: "وزن", unit: "کیلوگرم" },
  ]
    .map((row) => {
      const list = series[row.key] ?? [];
      const start = list[0]?.value ?? null;
      const now = list[list.length - 1]?.value ?? null;
      return {
        ...row,
        start,
        now,
        delta: start !== null && now !== null ? now - start : null,
      };
    })
    .filter((row) => row.delta !== null);
  const gaugePeak = Math.max(...gauges.map((row) => Math.abs(row.delta)), 1);
  const weekBars = data.weeklyTable;
  const weekPeak = Math.max(...weekBars.map((row) => row.done), 1);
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
  // تاریخ امروز فقط روی کلاینت ساخته می‌شود تا رندر سرور ناپایدار نباشد.
  const todayLabel = useMemo(
    () =>
      mounted
        ? isoToJalali(
          new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Tehran",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date()),
        )
        : "",
    [mounted],
  );
  function submitMeasurement() {
    const hasAnyValue = Object.values(measurement).some(
      (value) => value.trim() && Number.isFinite(Number(value)),
    );
    if (!hasAnyValue) {
      toast.error("حداقل یکی از اندازه‌ها را وارد کن.");
      return;
    }
    startTransition(async () => {
      const result = await saveMeasurement(measurement);
      if (result.ok) {
        toast.success("اندازه‌گیری ثبت شد.");
        setShowMeasurement(false);
        setOpenField("weight");
        setMeasurement({
          weight: "",
          waist: "",
          chest: "",
          arm: "",
          thigh: "",
          hip: "",
        });
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }
  function submitRecord() {
    startTransition(async () => {
      const result = await addPersonalRecord(record);
      if (result.ok) {
        toast.success("رکورد ثبت شد.");
        setShowRecord(false);
        setRecord({ exerciseName: "", value: "", unit: "kg" });
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }
  return (
    <div className="min-w-0 max-w-full space-y-6">
      {/* عنوان صفحه */}
      <section className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl font-extrabold md:text-2xl">
            پیشرفت من
          </h2>
          <p className="dash-muted mt-1.5 text-xs md:text-sm">
            روند وزن، اهداف، رکوردها و گزارش‌های تحلیلی.
          </p>
        </div>
        <div className="flex max-sm:justify-between shrink-0 items-center gap-2 w-full">
          <span className="dash-chip flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold">
            هفته {faNum(weekNo)}
            {totalWeeks ? ` از ${faNum(totalWeeks)}` : ""}
          </span>
          <span className="dash-card flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
            <IconCalendarEvent
              size={18}
              stroke={1.8}
              className="text-[#16a34a]"
            />
            <span className="dash-heading tabular-nums">
              {todayLabel || "—"}
            </span>
          </span>
        </div>
      </section>

      {/* هدف وزن + آمار کلیدی */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="progress-hero fp-glow flex flex-col justify-between gap-5 rounded-3xl p-5 md:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[12px] font-bold">
                <IconTarget size={14} stroke={1.8} />
                هدف فعلی
              </span>
              <h3 className="mt-3 text-lg font-extrabold md:text-xl">
                {weightToGoal !== null
                  ? reachedGoal
                    ? "به وزن هدف رسیدی!"
                    : `${fa(weightToGoal, 1)} کیلوگرم دیگر تا رسیدن به هدف`
                  : "برای دیدن هدف، وزن و وزن هدف را ثبت کن"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed opacity-80">
                {weightNow !== null && weightGoal !== null
                  ? `از ${fa(weightNow, 1)} کیلوگرم به ${fa(weightGoal, 1)} کیلوگرم`
                  : "از تب «اهداف و بدن» در پروفایل، وزن هدف را تعیین کن."}
                {program?.coach_name ? ` — مربی: ${program.coach_name}` : ""}
              </p>
            </div>
            <GoalRing value={goalProgress} />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-[12px] opacity-85">
              <span>
                {weightStart !== null && weightNow !== null
                  ? `${fa(Math.abs(weightStart - weightNow), 1)} کیلوگرم تغییر از شروع`
                  : "داده‌ای برای نمایش نیست"}
              </span>
              <span>{fa(goalProgress)}٪ از هدف</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-[#eafff3] transition-all duration-300"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-center sm:grid-cols-3">
            <div className="rounded-xl border border-white/20 bg-white/10 px-2 py-2.5">
              <p className="text-[12px] opacity-80">وزن شروع</p>
              <p className="mt-1 text-base font-extrabold">
                {weightStart !== null ? fa(weightStart, 1) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-white/30 bg-white/15 px-2 py-2.5">
              <p className="text-[12px] opacity-80">وزن فعلی</p>
              <p className="mt-1 text-base font-extrabold">
                {weightNow !== null ? fa(weightNow, 1) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-2 py-2.5">
              <p className="text-[12px] opacity-80">وزن هدف</p>
              <p className="mt-1 text-base font-extrabold">
                {weightGoal !== null ? fa(weightGoal, 1) : "—"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowMeasurement((value) => !value)}
              className="flex items-center gap-2 rounded-xl bg-[#eafff3] px-4 py-2.5 text-xs font-bold text-[#157a4f] transition-colors hover:bg-white"
            >
              <IconPlus size={16} stroke={2.2} />
              اندازه گیری امروز
            </button>
            <Link
              href="/dashboard/workouts"
              className="rounded-xl border border-white/30 px-4 py-2.5 text-xs font-bold transition-colors hover:bg-white/10"
            >
              گزارش کامل دوره
            </Link>
          </div>
        </div>

        {/* آمار کلیدی */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 lg:gap-4">
          <div className="dash-card flex items-center justify-between gap-2 rounded-2xl p-4">
            <div>
              <p className="dash-muted text-[12px]">تغییر وزن کل(کیلوگرم)</p>
              <p className="dash-heading mt-1 text-lg font-extrabold ltr" >
                {
                  weightStart !== null && weightNow !== null ? (() => {
                    const diff = weightStart - weightNow;
                    const absValue = fa(Math.abs(diff), 1)
                    if (diff < 0) return (<span >{absValue}<span className="text-xs">کم کردی</span></span>);
                    if (diff > 0) return (<span >{absValue}<span className="text-xs">افزایش داشتی </span></span>);
                    return `بدون تغییر`
                  })() : ('---')
                }

              </p>
              <p className="dash-muted text-[12px]">از ابتدای دوره</p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/10 text-[#16a34a] dark:text-[#5ee69a]">
              <IconScale size={22} stroke={1.8} />
            </span>
          </div>
          <div className="dash-card flex items-center justify-between gap-2 rounded-2xl p-4">
            <div>
              <p className="dash-muted text-[12px]">هفته‌های ثبت‌شده</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {faNum(data.stats.weeks)} هفته
              </p>
              <p className="dash-muted text-[12px]">از ابتدا تاکنون</p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/10 text-[#16a34a] dark:text-[#5ee69a]">
              <IconFlame size={22} stroke={1.8} />
            </span>
          </div>
          <div className="dash-card flex items-center justify-between gap-2 rounded-2xl p-4">
            <div>
              <p className="dash-muted text-[12px]">جلسات انجام‌شده</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {faNum(data.stats.sessionsDone)} جلسه
              </p>
              <p className="dash-muted text-[12px]">
                از {faNum(data.stats.sessionsTotal)} جلسه ثبت‌شده
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/10 text-[#16a34a] dark:text-[#5ee69a]">
              <IconBarbell size={22} stroke={1.8} />
            </span>
          </div>
        </div>
      </section>

      {/* ردیف نمودارها: تغییر اندازه‌ها، جلسات هفتگی، روند */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="dash-card min-w-0 rounded-2xl p-4 md:p-5">
          {gauges.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <IconScale size={26} stroke={1.5} className="dash-muted" />
              <p className="dash-heading text-xs font-bold">
                هنوز اندازه‌ای ثبت نشده
              </p>
              <p className="dash-muted text-[11px]">
                با «ثبت اندازه‌گیری» تغییر وزن و دورها اینجا نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                {gauges.map((item) => (
                  <DeltaGauge key={item.key} item={item} peak={gaugePeak} />
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--dash-line)] p-2 text-center sm:grid-cols-3">
                {gauges.map((item) => (
                  <div key={item.key}>
                    <p className="dash-muted text-[10px]">{item.label}</p>
                    <p className="dash-heading mt-1 text-sm font-extrabold">
                      {fa(item.now.toFixed(1).replace('.', ','), 1)}
                    </p>
                    <p className="mt-0.5 text-[10px] font-bold text-[#16a34a]">
                      ▼ {fa(Math.abs(item.delta), 1)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="dash-card min-w-0 rounded-2xl p-4 md:p-5">
          <h3 className="dash-heading text-center text-sm font-bold">
            جلسات هفتگی
            <span className="dash-muted ms-1 text-[11px] font-normal">
              (جلسه)
            </span>
          </h3>
          <div className="mt-4 flex gap-2">
            <div className="flex h-28 shrink-0 flex-col justify-between text-[10px] tabular-nums dash-muted">
              {[weekPeak, Math.round(weekPeak / 2), 0].map((tick) => (
                <span key={tick}>{faNum(tick)}</span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex h-28 items-end justify-between gap-1 border-b border-[var(--dash-line)]">
                {weekBars.map((row) => (
                  <div
                    key={row.start}
                    title={`هفته ${faNum(row.weekNo)}: ${faNum(row.done)} جلسه`}
                    className="flex h-full flex-1 items-end justify-center"
                  >
                    <span
                      className="w-full max-w-[16px] rounded-t"
                      style={{
                        height: `${row.done > 0
                          ? Math.max((row.done / weekPeak) * 100, 6)
                          : 2
                          }%`,
                        backgroundColor:
                          row.done > 0 ? "#16a34a" : "var(--dash-chip-bg)",
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between gap-1">
                {weekBars.map((row) => (
                  <span
                    key={row.start}
                    className="dash-muted flex-1 text-center text-[9px]"
                  >
                    {faNum(row.weekNo)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <p className="dash-muted mt-3 text-center text-[10px]">
            {faNum(weekBars.reduce((sum, row) => sum + row.done, 0))} جلسه در ۸
            هفته‌ی اخیر
          </p>
        </div>

        <div className="dash-card min-w-0 rounded-2xl p-4 md:p-5" dir='ltr'>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="dash-heading text-sm font-bold">
                روند {meta.label}
              </h3>
              <p className="dash-muted mt-0.5 text-[11px]">({meta.unit})</p>
            </div>
            {current !== null ? (
              <span className="dash-chip rounded-lg px-2.5 py-1 text-[12px] font-extrabold">
                {fa(current, meta.digits)}
              </span>
            ) : null}
          </div>

          {points.length > 0 ? (
            <div className="mt-3 overflow-x-auto">
              <div className="min-w-[340px]">
                <svg
                  viewBox="0 0 320 160"
                  className="dash-heading h-auto w-full"
                  role="img"
                  aria-label={`نمودار ${meta.label}`}
                >
                  {[34, 72, 110].map((y) => (
                    <line
                      key={y}
                      x1="40"
                      y1={y}
                      x2="304"
                      y2={y}
                      style={{ stroke: "var(--dash-line)" }}
                      strokeWidth="1"
                      strokeDasharray="3 6"
                    />
                  ))}

                  {/* برچسب‌های محور عمودی */}
                  <text x="2" y="38" fontSize="11" opacity="0.75" style={{ fill: "currentColor" }}>
                    {fa(Math.max(...values), meta.digits)}
                  </text>
                  <text x="2" y="76" fontSize="11" opacity="0.75" style={{ fill: "currentColor" }}>
                    {fa((Math.max(...values) + Math.min(...values)) / 2, meta.digits)}
                  </text>
                  <text x="2" y="114" fontSize="11" opacity="0.75" style={{ fill: "currentColor" }}>
                    {fa(Math.min(...values), meta.digits)}
                  </text>

                  <path d={areaPath} style={{ fill: "var(--dash-chip-bg)" }} />
                  <polyline
                    points={linePath}
                    fill="none"
                    style={{ stroke: "var(--hero-accent)" }}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {points.map((point, index) => {
                    const isLast = index === points.length - 1;
                    return (
                      <g key={`${point.x}-${index}`}>
                        <circle
                          cx={point.x.toFixed(1)}
                          cy={point.y.toFixed(1)}
                          r={isLast ? 6 : 4}
                          style={{ fill: "var(--hero-accent)" }}
                          stroke="white"
                          strokeWidth="1.5"
                        />
                        <text
                          x={point.x}
                          y={point.y - 11}
                          fontSize="11"
                          fontWeight="800"
                          textAnchor="middle"
                          style={{ fill: "currentColor" }}
                        >
                          {fa(point.value, meta.digits)}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-1 flex justify-between gap-0.5">
                  {sliced.map((point) => (
                    <span
                      key={point.date}
                      dir="ltr"
                      className="dash-muted flex-1 text-center text-[10px] font-bold"
                    >
                      {isoToJalali(point.date).slice(5)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center gap-2 py-9 text-center">
              <IconScale size={26} stroke={1.5} className="dash-muted" />
              <p className="dash-heading text-xs font-bold">
                هنوز {meta.label} ثبت نشده
              </p>
              <p className="dash-muted text-[11px]">
                با ثبت اندازه‌گیری، نمودار روند پیشرفت اینجا ساخته می‌شود.
              </p>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-3 text-[11px]">
            <span className="dash-muted flex items-center gap-1">
              <IconClock size={12} stroke={1.8} />
              {data.measurements.length > 0
                ? `آخرین: ${isoToJalali(data.measurements[data.measurements.length - 1].measured_on)}`
                : "بدون اندازه‌گیری"}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/dashboard/progress/export/measurements"
                download
                className="dash-control rounded-lg px-2.5 py-1 font-bold"
              >
                خروجی CSV
              </a>
              <button
                onClick={() => setShowMeasurement(true)}
                className="dash-control rounded-lg px-2.5 py-1 font-bold"
              >
                افزودن اندازه‌گیری
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* خلاصه تغییرات + جدول پیشرفت هفتگی */}
      <section className="grid gap-4 lg:grid-cols-5">
        <div className="dash-card min-w-0 rounded-2xl p-4 md:p-5 lg:col-span-2">
          <h3 className="dash-heading text-sm font-bold">خلاصه تغییرات</h3>
          <p className="dash-muted mt-1 text-[12px]">
            از ابتدا تاکنون در مقایسه با امروز
          </p>
          <div className="mt-2 divide-y divide-[var(--dash-line)]">
            {Object.keys(metricMeta).map((key) => {
              const list = series[key];
              const last = list[list.length - 1]?.value ?? null;
              const start = list[0]?.value ?? null;
              const diff =
                last !== null && start !== null ? last - start : null;
              const isActive = key === metricKey;
              return (
                <button
                  key={key}
                  onClick={() => setMetricKey(key)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-right"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold ${isActive ? "dash-heading" : "dash-muted"}`}
                    >
                      {metricMeta[key].label}
                    </p>
                    <p className="dash-muted mt-0.5 text-[11px]">
                      {start !== null && last !== null
                        ? `از ${fa(start, metricMeta[key].digits)} به ${fa(last, metricMeta[key].digits)} ${metricMeta[key].unit}`
                        : "بدون داده"}
                    </p>
                  </div>
                  <span
                    className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${diff === null
                      ? "dash-muted border border-[var(--dash-line)]"
                      : diff < 0
                        ? "bg-[#16a34a]/10 text-[#15803d] dark:text-[#5ee69a]"
                        : diff > 0
                          ? "bg-[#d97706]/10 text-[#b45309] dark:text-[#fbbf24]"
                          : "dash-chip"
                      }`}
                  >
                    {diff !== null && diff !== 0
                      ? diff < 0
                        ? "▼"
                        : "▲"
                      : null}
                    {diff !== null
                      ? fa(Math.abs(diff), metricMeta[key].digits)
                      : "—"}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl border border-[var(--dash-line)] p-3 text-[12px]">
            <p className="dash-heading flex items-center gap-1.5 font-bold">
              <IconTrophy size={14} stroke={1.8} />
              نکته مربی
            </p>
            <p className="dash-muted mt-1.5 leading-relaxed">
              {program?.coach_note ??
                "مربی هنوز یادداشتی برای این دوره ثبت نکرده است."}
            </p>
          </div>
        </div>

        <div className="dash-card min-w-0 rounded-2xl p-4 md:p-5 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="dash-heading text-sm font-bold">
                جدول پیشرفت هفتگی
              </h3>
              <p className="dash-muted mt-0.5 text-[12px]">
                ۸ هفته‌ی اخیر · هفته‌ی فارسی (شنبه تا جمعه)
              </p>
            </div>
            <span className="dash-chip rounded-lg px-2.5 py-1 text-[11px] font-bold">
              {faNum(weekBars.reduce((sum, row) => sum + row.done, 0))} جلسه
              انجام‌شده
            </span>
          </div>

          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[24rem] border-collapse text-[12px]">
              <thead>
                <tr className="dash-muted border-b border-[var(--dash-line)]">
                  <th className="py-2 text-start font-bold">هفته</th>
                  <th className="py-2 text-center font-bold">دقیقه</th>
                  <th className="py-2 text-center font-bold">جلسات</th>
                  <th className="py-2 text-center font-bold">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {weekBars.map((row) => {
                  const done = row.done;
                  const status =
                    row.total > 0 && done >= row.total
                      ? {
                        label: "کامل",
                        className:
                          "bg-[#16a34a]/10 text-[#15803d] dark:text-[#5ee69a]",
                      }
                      : done > 0
                        ? {
                          label: "در جریان",
                          className:
                            "bg-[#d97706]/10 text-[#b45309] dark:text-[#fbbf24]",
                        }
                        : {
                          label: "بدون تمرین",
                          className: "dash-chip opacity-70",
                        };
                  return (
                    <tr
                      key={row.start}
                      className="border-b border-[var(--dash-line)] last:border-0"
                    >
                      <td className="py-2">
                        <p className="font-bold">هفته {faNum(row.weekNo)}</p>
                        <p
                          className="dash-muted mt-0.5 text-[10px] tabular-nums"
                          dir="ltr"
                        >
                          {isoToJalali(row.start)} — {isoToJalali(row.end)}
                        </p>
                      </td>
                      <td className="py-2 text-center tabular-nums">
                        {faNum(row.minutes)}
                      </td>
                      <td className="py-2 text-center tabular-nums">
                        {faNum(done)} / {faNum(row.total)}
                      </td>
                      <td className="py-2 text-center">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* فرم ثبت اندازه‌گیری */}
      {showMeasurement && (
        <section className="dash-card min-w-0 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="dash-heading text-sm font-bold">
                ثبت اندازه‌گیری
              </h3>
              <p className="dash-muted mt-0.5 text-[12px]">
                تاریخ ثبت: {isoToJalali(data.today)} — روی هر کارت بزن تا مقدارش
                را وارد کنی. پر کردن همه‌ی کارت‌ها لازم نیست.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMeasurement(false)}
              className="dash-control rounded-lg px-3 py-1.5 text-[12px] font-bold"
            >
              بستن
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {measurementFields.map((field) => {
              const isOpen = openField === field.key;
              const raw = measurement[field.key];
              const parsed = raw.trim() ? Number(raw) : null;
              const hasValue = parsed !== null && Number.isFinite(parsed);
              return (
                <div
                  key={field.key}
                  className={`rounded-xl border p-3 transition-colors ${isOpen
                    ? "border-[var(--hero-accent)] bg-[var(--dash-chip-bg)]"
                    : "border-[var(--dash-line)]"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenField(isOpen ? null : field.key)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-2 text-right"
                  >
                    <span>
                      <span className="dash-heading block text-[12px] font-bold">
                        {field.label}
                      </span>
                      <span className="dash-muted block text-[12px]">
                        {field.hint}
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="dash-chip shrink-0 rounded-md px-2 py-0.5 text-[12px] font-bold"
                    >
                      {hasValue ? fa(parsed, 1) : "—"}
                    </span>
                  </button>

                  {isOpen && (
                    <input
                      autoFocus
                      inputMode="decimal"
                      value={raw}
                      onChange={(event) =>
                        setMeasurement((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") submitMeasurement();
                      }}
                      placeholder="عدد را وارد کن"
                      className="dash-control mt-2 w-full rounded-lg px-3 py-2 text-sm font-bold"
                      dir="ltr"
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              onClick={() => setShowMeasurement(false)}
              className="dash-control rounded-lg px-3 py-2 text-xs font-bold"
            >
              انصراف
            </button>
            <button
              onClick={submitMeasurement}
              className="btn-primary rounded-lg px-4 py-2 text-xs font-bold"
            >
              ذخیره
            </button>
          </div>
        </section>
      )}

      {/* اندازه‌های بدن و رکوردها */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="dash-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--dash-line)] pb-3">
            <div>
              <h3 className="dash-heading text-sm font-bold">اندازه‌های بدن</h3>
              <p className="dash-muted mt-0.5 text-[12px]">
                مقایسه با اولین اندازه‌گیری دوره
              </p>
            </div>
            <span className="dash-chip rounded-lg px-2.5 py-1 text-[12px] font-bold">
              {fa(bodyRows.length)} مورد
            </span>
          </div>

          <div className="mt-1 divide-y divide-[var(--dash-line)]">
            {bodyRows.length === 0 ? (
              <p className="dash-muted py-4 text-xs">
                هنوز دورهای بدن ثبت نشده است. با «افزودن اندازه‌گیری» شروع کن.
              </p>
            ) : (
              bodyRows.map((row) => {
                const diff = row.current - row.start;
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="dash-chip flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <IconScale size={16} stroke={1.8} />
                      </span>
                      <div className="min-w-0">
                        <p className="dash-heading text-xs font-bold">
                          {row.label}
                        </p>
                        <p className="dash-muted text-[12px]">
                          شروع {fa(row.start, 1)} · فعلی {fa(row.current, 1)}{" "}
                          {row.unit}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--dash-line)] px-2 py-0.5 text-[12px] font-bold">
                      {signed(diff, 1)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="dash-card min-w-0 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="dash-heading text-sm font-bold">رکوردهای شخصی</h3>
            <IconTrophy size={18} stroke={1.8} className="dash-muted" />
          </div>
          <div className="mt-2 divide-y divide-[var(--dash-line)]">
            {data.records.length === 0 ? (
              <p className="dash-muted py-3 text-xs">
                هنوز رکوردی ثبت نشده است.
              </p>
            ) : (
              data.records.map((item) => (
                <div key={item.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="dash-heading text-xs font-bold">
                      {item.exercise_name}
                    </p>
                    <span className="dash-chip shrink-0 rounded-md px-2 py-0.5 text-[12px] font-bold">
                      {fa(item.value, 1)}{" "}
                      {item.unit === "kg"
                        ? "کیلوگرم"
                        : item.unit === "reps"
                          ? "تکرار"
                          : "ثانیه"}
                    </span>
                  </div>
                  <div className="dash-muted mt-1 flex items-center justify-between text-[12px]">
                    <span>
                      {item.previous_value !== null
                        ? `رکورد قبلی: ${fa(item.previous_value, 1)}`
                        : "اولین رکورد"}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconCalendarEvent size={12} stroke={1.8} />
                      {isoToJalali(item.achieved_on)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {showRecord ? (
            <div className="mt-3 space-y-2">
              <input
                value={record.exerciseName}
                onChange={(event) =>
                  setRecord((current) => ({
                    ...current,
                    exerciseName: event.target.value,
                  }))
                }
                placeholder="نام حرکت"
                className="dash-control w-full rounded-lg px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  value={record.value}
                  onChange={(event) =>
                    setRecord((current) => ({
                      ...current,
                      value: event.target.value,
                    }))
                  }
                  placeholder="مقدار"
                  dir="ltr"
                  inputMode="decimal"
                  className="dash-control w-full rounded-lg px-3 py-2 text-xs"
                />
                <select
                  value={record.unit}
                  onChange={(event) =>
                    setRecord((current) => ({
                      ...current,
                      unit: event.target.value,
                    }))
                  }
                  className="dash-control rounded-lg px-2 py-2 text-xs"
                >
                  <option value="kg">kg</option>
                  <option value="reps">تکرار</option>
                  <option value="sec">ثانیه</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowRecord(false)}
                  className="dash-control rounded-lg px-3 py-1.5 text-[12px] font-bold"
                >
                  انصراف
                </button>
                <button
                  onClick={submitRecord}
                  className="btn-primary rounded-lg px-3 py-1.5 text-[12px] font-bold"
                >
                  ثبت
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowRecord(true)}
              className="dash-control mt-3 w-full rounded-xl px-4 py-2 text-xs font-bold"
            >
              ثبت رکورد جدید
            </button>
          )}
        </div>
      </section>

      {/* گزارش‌های هفتگی */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="dash-heading text-base font-bold">گزارش‌های هفتگی</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/dashboard/progress/export/reports"
                download
                className="dash-control rounded-lg px-3 py-1.5 text-[12px] font-bold"
              >
                خروجی CSV
              </a>
              <button
                onClick={() => {
                  startTransition(async () => {
                    const result = await generateWeeklyReport();
                    if (result.ok) {
                      toast.success("گزارش هفتگی ساخته شد.");
                      router.refresh();
                    } else {
                      toast.error(result.error);
                    }
                  });
                }}
                className="dash-control rounded-lg px-3 py-1.5 text-[12px] font-bold"
              >
                ساخت گزارش هفته‌ی گذشته
              </button>
            </div>
            <span className="dash-muted text-xs">
              {fa(data.reports.length)} گزارش
            </span>
          </div>
        </div>
        <div className="dash-card overflow-hidden rounded-2xl">
          {data.reports.length === 0 ? (
            <p className="dash-muted p-5 text-xs">
              هنوز گزارش هفتگی‌ای منتشر نشده است.
            </p>
          ) : (
            data.reports.map((report, index) => (
              <div
                key={report.id}
                className={`flex flex-wrap items-start justify-between gap-3 p-4 md:p-5 ${index !== data.reports.length - 1 ? "border-b border-[var(--dash-line)]" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <span className="dash-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    <IconCheck size={20} stroke={2.2} />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="dash-heading text-sm font-bold">
                        هفته {faNum(report.week_no)}
                      </p>
                    </div>
                    <p className="dash-muted mt-0.5 text-[12px]">
                      {isoToJalali(report.week_started_on)}
                      {report.weight_kg !== null
                        ? ` · ${fa(report.weight_kg, 1)} کیلوگرم`
                        : ""}
                    </p>
                    {report.note && (
                      <p className="dash-muted mt-1.5 max-w-xl text-[12px] leading-relaxed">
                        {report.note}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  {report.adherence_pct !== null && (
                    <span className="dash-chip rounded-lg px-2.5 py-1 font-bold">
                      {faNum(report.adherence_pct)}٪ پایبندی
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

      {/* عکس‌های پیشرفت */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="dash-heading text-base font-bold">عکس‌های پیشرفت</h3>
          <span className="dash-muted text-xs">
            {fa(data.photos.length)} عکس
          </span>
        </div>
        <ProgressPhotos photos={data.photos} />
      </section>
    </div>
  );
}
function ProgressPhotos({ photos }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);
  async function onPick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadProgressPhoto(formData);
      if (result.ok) {
        toast.success("عکس اضافه شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("آپلود عکس انجام نشد.");
    } finally {
      setUploading(false);
    }
  }
  return (
    <div className="dash-card min-w-0 rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="dash-muted text-xs">مقایسه‌ی تصاویر قبل و بعد</p>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-primary rounded-lg px-3 py-1.5 text-[12px] font-bold disabled:opacity-60"
        >
          {uploading ? "در حال آپلود…" : "افزودن عکس"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={onPick}
        />
      </div>
      {photos.length === 0 ? (
        <p className="dash-muted py-4 text-xs">
          هنوز عکس پیشرفتی ثبت نشده است.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative overflow-hidden rounded-lg border border-[var(--dash-line)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.photo_url}
                alt="عکس پیشرفت"
                className="aspect-square w-full object-cover"
              />
              <button
                onClick={() => {
                  startTransition(async () => {
                    const result = await deleteProgressPhoto(photo.id);
                    if (result.ok) router.refresh();
                    else toast.error(result.error);
                  });
                }}
                className="absolute top-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[12px] text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="حذف عکس"
              >
                حذف
              </button>
              <span className="dash-chip absolute right-1 bottom-1 rounded px-1 text-[8px]">
                {isoToJalali(photo.taken_on)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
