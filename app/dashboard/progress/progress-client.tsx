"use client";

import { useMemo, useRef, useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconBarbell,
  IconBolt,
  IconCalendarEvent,
  IconCheck,
  IconClock,
  IconFlame,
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
import type { ProgressData } from "@/src/lib/dashboard/queries";

type MetricKey = "weight" | "waist" | "chest" | "arm" | "thigh" | "hip";

type SeriesPoint = { date: string; value: number };

const fa = (value: number, digits = 0) =>
  value.toLocaleString("fa-IR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const signed = (value: number, digits = 0) => {
  const abs = Math.abs(value);
  const body = fa(abs, digits);
  if (value === 0) return fa(0, digits);
  return `${value > 0 ? "+" : "−"}${body}`;
};

const buildPoints = (values: number[]) => {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  return values.map((value, index) => ({
    value,
    x: 20 + (index / Math.max(1, values.length - 1)) * 280,
    y: 38 + ((value - min) / span) * 68,
  }));
};

const measurementFields = [
  { key: "weight", label: "وزن", hint: "کیلوگرم — اختیاری" },
  { key: "waist", label: "دور کمر", hint: "سانتی‌متر" },
  { key: "chest", label: "دور سینه", hint: "سانتی‌متر" },
  { key: "arm", label: "دور بازو", hint: "سانتی‌متر" },
  { key: "thigh", label: "دور ران", hint: "سانتی‌متر" },
  { key: "hip", label: "دور باسن", hint: "سانتی‌متر" },
] as const;

type MeasurementKey = (typeof measurementFields)[number]["key"];

function daysBetween(startISO: string, endISO: string) {
  const start = new Date(`${startISO}T00:00:00Z`).getTime();
  const end = new Date(`${endISO}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

export function ProgressClient({ data }: { data: ProgressData }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [metricKey, setMetricKey] = useState<MetricKey>("weight");
  const [rangeId, setRangeId] = useState<"4w" | "6w">("6w");
  const [showMeasurement, setShowMeasurement] = useState(false);
  const [openField, setOpenField] = useState<MeasurementKey | null>("weight");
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
    unit: "kg" as "kg" | "reps" | "sec",
  });

  const profile = data.viewer.profile;

  const series: Record<MetricKey, SeriesPoint[]> = useMemo(() => {
    const pick = (
      key: "weight_kg" | "waist_cm" | "chest_cm" | "arm_cm" | "thigh_cm" | "hip_cm"
    ) =>
      data.measurements
        .filter((item) => item[key] !== null)
        .map((item) => ({ date: item.measured_on, value: item[key] as number }));

    return {
      weight: pick("weight_kg"),
      waist: pick("waist_cm"),
      chest: pick("chest_cm"),
      arm: pick("arm_cm"),
      thigh: pick("thigh_cm"),
      hip: pick("hip_cm"),
    };
  }, [data.measurements]);

  const metricMeta: Record<MetricKey, { label: string; unit: string; digits: number }> = {
    weight: { label: "وزن", unit: "کیلوگرم", digits: 1 },
    waist: { label: "دور کمر", unit: "سانتی‌متر", digits: 1 },
    chest: { label: "دور سینه", unit: "سانتی‌متر", digits: 1 },
    arm: { label: "دور بازو", unit: "سانتی‌متر", digits: 1 },
    thigh: { label: "دور ران", unit: "سانتی‌متر", digits: 1 },
    hip: { label: "دور باسن", unit: "سانتی‌متر", digits: 1 },
  };

  const meta = metricMeta[metricKey];
  const all = series[metricKey];
  const count = rangeId === "4w" ? 4 : 6;
  const sliced = all.slice(Math.max(0, all.length - count));

  const values = sliced.map((point) => point.value);
  const points = buildPoints(values);
  const linePath = points.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPath = points.length
    ? `M ${points[0].x},106 ${points.map((point) => `L ${point.x},${point.y}`).join(" ")} L ${points[points.length - 1].x},106 Z`
    : "";

  const current = values[values.length - 1] ?? null;
  const first = values[0] ?? null;
  const change = current !== null && first !== null ? current - first : 0;

  const weightNow =
    series.weight[series.weight.length - 1]?.value ?? profile?.weight_kg ?? null;
  const weightStart = series.weight[0]?.value ?? null;
  const weightGoal = profile?.target_weight_kg ?? null;

  const goalProgress =
    weightStart !== null && weightNow !== null && weightGoal !== null && weightStart !== weightGoal
      ? Math.max(
          0,
          Math.min(100, Math.round(((weightStart - weightNow) / (weightStart - weightGoal)) * 100))
        )
      : 0;

  const bodyRows = [
    { key: "waist_cm", label: "دور کمر", unit: "سانتی‌متر" },
    { key: "chest_cm", label: "دور سینه", unit: "سانتی‌متر" },
    { key: "arm_cm", label: "دور بازو", unit: "سانتی‌متر" },
    { key: "thigh_cm", label: "دور ران", unit: "سانتی‌متر" },
    { key: "hip_cm", label: "دور باسن", unit: "سانتی‌متر" },
  ]
    .map((row) => {
      const withValue = data.measurements.filter(
        (item) => item[row.key as "waist_cm"] !== null
      );
      if (withValue.length === 0) return null;
      const start = withValue[0][row.key as "waist_cm"] as number;
      const latest = withValue[withValue.length - 1][row.key as "waist_cm"] as number;
      return { ...row, start, current: latest };
    })
    .filter((row): row is { key: string; label: string; unit: string; start: number; current: number } => row !== null);

  const program = data.activeProgram;
  const weekNo = program ? Math.floor(daysBetween(program.started_on, data.today) / 7) + 1 : 0;
  const totalWeeks = program?.ends_on
    ? Math.max(1, Math.ceil(daysBetween(program.started_on, program.ends_on) / 7))
    : null;

  function submitMeasurement() {
    const hasAnyValue = Object.values(measurement).some(
      (value) => value.trim() && Number.isFinite(Number(value))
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
        setMeasurement({ weight: "", waist: "", chest: "", arm: "", thigh: "", hip: "" });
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
    <>
      {/* عنوان صفحه */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl md:text-2xl font-extrabold">
            پیشرفت من
          </h2>
          <p className="dash-muted text-xs md:text-sm mt-1.5">
            روند وزن، اندازه‌های بدن، رکوردها و گزارش‌های هفتگی
          </p>
        </div>
        <div className="dash-chip flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
          <IconCalendarEvent size={18} stroke={1.8} />
          <span>
            هفته {faNum(weekNo)}
            {totalWeeks ? ` از ${faNum(totalWeeks)} دوره` : ""}
          </span>
        </div>
      </section>

      {/* خلاصه هدف */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="hero-panel fp-glow rounded-2xl p-5 md:p-6 lg:col-span-2 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold">
                <IconTarget size={14} stroke={1.8} />
                هدف فعلی
              </span>
              <h3 className="mt-3 text-lg md:text-xl font-extrabold">
                {weightStart !== null && weightGoal !== null
                  ? `${fa(Math.abs(weightStart - weightGoal), 1)} کیلوگرم تا وزن هدف`
                  : "برای دیدن هدف، وزن و وزن هدف را ثبت کن"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                {weightStart !== null && weightGoal !== null
                  ? `از ${fa(weightStart, 1)} کیلوگرم به ${fa(weightGoal, 1)} کیلوگرم`
                  : "از تب «اهداف و بدن» در پروفایل، وزن هدف را تعیین کن."}
                {program?.coach_name ? ` — مربی: ${program.coach_name}` : ""}
              </p>
            </div>
            <div className="dash-chip rounded-xl px-3 py-2 text-center shrink-0">
              <p className="text-lg font-extrabold leading-none">{fa(goalProgress)}٪</p>
              <p className="mt-1 text-[10px] opacity-70">از هدف</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] opacity-75 mb-2">
              <span>
                {weightStart !== null && weightNow !== null
                  ? `${fa(Math.abs(weightStart - weightNow), 1)} کیلوگرم تغییر از شروع`
                  : "داده‌ای برای نمایش نیست"}
              </span>
              <span>
                {weightNow !== null && weightGoal !== null
                  ? `${fa(Math.abs(weightNow - weightGoal), 1)} کیلوگرم تا هدف`
                  : "—"}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[var(--hero-accent)] transition-all duration-300"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/15 bg-white/5 px-2 py-2">
              <p className="text-[10px] opacity-70">وزن شروع</p>
              <p className="mt-1 text-sm font-extrabold">
                {weightStart !== null ? fa(weightStart, 1) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-white/25 bg-white/10 px-2 py-2">
              <p className="text-[10px] opacity-70">وزن فعلی</p>
              <p className="mt-1 text-sm font-extrabold">
                {weightNow !== null ? fa(weightNow, 1) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-2 py-2">
              <p className="text-[10px] opacity-70">وزن هدف</p>
              <p className="mt-1 text-sm font-extrabold">
                {weightGoal !== null ? fa(weightGoal, 1) : "—"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowMeasurement((value) => !value)}
              className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              <IconScale size={16} stroke={2} />
              ثبت اندازه‌گیری
            </button>
            <Link
              href="/dashboard/workouts"
              className="rounded-xl border border-white/25 px-4 py-2.5 text-xs font-bold transition-colors hover:bg-white/10"
            >
              گزارش کامل دوره
            </Link>
          </div>
        </div>

        {/* آمار کلیدی */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="dash-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="dash-muted text-[11px]">تغییر وزن کل</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {weightStart !== null && weightNow !== null
                  ? signed(weightNow - weightStart, 1)
                  : "—"}
              </p>
              <p className="dash-muted text-[10px]">کیلوگرم از شروع</p>
            </div>
            <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
              <IconScale size={22} stroke={1.8} />
            </div>
          </div>
          <div className="dash-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="dash-muted text-[11px]">هفته‌های ثبت‌شده</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {faNum(data.stats.weeks)} هفته
              </p>
              <p className="dash-muted text-[10px]">گزارش هفتگی</p>
            </div>
            <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
              <IconFlame size={22} stroke={1.8} />
            </div>
          </div>
          <div className="dash-card rounded-2xl p-4 flex items-center justify-between col-span-2 lg:col-span-1">
            <div>
              <p className="dash-muted text-[11px]">جلسات انجام‌شده</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {faNum(data.stats.sessionsDone)} جلسه
              </p>
              <p className="dash-muted text-[10px]">
                از {faNum(data.stats.sessionsTotal)} جلسه ثبت‌شده
              </p>
            </div>
            <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
              <IconBarbell size={22} stroke={1.8} />
            </div>
          </div>
        </div>
      </section>

      {/* جدول پیشرفت هفتگی — از جلسات تمرینی ذخیره‌شده در دیتابیس */}
      <section className="dash-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-line)] pb-3">
          <div>
            <h3 className="dash-heading text-sm font-bold">جدول پیشرفت هفتگی</h3>
            <p className="dash-muted mt-0.5 text-[11px]">
              ۸ هفته‌ی اخیر · هفته‌ی فارسی (شنبه تا جمعه)
            </p>
          </div>
          <span className="dash-chip rounded-lg px-2.5 py-1 text-[10px] font-bold">
            {faNum(data.weeklyTable.reduce((sum, row) => sum + row.done, 0))} جلسه انجام‌شده
          </span>
        </div>

        <div className="mt-1 overflow-x-auto">
          <table className="w-full min-w-[26rem] border-collapse text-[11px]">
            <thead>
              <tr className="dash-muted border-b border-[var(--dash-line)]">
                <th className="py-2 text-start font-bold">هفته</th>
                <th className="py-2 text-start font-bold">بازه</th>
                <th className="py-2 text-center font-bold">جلسات</th>
                <th className="py-2 text-center font-bold">دقیقه</th>
                <th className="py-2 text-center font-bold">کالری</th>
              </tr>
            </thead>
            <tbody>
              {data.weeklyTable.map((row) => (
                <tr
                  key={row.start}
                  className="border-b border-[var(--dash-line)] last:border-0"
                >
                  <td className="py-1.5 font-bold">هفته {faNum(row.weekNo)}</td>
                  <td className="py-1.5" dir="ltr">
                    {isoToJalali(row.start)} — {isoToJalali(row.end)}
                  </td>
                  <td className="py-1.5 text-center">
                    {faNum(row.done)} / {faNum(row.total)}
                  </td>
                  <td className="py-1.5 text-center">{faNum(row.minutes)}</td>
                  <td className="py-1.5 text-center">{faNum(row.calories)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* فرم ثبت اندازه‌گیری */}
      {showMeasurement && (
        <section className="dash-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="dash-heading text-sm font-bold">ثبت اندازه‌گیری</h3>
              <p className="dash-muted mt-0.5 text-[11px]">
                تاریخ ثبت: {isoToJalali(data.today)} — روی هر کارت بزن تا مقدارش را وارد کنی. پر کردن همه‌ی کارت‌ها لازم نیست.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMeasurement(false)}
              className="dash-control rounded-lg px-3 py-1.5 text-[11px] font-bold"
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
                  className={`rounded-xl border p-3 transition-colors ${
                    isOpen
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
                      <span className="dash-heading block text-[11px] font-bold">
                        {field.label}
                      </span>
                      <span className="dash-muted block text-[10px]">{field.hint}</span>
                    </span>
                    <span
                      dir="ltr"
                      className="dash-chip shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold"
                    >
                      {hasValue ? fa(parsed as number, 1) : "—"}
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

      {/* نمودار روند */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="dash-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="dash-heading text-base font-bold">
                روند {meta.label}
              </h3>
              <p className="dash-muted mt-1 text-[11px]">
                {first !== null && current !== null
                  ? `${fa(first, meta.digits)} به ${fa(current, meta.digits)} ${meta.unit} · ${signed(change, meta.digits)} ${meta.unit}`
                  : "داده‌ای برای نمایش نیست"}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "4w" as const, label: "۴ اندازه‌گیری" },
                { id: "6w" as const, label: "۶ اندازه‌گیری" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setRangeId(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    rangeId === item.id
                      ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                      : "dash-control"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 border-b border-[var(--dash-line)] pb-4">
            {(Object.keys(metricMeta) as MetricKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setMetricKey(key)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  metricKey === key ? "dash-chip" : "dash-muted"
                }`}
              >
                {metricMeta[key].label}
              </button>
            ))}
          </div>

          {points.length > 0 ? (
            <div className="mt-5">
              <svg
                viewBox="0 0 320 152"
                className="dash-heading h-auto w-full"
                role="img"
                aria-label={`نمودار ${meta.label}`}
              >
                {[38, 72, 106].map((y) => (
                  <line
                    key={y}
                    x1="8"
                    y1={y}
                    x2="312"
                    y2={y}
                    style={{ stroke: "var(--dash-line)" }}
                    strokeWidth="1"
                    strokeDasharray="3 6"
                  />
                ))}
                <path d={areaPath} style={{ fill: "var(--dash-chip-bg)" }} />
                <polyline
                  points={linePath}
                  fill="none"
                  style={{ stroke: "var(--hero-accent)" }}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x="10" y="34" fontSize="7" opacity="0.6" style={{ fill: "currentColor" }}>
                  {fa(Math.max(...values), meta.digits)}
                </text>
                <text x="10" y="118" fontSize="7" opacity="0.6" style={{ fill: "currentColor" }}>
                  {fa(Math.min(...values), meta.digits)}
                </text>
                {points.map((point, index) => (
                  <g key={index}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={index === points.length - 1 ? 4.5 : 3}
                      style={{ fill: "var(--hero-accent)" }}
                    />
                    <text
                      x={point.x}
                      y={point.y - 8}
                      fontSize="7.5"
                      fontWeight="700"
                      textAnchor="middle"
                      style={{ fill: "currentColor" }}
                    >
                      {fa(point.value, meta.digits)}
                    </text>
                  </g>
                ))}
              </svg>
              <div className="mt-2 flex snap-x gap-1.5 overflow-x-auto pb-1">
                {sliced.map((point) => (
                  <span
                    key={point.date}
                    className="dash-muted flex shrink-0 snap-start flex-col items-center gap-0.5 rounded-lg border border-[var(--dash-line)] px-2 py-1 text-[10px]"
                  >
                    <span dir="ltr" className="font-bold">
                      {isoToJalali(point.date)}
                    </span>
                    <span className="dash-heading text-[11px] font-extrabold">
                      {fa(point.value, meta.digits)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center gap-2 py-10 text-center">
              <IconScale size={28} stroke={1.5} className="dash-muted" />
              <p className="dash-heading text-sm font-bold">
                هنوز {meta.label} ثبت نشده
              </p>
              <p className="dash-muted text-xs">
                با ثبت اندازه‌گیری، نمودار روند پیشرفت اینجا ساخته می‌شود.
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-4 text-[11px]">
            <span className="dash-muted flex items-center gap-1.5">
              <IconClock size={14} stroke={1.8} />
              {data.measurements.length > 0
                ? `آخرین اندازه‌گیری: ${isoToJalali(data.measurements[data.measurements.length - 1].measured_on)}`
                : "بدون اندازه‌گیری"}
            </span>
            <div className="flex items-center gap-2">
              <a href="/dashboard/progress/export/measurements" download className="dash-control rounded-lg px-3 py-1.5 font-bold">
                خروجی CSV
              </a>
              <button
                onClick={() => setShowMeasurement(true)}
                className="dash-control rounded-lg px-3 py-1.5 font-bold"
              >
                افزودن اندازه‌گیری
              </button>
            </div>
          </div>
        </div>

        {/* خلاصه تغییرات */}
        <div className="dash-card rounded-2xl p-5">
          <h3 className="dash-heading text-sm font-bold">خلاصه تغییرات</h3>
          <p className="dash-muted mt-1 text-[11px]">از ابتدای دوره تا امروز</p>
          <div className="mt-3 divide-y divide-[var(--dash-line)]">
            {(Object.keys(metricMeta) as MetricKey[]).map((key) => {
              const list = series[key];
              const last = list[list.length - 1]?.value ?? null;
              const start = list[0]?.value ?? null;
              const diff = last !== null && start !== null ? last - start : null;
              const isActive = key === metricKey;
              return (
                <button
                  key={key}
                  onClick={() => setMetricKey(key)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-right"
                >
                  <div>
                    <p className={`text-xs font-bold ${isActive ? "dash-heading" : "dash-muted"}`}>
                      {metricMeta[key].label}
                    </p>
                    <p className="dash-muted mt-0.5 text-[10px]">
                      {start !== null && last !== null
                        ? `از ${fa(start, metricMeta[key].digits)} به ${fa(last, metricMeta[key].digits)} ${metricMeta[key].unit}`
                        : "بدون داده"}
                    </p>
                  </div>
                  <span className="dash-chip flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold shrink-0">
                    <IconBolt size={12} stroke={2} />
                    {diff !== null ? signed(diff, metricMeta[key].digits) : "—"}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl border border-[var(--dash-line)] p-3 text-[11px]">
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
      </section>

      {/* اندازه‌های بدن و رکوردها */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="dash-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--dash-line)] pb-3">
            <div>
              <h3 className="dash-heading text-sm font-bold">اندازه‌های بدن</h3>
              <p className="dash-muted mt-0.5 text-[11px]">
                مقایسه با اولین اندازه‌گیری دوره
              </p>
            </div>
            <span className="dash-chip rounded-lg px-2.5 py-1 text-[10px] font-bold">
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
                  <div key={row.key} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="dash-chip flex h-8 w-8 items-center justify-center rounded-lg shrink-0">
                        <IconScale size={16} stroke={1.8} />
                      </span>
                      <div>
                        <p className="dash-heading text-xs font-bold">{row.label}</p>
                        <p className="dash-muted text-[10px]">
                          شروع {fa(row.start, 1)} · فعلی {fa(row.current, 1)} {row.unit}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-md border border-[var(--dash-line)] px-2 py-0.5 text-[10px] font-bold shrink-0">
                      {signed(diff, 1)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="dash-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="dash-heading text-sm font-bold">رکوردهای شخصی</h3>
            <IconTrophy size={18} stroke={1.8} className="dash-muted" />
          </div>
          <div className="mt-2 divide-y divide-[var(--dash-line)]">
            {data.records.length === 0 ? (
              <p className="dash-muted py-3 text-xs">هنوز رکوردی ثبت نشده است.</p>
            ) : (
              data.records.map((item) => (
                <div key={item.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="dash-heading text-xs font-bold">{item.exercise_name}</p>
                    <span className="dash-chip rounded-md px-2 py-0.5 text-[10px] font-bold shrink-0">
                      {fa(item.value, 1)} {item.unit === "kg" ? "کیلوگرم" : item.unit === "reps" ? "تکرار" : "ثانیه"}
                    </span>
                  </div>
                  <div className="dash-muted mt-1 flex items-center justify-between text-[10px]">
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
                  setRecord((current) => ({ ...current, exerciseName: event.target.value }))
                }
                placeholder="نام حرکت"
                className="dash-control w-full rounded-lg px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  value={record.value}
                  onChange={(event) =>
                    setRecord((current) => ({ ...current, value: event.target.value }))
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
                      unit: event.target.value as "kg" | "reps" | "sec",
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
                  className="dash-control rounded-lg px-3 py-1.5 text-[11px] font-bold"
                >
                  انصراف
                </button>
                <button
                  onClick={submitRecord}
                  className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-bold"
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
        <div className="mb-3 flex items-center justify-between">
          <h3 className="dash-heading text-base font-bold">گزارش‌های هفتگی</h3>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <a href="/dashboard/progress/export/reports" download className="dash-control rounded-lg px-3 py-1.5 text-[11px] font-bold">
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
                className="dash-control rounded-lg px-3 py-1.5 text-[11px] font-bold"
              >
                ساخت گزارش هفته‌ی گذشته
              </button>
            </div>
            <span className="dash-muted text-xs">{fa(data.reports.length)} گزارش</span>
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
                className={`flex flex-wrap items-start justify-between gap-3 p-4 md:p-5 ${
                  index !== data.reports.length - 1 ? "border-b border-[var(--dash-line)]" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dash-chip">
                    <IconCheck size={20} stroke={2.2} />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="dash-heading text-sm font-bold">
                        هفته {faNum(report.week_no)}
                      </p>
                    </div>
                    <p className="dash-muted mt-0.5 text-[11px]">
                      {isoToJalali(report.week_started_on)}
                      {report.weight_kg !== null ? ` · ${fa(report.weight_kg, 1)} کیلوگرم` : ""}
                    </p>
                    {report.note && (
                      <p className="dash-muted mt-1.5 max-w-xl text-[11px] leading-relaxed">
                        {report.note}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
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
          <span className="dash-muted text-xs">{fa(data.photos.length)} عکس</span>
        </div>
        <ProgressPhotos photos={data.photos} />
      </section>
    </>
  );
}

function ProgressPhotos({ photos }: { photos: ProgressData["photos"] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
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
    <div className="dash-card rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="dash-muted text-xs">مقایسه‌ی تصاویر قبل و بعد</p>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-bold disabled:opacity-60"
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
        <p className="dash-muted py-4 text-xs">هنوز عکس پیشرفتی ثبت نشده است.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {photos.map((photo) => (
            <div key={photo.id} className="group relative overflow-hidden rounded-lg border border-[var(--dash-line)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.photo_url} alt="عکس پیشرفت" className="aspect-square w-full object-cover" />
              <button
                onClick={() => {
                  startTransition(async () => {
                    const result = await deleteProgressPhoto(photo.id);
                    if (result.ok) router.refresh();
                    else toast.error(result.error);
                  });
                }}
                className="absolute top-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[9px] text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="حذف عکس"
              >
                حذف
              </button>
              <span className="dash-chip absolute bottom-1 right-1 rounded px-1 text-[8px]">{isoToJalali(photo.taken_on)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
