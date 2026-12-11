"use client";

/** کلاینت دانشجوها: جستجو، فیلتر، پنل جزئیات و ساخت دانشجو. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconApple,
  IconBarbell,
  IconCalendarEvent,
  IconCheck,
  IconChevronDown,
  IconMapPin,
  IconMessageCircle,
  IconPhone,
  IconSearch,
  IconTargetArrow,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import {
  AdminAvatar,
  AdminPageHead,
  EmptyState,
  GOAL_LABELS,
  Pct,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import {
  assignDietToStudent,
  assignProgramToStudent,
} from "@/src/lib/admin/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";

export function StudentsClient({ data, initialQuery }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery ?? "");
  const [goal, setGoal] = useState("all");
  const [target, setTarget] = useState(null);
  const [programId, setProgramId] = useState(data.programs[0]?.id ?? "");
  const [dietId, setDietId] = useState(data.diets[0]?.id ?? "");
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const text = query.trim();
    return data.students.filter((student) => {
      if (goal !== "all" && student.goal !== goal) return false;
      if (!text) return true;
      return (
        student.name.includes(text) ||
        (student.phone ?? "").includes(text) ||
        (student.city ?? "").includes(text)
      );
    });
  }, [data.students, goal, query]);

  const activeCount = data.students.filter(
    (student) => student.activeProgramStatus === "active",
  ).length;
  const adherence = data.students.filter((student) => student.adherence !== null);
  const avgAdherence = adherence.length
    ? Math.round(
      adherence.reduce((sum, student) => sum + (student.adherence ?? 0), 0) /
      adherence.length,
    )
    : 0;

  function assignProgram() {
    if (!target) return;
    startTransition(async () => {
      const result = await assignProgramToStudent({
        studentId: target.id,
        programId,
      });
      if (result.ok) {
        toast.success("برنامه به دانشجو اختصاص یافت.");
        setTarget(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function assignDiet() {
    if (!target) return;
    startTransition(async () => {
      const result = await assignDietToStudent({
        studentId: target.id,
        dietPlanId: dietId,
      });
      if (result.ok) {
        toast.success("رژیم غذایی اختصاص یافت.");
        setTarget(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="مدیریت دانشجویان"
        title="دانشجویان باشگاه"
        subtitle="وضعیت برنامه، رژیم و پیشرفت هر دانشجو را یک‌جا ببین و برنامه‌ی مناسب را اختصاص بده."
        actions={
          <Link href="/admin/dashboard/programs/new" className="admin-btn admin-btn-primary w-full">
            <IconBarbell size={17} stroke={1.9} />
            برنامه‌ی جدید
          </Link>
        }
      />

      <section className="admin-stats-grid">
        <StatCard
          icon={IconUsers}
          label="کل دانشجویان"
          value={faNum(data.students.length)}
          tone="green"
        />
        <StatCard
          icon={IconBarbell}
          label="برنامه‌ی فعال"
          value={faNum(activeCount)}
          tone="mint"
        />
        <StatCard
          icon={IconApple}
          label="رژیم‌های موجود"
          value={faNum(data.diets.length)}
          tone="amber"
        />
        <StatCard
          icon={IconCheck}
          label="میانگین تعهد"
          value={<Pct value={avgAdherence} />}
          tone="sky"
        />
      </section>

      <section className="admin-card admin-filter-bar">
        <div className="admin-search-inline">
          <IconSearch size={17} stroke={1.8} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جستجوی نام، شماره یا شهر…"
            aria-label="جستجوی دانشجویان"
          />
        </div>
        <select
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          className="admin-select"
          aria-label="فیلتر هدف"
        >
          <option value="all">همه‌ی اهداف</option>
          {Object.entries(GOAL_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <span className="admin-filter-count">{faNum(filtered.length)} نفر</span>
      </section>

      {filtered.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="دانشجویی پیدا نشد"
            text="عبارت جستجو را تغییر بده یا فیلتر هدف را بردار."
          />
        </div>
      ) : (
        <section className="admin-acc">
          {filtered.map((student) => (
            <details key={student.id} className="admin-acc-item">
              <summary className="admin-acc-head">
                <AdminAvatar name={student.name} src={student.avatarUrl} size={40} />
                <span className="admin-acc-id">
                  <span className="admin-acc-name">{student.name}</span>
                  <span className="admin-acc-meta">
                    <span>
                      <IconMapPin size={13} stroke={1.9} />
                      {student.city ?? "شهر ثبت نشده"}
                    </span>
                    <span className="Inter">
                      <IconPhone size={13} stroke={1.9} />
                      {student.phone ?? "شماره ثبت نشده"}
                    </span>
                  </span>
                </span>
                <span className="admin-acc-side">
                  <IconChevronDown size={18} stroke={2} className="admin-acc-chevron" />
                </span>
              </summary>

              <div className="admin-acc-body">
                <div className="admin-acc-grid">
                  <div className="admin-acc-card">
                    <span className="admin-acc-card-label">هدف</span>
                    <span className="admin-acc-card-value">
                      {student.goal ? GOAL_LABELS[student.goal] : "—"}
                    </span>
                  </div>

                  <div className="admin-acc-card">
                    <span className="admin-acc-card-label">برنامه‌ی تمرینی</span>
                    <span className="admin-acc-card-value">
                      {student.activeProgramTitle ?? "بدون برنامه"}
                    </span>
                    <StatusBadge
                      tone={student.activeProgramStatus === "active" ? "on" : "muted"}
                    >
                      {student.activeProgramStatus === "active" ? "فعال" : "غیرفعال"}
                    </StatusBadge>
                  </div>

                  <div className="admin-acc-card">
                    <span className="admin-acc-card-label">رژیم غذایی</span>
                    <span className="admin-acc-card-value">{student.dietTitle ?? "—"}</span>
                  </div>

                  <div className="admin-acc-card">
                    <span className="admin-acc-card-label">جلسات</span>
                    <span className="admin-acc-card-value tabular-nums">
                      {faNum(student.sessionsDone)} از {faNum(student.sessionsPlanned)}
                    </span>
                  </div>

                  <div className="admin-acc-card">
                    <span className="admin-acc-card-label">پیشرفت</span>
                    <span className="admin-acc-card-value tabular-nums">
                      <Pct value={student.progress} />
                    </span>
                    <span className="admin-mini-bar-track">
                      <span
                        className="admin-mini-bar-fill"
                        style={{ width: `${Math.max(3, student.progress)}%` }}
                      />
                    </span>
                  </div>

                  <div className="admin-acc-card">
                    <span className="admin-acc-card-label">عضویت</span>
                    <span className="admin-acc-card-value tabular-nums">
                      {isoToJalali(student.joinedAt)}
                    </span>
                  </div>
                </div>

                <div className="admin-acc-actions">
                  <button
                    type="button"
                    onClick={() => setTarget(student)}
                    className="admin-btn admin-btn-primary admin-btn-sm"
                  >
                    <IconTargetArrow size={15} stroke={1.9} />
                    انتساب برنامه و رژیم
                  </button>
                  <Link
                    href="/admin/dashboard/chats"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                  >
                    <IconMessageCircle size={15} stroke={1.9} />
                    گفتگو
                  </Link>
                  <span className="admin-acc-note">
                    <IconCalendarEvent size={14} stroke={1.8} />
                    عضویت از {isoToJalali(student.joinedAt)}
                  </span>
                </div>
              </div>
            </details>
          ))}
        </section>
      )}

      {target && (
        <div className="admin-modal" role="dialog" aria-modal="true">
          <div className="admin-modal-card admin-card">
            <div className="admin-modal-head">
              <div className="admin-table-user">
                <AdminAvatar name={target.name} src={target.avatarUrl} size={42} />
                <div>
                  <p className="admin-table-name">{target.name}</p>
                  <p className="admin-table-meta">انتساب برنامه و رژیم</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTarget(null)}
                className="admin-icon-btn"
                aria-label="بستن"
              >
                <IconX size={18} stroke={2} />
              </button>
            </div>

            <label className="admin-field">
              <span>برنامه‌ی تمرینی</span>
              <select
                value={programId}
                onChange={(event) => setProgramId(event.target.value)}
                className="admin-select w-full"
              >
                {data.programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={assignProgram}
              className="admin-btn admin-btn-primary w-full"
              disabled={pending || !programId}
            >
              <IconBarbell size={17} stroke={1.9} />
              اختصاص برنامه
            </button>

            <label className="admin-field mt-4">
              <span>رژیم غذایی</span>
              <select
                value={dietId}
                onChange={(event) => setDietId(event.target.value)}
                className="admin-select w-full"
              >
                {data.diets.map((diet) => (
                  <option key={diet.id} value={diet.id}>
                    {diet.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={assignDiet}
              className="admin-btn admin-btn-ghost w-full"
              disabled={pending || !dietId}
            >
              <IconApple size={17} stroke={1.9} />
              اختصاص رژیم
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
