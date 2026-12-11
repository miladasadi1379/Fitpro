"use client";

/** برنامه‌ساز: ساخت روز و حرکت برای برنامه‌ی جدید. */

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconDumbbell,
  IconFlame,
  IconGripVertical,
  IconPhoto,
  IconPlus,
  IconSearch,
  IconSend,
  IconTrash,
  IconUsers,
} from "@tabler/icons-react";
import {
  AdminAvatar,
  AdminCover,
  AdminPageHead,
  GOAL_LABELS,
  LEVEL_LABELS,
} from "@/src/components/admin/ui";
import { createProgramForStudent } from "@/src/lib/admin/actions";
import { uploadAdminImage } from "@/src/lib/admin/upload";
import { faNum } from "@/src/lib/dashboard/date";
import { exerciseImage } from "@/src/lib/dashboard/exercise-images";
import plankImage from "@/src/assets/forwebp/plank.webp";

const DAY_LABELS = [
  "روز اول",
  "روز دوم",
  "روز سوم",
  "روز چهارم",
  "روز پنجم",
  "روز ششم",
  "روز هفتم",
];

const DEFAULT_FOCUS = [
  "بالاتنه و شکم",
  "پایین‌تنه",
  "هوازی و کور",
  "بالاتنه",
  "تمام بدن",
  "کشش و ریکاوری",
  "استراحت",
];

const EXERCISE_SUGGESTIONS = [
  "پرس سینه هالتر",
  "پرس بالاسینه دمبل",
  "زیربغل سیم‌کش",
  "قایقی هالتر",
  "پرس سرشانه دمبل",
  "نشر جانبی",
  "جلو بازو دمبل",
  "پشت بازو سیم‌کش",
  "اسکوات با هالتر",
  "لانج راه‌رونده",
  "پشت پا دستگاه",
  "ساق ایستاده",
  "پلانک",
  "کرانچ",
  "تردمیل تناوبی",
];

let rowSeed = 0;
function makeRow(name = "") {
  rowSeed += 1;
  return {
    key: `row-${rowSeed}`,
    name,
    sets: 4,
    reps: "12",
    rest: 60,
    note: "",
  };
}

function initialDays() {
  return DAY_LABELS.map((label, index) => ({
    label,
    focus: DEFAULT_FOCUS[index],
    durationMin: index === 6 ? 0 : 45,
    exercises:
      index === 0
        ? [makeRow("پرس سینه هالتر"), makeRow("زیربغل سیم‌کش"), makeRow("پلانک")]
        : [],
  }));
}

export function ProgramBuilder({ data }) {
  const router = useRouter();
  const [studentQuery, setStudentQuery] = useState("");
  const [studentId, setStudentId] = useState(data.students[0]?.id ?? "");
  const [title, setTitle] = useState("برنامه‌ی اختصاصی ۴ هفته‌ای");
  const [goal, setGoal] = useState("muscle");
  const [level, setLevel] = useState("intermediate");
  const [coachName, setCoachName] = useState(data.coaches[0]?.name ?? "مربی باشگاه");
  const [description, setDescription] = useState(
    "برنامه‌ی تمرینی اختصاصی بر اساس سطح و هدف دانشجو.",
  );
  const [days, setDays] = useState(initialDays);
  const [activeDay, setActiveDay] = useState(0);
  const [coverUrl, setCoverUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function pickCover(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const result = await uploadAdminImage(file, "programs");
    setUploading(false);
    if (result.ok) {
      setCoverUrl(result.url);
      toast.success("تصویر آپلود شد.");
    } else {
      toast.error(result.error);
    }
  }

  const students = useMemo(() => {
    const text = studentQuery.trim();
    if (!text) return data.students;
    return data.students.filter((student) => student.name.includes(text));
  }, [data.students, studentQuery]);

  const active = days[activeDay];

  const totals = useMemo(() => {
    const exercises = days.reduce(
      (sum, day) => sum + day.exercises.filter((row) => row.name.trim()).length,
      0,
    );
    const minutes = days.reduce(
      (sum, day) =>
        day.exercises.some((row) => row.name.trim()) ? sum + Number(day.durationMin || 0) : sum,
      0,
    );
    return { exercises, minutes, calories: Math.round(minutes * 7) };
  }, [days]);

  function updateDay(patch) {
    setDays((prev) =>
      prev.map((day, index) => (index === activeDay ? { ...day, ...patch } : day)),
    );
  }

  function updateRow(key, patch) {
    setDays((prev) =>
      prev.map((day, index) =>
        index === activeDay
          ? {
              ...day,
              exercises: day.exercises.map((row) =>
                row.key === key ? { ...row, ...patch } : row,
              ),
            }
          : day,
      ),
    );
  }

  function addRow() {
    setDays((prev) =>
      prev.map((day, index) =>
        index === activeDay ? { ...day, exercises: [...day.exercises, makeRow()] } : day,
      ),
    );
  }

  function removeRow(key) {
    setDays((prev) =>
      prev.map((day, index) =>
        index === activeDay
          ? { ...day, exercises: day.exercises.filter((row) => row.key !== key) }
          : day,
      ),
    );
  }

  function save() {
    if (!studentId) {
      toast.error("یک دانشجو انتخاب کن.");
      return;
    }
    const payloadDays = days
      .map((day) => ({
        label: day.label,
        focus: day.focus,
        durationMin: Number(day.durationMin) || 0,
        exercises: day.exercises
          .filter((row) => row.name.trim())
          .map((row) => ({
            name: row.name,
            sets: Number(row.sets) || 1,
            reps: row.reps,
            restSeconds: Number(row.rest) || 0,
            note: row.note,
          })),
      }))
      .filter((day) => day.exercises.length > 0);

    if (payloadDays.length === 0) {
      toast.error("حداقل یک حرکت برای برنامه وارد کن.");
      return;
    }

    startTransition(async () => {
      const result = await createProgramForStudent({
        studentId,
        title,
        goal,
        level,
        coachName,
        description,
        coverUrl,
        days: payloadDays,
      });
      if (result.ok) {
        toast.success("برنامه ساخته و به دانشجو اختصاص یافت.");
        router.push("/admin/dashboard/programs");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="ساخت برنامه"
        title="ساخت و انتساب برنامه‌ی تمرینی"
        subtitle="یک برنامه‌ی هفتگی بساز، حرکات هر روز را تعیین کن و مستقیم به دانشجو بده."
        actions={
          <>
            <Link href="/admin/dashboard/programs" className="admin-btn admin-btn-ghost">
              <IconArrowRight size={16} stroke={2} />
              بازگشت
            </Link>
            <button
              type="button"
              onClick={save}
              className="admin-btn admin-btn-primary"
              disabled={pending}
            >
              <IconSend size={16} stroke={1.9} />
              {pending ? "در حال ذخیره…" : "ذخیره و انتساب"}
            </button>
          </>
        }
      />

      <div className="admin-builder-grid">
        {/* انتخاب دانشجو */}
        <aside className="admin-card admin-builder-students">
          <div className="admin-card-head">
            <h2 className="admin-card-title">
              <IconUsers size={17} stroke={1.9} />
              انتخاب دانشجو
            </h2>
          </div>

          <div className="admin-search-inline mb-3">
            <IconSearch size={16} stroke={1.8} />
            <input
              value={studentQuery}
              onChange={(event) => setStudentQuery(event.target.value)}
              placeholder="جستجوی نام دانشجو…"
              aria-label="جستجوی دانشجو"
            />
          </div>

          <div className="admin-builder-student-list">
            {students.length === 0 ? (
              <p className="admin-empty-text">دانشجویی پیدا نشد.</p>
            ) : (
              students.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => setStudentId(student.id)}
                  data-active={student.id === studentId ? "true" : "false"}
                  className="admin-pick-row"
                >
                  <AdminAvatar name={student.name} src={student.avatarUrl} size={38} />
                  <span className="min-w-0 flex-1 text-right">
                    <span className="admin-pick-name">{student.name}</span>
                    <span className="admin-pick-meta">
                      {student.goal ? GOAL_LABELS[student.goal] : "بدون هدف"}
                    </span>
                  </span>
                  {student.id === studentId && (
                    <span className="admin-pick-check">
                      <IconCheck size={14} stroke={2.6} />
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </aside>

        <div className="admin-builder-main">
          {/* روزهای هفته */}
          <div className="admin-day-track">
            {days.map((day, index) => {
              const count = day.exercises.filter((row) => row.name.trim()).length;
              return (
                <button
                  key={day.label}
                  type="button"
                  onClick={() => setActiveDay(index)}
                  data-active={index === activeDay ? "true" : "false"}
                  className="admin-day-card"
                >
                  <span className="admin-day-icon">
                    <IconDumbbell size={18} stroke={1.8} />
                  </span>
                  <span className="admin-day-label">{day.label}</span>
                  <span className="admin-day-focus">{day.focus}</span>
                  <span className="admin-day-count">{faNum(count)} حرکت</span>
                </button>
              );
            })}
          </div>

          {/* حرکات روز */}
          <section className="admin-card">
            <div className="admin-card-head">
              <h2 className="admin-card-title">جزئیات تمرینات {active.label}</h2>
              <button type="button" onClick={addRow} className="admin-btn admin-btn-ghost admin-btn-sm">
                <IconPlus size={15} stroke={2.2} />
                افزودن حرکت
              </button>
            </div>

            <div className="admin-builder-day-fields">
              <label className="admin-field">
                <span>تمرکز روز</span>
                <input
                  value={active.focus}
                  onChange={(event) => updateDay({ focus: event.target.value })}
                  placeholder="مثلاً بالاتنه و شکم"
                />
              </label>
              <label className="admin-field">
                <span>مدت تقریبی (دقیقه)</span>
                <input
                  type="number"
                  min="0"
                  max="240"
                  value={active.durationMin}
                  onChange={(event) => updateDay({ durationMin: event.target.value })}
                />
              </label>
            </div>

            <div className="admin-table-wrap mt-4">
              <table className="admin-table admin-exercise-table">
                <thead>
                  <tr>
                    <th aria-label="جابه‌جایی" />
                    <th>تصویر</th>
                    <th>نام حرکت</th>
                    <th>ست</th>
                    <th>تکرار</th>
                    <th>استراحت</th>
                    <th aria-label="حذف" />
                  </tr>
                </thead>
                <tbody>
                  {active.exercises.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <p className="admin-empty-text text-center py-6">
                          برای این روز حرکتی ثبت نشده؛ «افزودن حرکت» را بزن.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    active.exercises.map((row) => {
                      const image = exerciseImage(row.name);
                      return (
                        <tr key={row.key}>
                          <td className="admin-drag-cell">
                            <IconGripVertical size={16} stroke={1.8} />
                          </td>
                          <td>
                            <span className="admin-exercise-thumb">
                              <Image
                                src={image ?? plankImage}
                                alt={row.name || "حرکت"}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </span>
                          </td>
                          <td>
                            <input
                              value={row.name}
                              onChange={(event) => updateRow(row.key, { name: event.target.value })}
                              list="admin-exercise-names"
                              placeholder="نام حرکت"
                              className="admin-input w-full"
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              max="20"
                              value={row.sets}
                              onChange={(event) => updateRow(row.key, { sets: event.target.value })}
                              className="admin-input admin-input-sm"
                              aria-label="ست"
                            />
                          </td>
                          <td>
                            <input
                              value={row.reps}
                              onChange={(event) => updateRow(row.key, { reps: event.target.value })}
                              className="admin-input admin-input-sm"
                              aria-label="تکرار"
                            />
                          </td>
                          <td>
                            <div className="admin-input-rest">
                              <input
                                type="number"
                                min="0"
                                max="600"
                                value={row.rest}
                                onChange={(event) => updateRow(row.key, { rest: event.target.value })}
                                className="admin-input admin-input-sm"
                                aria-label="استراحت"
                              />
                              <span>ثانیه</span>
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => removeRow(row.key)}
                              className="admin-icon-btn admin-icon-btn-sm admin-icon-danger"
                              aria-label="حذف حرکت"
                            >
                              <IconTrash size={16} stroke={1.8} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              <datalist id="admin-exercise-names">
                {EXERCISE_SUGGESTIONS.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div className="admin-builder-summary">
              <span>
                <IconDumbbell size={16} stroke={1.9} />
                <b>{faNum(totals.exercises)}</b> حرکت
              </span>
              <span>
                <IconClock size={16} stroke={1.9} />
                <b>{faNum(totals.minutes)}</b> دقیقه
              </span>
              <span>
                <IconFlame size={16} stroke={1.9} />
                <b>{faNum(totals.calories)}</b> کالری (تقریبی)
              </span>
            </div>
          </section>

          {/* مشخصات برنامه */}
          <section className="admin-card">
            <div className="admin-card-head">
              <h2 className="admin-card-title">مشخصات برنامه</h2>
            </div>

            <div className="admin-cover-picker">
              <div className="admin-cover-preview">
                <AdminCover src={coverUrl} fallback={plankImage} alt="تصویر برنامه" sizes="240px" />
              </div>
              <div className="admin-cover-actions">
                <label className="admin-btn admin-btn-ghost admin-btn-sm">
                  <IconPhoto size={15} stroke={1.9} />
                  {uploading ? "در حال آپلود…" : "افزودن تصویر برنامه"}
                  <input type="file" accept="image/*" onChange={pickCover} hidden />
                </label>
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverUrl("")}
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                  >
                    حذف تصویر
                  </button>
                )}
              </div>
            </div>

            <div className="admin-builder-fields">
              <label className="admin-field">
                <span>عنوان برنامه</span>
                <input value={title} onChange={(event) => setTitle(event.target.value)} />
              </label>
              <label className="admin-field">
                <span>هدف</span>
                <select
                  value={goal}
                  onChange={(event) => setGoal(event.target.value)}
                  className="admin-select w-full"
                >
                  {Object.entries(GOAL_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>سطح</span>
                <select
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  className="admin-select w-full"
                >
                  {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>مربی</span>
                <input
                  value={coachName}
                  onChange={(event) => setCoachName(event.target.value)}
                  list="admin-coaches"
                />
                <datalist id="admin-coaches">
                  {data.coaches.map((coach) => (
                    <option key={coach.id} value={coach.name} />
                  ))}
                </datalist>
              </label>
              <label className="admin-field admin-field-wide">
                <span>توضیح برنامه</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
