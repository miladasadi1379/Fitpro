"use client";

/** کلاینت ویرایش برنامه: روزها، حرکات، انتشار و اختصاص به دانشجو. */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconCheck,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconSend,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import {
  AdminCover,
  AdminPageHead,
  EmptyState,
  LEVEL_LABELS,
  StatusBadge,
} from "@/src/components/admin/ui";
import {
  assignProgramToStudent,
  createAdminExercise,
  createAdminProgramDay,
  deleteAdminExercise,
  deleteAdminProgram,
  deleteAdminProgramDay,
  updateAdminExercise,
  updateAdminProgram,
} from "@/src/lib/admin/actions";
import { uploadAdminImage } from "@/src/lib/admin/upload";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";

const GOALS = { lose: "کاهش وزن", muscle: "عضله‌سازی", fit: "تناسب اندام", health: "سلامت" };
const DAY_LABELS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

const emptyExercise = { name: "", sets: 3, reps: "۱۰", restSeconds: 60, note: "" };
const emptyDay = { weekNo: 1, dayOfWeek: 0, label: "شنبه", focus: "", durationMin: 45 };

export function ProgramDetailClient({ data }) {
  const router = useRouter();
  const { program, students } = data;
  const [pending, startTransition] = useTransition();

  const [form, setForm] = useState({
    title: program.title,
    description: program.description ?? "",
    goal: program.goal ?? "fit",
    level: program.level ?? "beginner",
    durationWeeks: program.duration_weeks ?? 4,
    sessionsCount: program.sessions_count ?? 3,
    coachName: program.coach_name ?? "",
    coverUrl: program.cover_url ?? "",
    published: Boolean(program.is_published),
  });
  const [uploading, setUploading] = useState(false);
  const [dayForm, setDayForm] = useState(null);
  const [exerciseForm, setExerciseForm] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");

  function saveProgram(event) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateAdminProgram({ id: program.id, ...form });
      if (result.ok) {
        toast.success("برنامه ذخیره شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  async function pickCover(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const result = await uploadAdminImage(file, "programs");
    setUploading(false);
    if (result.ok) {
      setForm((current) => ({ ...current, coverUrl: result.url }));
      toast.success("تصویر آپلود شد؛ برای ثبت، ذخیره کن.");
    } else {
      toast.error(result.error);
    }
  }

  function removeProgram() {
    if (!window.confirm(`برنامه «${program.title}» و همه‌ی روزهایش حذف شود؟`)) return;
    startTransition(async () => {
      const result = await deleteAdminProgram(program.id);
      if (result.ok) {
        toast.success("برنامه حذف شد.");
        router.push("/admin/dashboard/programs");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function addDay(event) {
    event.preventDefault();
    if (!dayForm) return;
    startTransition(async () => {
      const result = await createAdminProgramDay({
        programId: program.id,
        ...dayForm,
      });
      if (result.ok) {
        toast.success("روز اضافه شد.");
        setDayForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function removeDay(day) {
    if (!window.confirm(`روز «${day.label}» با همه‌ی حرکاتش حذف شود؟`)) return;
    startTransition(async () => {
      const result = await deleteAdminProgramDay(day.id);
      if (result.ok) {
        toast.success("روز حذف شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function addExercise(event) {
    event.preventDefault();
    if (!exerciseForm) return;
    startTransition(async () => {
      const { dayId, ...values } = exerciseForm;
      const result = await createAdminExercise({ dayId, ...values });
      if (result.ok) {
        toast.success("حرکت اضافه شد.");
        setExerciseForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function saveExercise(event) {
    event.preventDefault();
    if (!exerciseForm?.id) return;
    startTransition(async () => {
      const { id, ...values } = exerciseForm;
      const result = await updateAdminExercise({ id, ...values });
      if (result.ok) {
        toast.success("حرکت ویرایش شد.");
        setExerciseForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function removeExercise(exercise) {
    startTransition(async () => {
      const result = await deleteAdminExercise(exercise.id);
      if (result.ok) {
        toast.success("حرکت حذف شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function assign() {
    startTransition(async () => {
      const result = await assignProgramToStudent({
        studentId,
        programId: program.id,
      });
      if (result.ok) {
        toast.success("برنامه اختصاص یافت.");
        setAssignOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="جزئیات برنامه"
        title={program.title}
        subtitle={`${GOALS[program.goal] ?? "برنامه"} · ${LEVEL_LABELS[program.level] ?? "همه‌ی سطوح"} · ${faNum(data.assignedCount)} دانشجو`}
        actions={
          <>

            <button
              type="button"
              onClick={() => setAssignOpen(true)}
              className="admin-btn admin-btn-soft max-sm:w-full"
              disabled={!students.length}
            >
              <IconSend size={16} stroke={1.9} />
              انتساب
            </button>
            <button
              type="button"
              onClick={removeProgram}
              className="admin-btn admin-btn-danger max-sm:w-full"
              disabled={pending}
            >
              <IconTrash size={16} stroke={1.9} />
              حذف برنامه
            </button>
          </>
        }
      />

      <section className="admin-program-detail-grid">
        <form onSubmit={saveProgram} className="admin-card admin-detail-form">
          <div className="admin-card-head">
            <h2 className="admin-card-title">اطلاعات برنامه</h2>
            <StatusBadge tone={form.published ? "on" : "muted"}>
              {form.published ? "منتشرشده" : "پیش‌نویس"}
            </StatusBadge>
          </div>

          <div className="admin-cover-picker">
            <div className="admin-cover-preview">
              <AdminCover src={form.coverUrl} alt={program.title} sizes="240px" />
            </div>
            <div className="admin-cover-actions">
              <label className="admin-btn admin-btn-ghost admin-btn-sm">
                <IconPhoto size={15} stroke={1.9} />
                {uploading ? "در حال آپلود…" : "افزودن / تغییر تصویر"}
                <input type="file" accept="image/*" onChange={pickCover} hidden />
              </label>
              {form.coverUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, coverUrl: "" })}
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                >
                  حذف تصویر
                </button>
              )}
            </div>
          </div>

          <label className="admin-field">
            <span>عنوان</span>
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
              minLength={3}
            />
          </label>

          <label className="admin-field">
            <span>توضیح</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>

          <div className="admin-builder-fields">
            <label className="admin-field">
              <span>هدف</span>
              <select
                value={form.goal}
                onChange={(event) => setForm({ ...form, goal: event.target.value })}
                className="admin-select"
              >
                {Object.entries(GOALS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>سطح</span>
              <select
                value={form.level}
                onChange={(event) => setForm({ ...form, level: event.target.value })}
                className="admin-select"
              >
                {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="admin-builder-fields">
            <label className="admin-field">
              <span>مدت (هفته)</span>
              <input
                type="number"
                min="1"
                max="52"
                value={form.durationWeeks}
                onChange={(event) =>
                  setForm({ ...form, durationWeeks: Number(event.target.value) })
                }
              />
            </label>
            <label className="admin-field">
              <span>جلسات در هفته</span>
              <input
                type="number"
                min="1"
                max="30"
                value={form.sessionsCount}
                onChange={(event) =>
                  setForm({ ...form, sessionsCount: Number(event.target.value) })
                }
              />
            </label>
          </div>

          <label className="admin-field">
            <span>نام مربی</span>
            <input
              value={form.coachName}
              onChange={(event) => setForm({ ...form, coachName: event.target.value })}
              placeholder="مثلاً مهدی رضایی"
            />
          </label>

          <label className="admin-check">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(event) => setForm({ ...form, published: event.target.checked })}
            />
            نمایش در کاتالوگ
          </label>

          <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
            {pending ? "در حال ذخیره…" : "ذخیره‌ی تغییرات"}
          </button>

          <p className="admin-table-meta">
            ساخته‌شده در {isoToJalali(program.created_at)} · {faNum(data.days.length)} روز
          </p>
        </form>

        <div className="space-y-4 max-sm:w-full">
          {data.days.length === 0 ? (
            <div className="admin-card">
              <EmptyState
                title="این برنامه هنوز روزی ندارد"
                text="اولین روز تمرین را اضافه کن تا حرکات را داخلش بچینی."
              />
            </div>
          ) : (
            data.days.map((day) => (
              <section key={day.id} className="admin-card md:admin-day-card max-sm:w-full">
                <div className="admin-card-head ">
                  <div className="min-w-0">
                    <h2 className="admin-card-title">
                      هفته {faNum(day.weekNo)} · {day.label}
                    </h2>
                    <p className="admin-table-meta">
                      {day.focus} · {faNum(day.durationMin ?? 0)} دقیقه ·{" "}
                      {faNum(day.exercises.length)} حرکت
                    </p>
                  </div>
                  <div className="admin-table-actions">
                    <button
                      type="button"
                      onClick={() =>
                        setExerciseForm({
                          dayId: day.id,
                          ...emptyExercise,
                          name: "",
                        })
                      }
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                    >
                      <IconPlus size={14} stroke={2.2} />
                      حرکت
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDay(day)}
                      className="admin-icon-btn admin-icon-btn-sm admin-icon-danger"
                      aria-label="حذف روز"
                      title="حذف روز"
                    >
                      <IconTrash size={15} stroke={1.9} />
                    </button>
                  </div>
                </div>

                {day.exercises.length === 0 ? (
                  <p className="admin-empty-text">حرکتی برای این روز ثبت نشده است.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table admin-exercise-table">
                      <thead>
                        <tr>
                          <th>حرکت</th>
                          <th>ست</th>
                          <th>تکرار</th>
                          <th>استراحت</th>
                          <th>عملیات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {day.exercises.map((exercise) => (
                          <tr key={exercise.id}>
                            <td className="admin-table-name">
                              {exercise.name}
                              {exercise.note && (
                                <span className="admin-table-meta block">{exercise.note}</span>
                              )}
                            </td>
                            <td className="tabular-nums">{faNum(exercise.sets ?? 0)}</td>
                            <td className="tabular-nums">{exercise.reps ?? "—"}</td>
                            <td className="tabular-nums">
                              {faNum(exercise.restSeconds ?? 0)} ثانیه
                            </td>
                            <td>
                              <div className="admin-table-actions">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExerciseForm({
                                      id: exercise.id,
                                      dayId: day.id,
                                      name: exercise.name,
                                      sets: exercise.sets ?? 3,
                                      reps: exercise.reps ?? "",
                                      restSeconds: exercise.restSeconds ?? 60,
                                      note: exercise.note ?? "",
                                    })
                                  }
                                  className="admin-icon-btn admin-icon-btn-sm"
                                  aria-label="ویرایش حرکت"
                                  title="ویرایش حرکت"
                                >
                                  <IconPencil size={15} stroke={1.9} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeExercise(exercise)}
                                  className="admin-icon-btn admin-icon-btn-sm admin-icon-danger"
                                  aria-label="حذف حرکت"
                                  title="حذف حرکت"
                                >
                                  <IconTrash size={15} stroke={1.9} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))
          )}

          {dayForm ? (
            <form onSubmit={addDay} className="admin-card admin-inline-form">
              <div className="admin-card-head">
                <h2 className="admin-card-title">روز جدید</h2>
                <button
                  type="button"
                  onClick={() => setDayForm(null)}
                  className="admin-icon-btn admin-icon-btn-sm"
                  aria-label="بستن"
                >
                  <IconX size={15} stroke={2} />
                </button>
              </div>
              <div className="admin-builder-fields">
                <label className="admin-field">
                  <span>هفته</span>
                  <input
                    type="number"
                    min="1"
                    max="52"
                    value={dayForm.weekNo}
                    onChange={(event) =>
                      setDayForm({ ...dayForm, weekNo: Number(event.target.value) })
                    }
                  />
                </label>
                <label className="admin-field">
                  <span>روز</span>
                  <select
                    value={dayForm.dayOfWeek}
                    onChange={(event) => {
                      const index = Number(event.target.value);
                      setDayForm({
                        ...dayForm,
                        dayOfWeek: index,
                        label: DAY_LABELS[index] ?? "روز",
                      });
                    }}
                    className="admin-select"
                  >
                    {DAY_LABELS.map((label, index) => (
                      <option key={label} value={index}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="admin-builder-fields">
                <label className="admin-field">
                  <span>تمرکز روز</span>
                  <input
                    value={dayForm.focus}
                    onChange={(event) => setDayForm({ ...dayForm, focus: event.target.value })}
                    placeholder="پا و باسن"
                  />
                </label>
                <label className="admin-field">
                  <span>مدت (دقیقه)</span>
                  <input
                    type="number"
                    min="10"
                    max="240"
                    value={dayForm.durationMin}
                    onChange={(event) =>
                      setDayForm({ ...dayForm, durationMin: Number(event.target.value) })
                    }
                  />
                </label>
              </div>
              <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
                <IconCheck size={16} stroke={2.2} />
                افزودن روز
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setDayForm({ ...emptyDay })}
              className="admin-btn admin-btn-ghost w-full"
            >
              <IconPlus size={16} stroke={2.2} />
              افزودن روز تمرین
            </button>
          )}
        </div>
      </section>

      {exerciseForm && (
        <div className="admin-modal" role="dialog" aria-modal="true">
          <form
            onSubmit={exerciseForm.id ? saveExercise : addExercise}
            className="admin-modal-card admin-card"
          >
            <div className="admin-modal-head">
              <p className="admin-table-name">
                {exerciseForm.id ? "ویرایش حرکت" : "افزودن حرکت"}
              </p>
              <button
                type="button"
                onClick={() => setExerciseForm(null)}
                className="admin-icon-btn"
                aria-label="بستن"
              >
                <IconX size={18} stroke={2} />
              </button>
            </div>

            <label className="admin-field">
              <span>نام حرکت</span>
              <input
                value={exerciseForm.name}
                onChange={(event) =>
                  setExerciseForm({ ...exerciseForm, name: event.target.value })
                }
                required
                minLength={2}
              />
            </label>
            <div className="admin-builder-fields">
              <label className="admin-field">
                <span>ست</span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={exerciseForm.sets}
                  onChange={(event) =>
                    setExerciseForm({ ...exerciseForm, sets: Number(event.target.value) })
                  }
                />
              </label>
              <label className="admin-field">
                <span>تکرار</span>
                <input
                  value={exerciseForm.reps}
                  onChange={(event) =>
                    setExerciseForm({ ...exerciseForm, reps: event.target.value })
                  }
                  placeholder="۱۰ یا ۴۵ ثانیه"
                />
              </label>
              <label className="admin-field">
                <span>استراحت (ثانیه)</span>
                <input
                  type="number"
                  min="0"
                  max="600"
                  value={exerciseForm.restSeconds}
                  onChange={(event) =>
                    setExerciseForm({
                      ...exerciseForm,
                      restSeconds: Number(event.target.value),
                    })
                  }
                />
              </label>
            </div>
            <label className="admin-field">
              <span>توضیح (اختیاری)</span>
              <input
                value={exerciseForm.note}
                onChange={(event) =>
                  setExerciseForm({ ...exerciseForm, note: event.target.value })
                }
              />
            </label>
            <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
              {exerciseForm.id ? "ذخیره‌ی حرکت" : "افزودن حرکت"}
            </button>
          </form>
        </div>
      )}

      {assignOpen && (
        <div className="admin-modal" role="dialog" aria-modal="true">
          <div className="admin-modal-card admin-card">
            <div className="admin-modal-head">
              <p className="admin-table-name">انتساب «{program.title}»</p>
              <button
                type="button"
                onClick={() => setAssignOpen(false)}
                className="admin-icon-btn"
                aria-label="بستن"
              >
                <IconX size={18} stroke={2} />
              </button>
            </div>
            {students.length === 0 ? (
              <p className="admin-empty-text">دانشجویی ثبت نشده است.</p>
            ) : (
              <>
                <label className="admin-field">
                  <span>دانشجو</span>
                  <select
                    value={studentId}
                    onChange={(event) => setStudentId(event.target.value)}
                    className="admin-select w-full"
                  >
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={assign}
                  className="admin-btn admin-btn-primary w-full"
                  disabled={pending}
                >
                  <IconSend size={16} stroke={1.9} />
                  انتساب برنامه
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
