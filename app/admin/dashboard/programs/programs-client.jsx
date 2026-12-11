"use client";

/** کلاینت فهرست برنامه‌ها: جستجو، فیلتر و اکشن‌های هر برنامه. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconBarbell,
  IconChevronLeft,
  IconClock,
  IconDumbbell,
  IconPencil,
  IconPlus,
  IconSend,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import {
  AdminCover,
  AdminPageHead,
  EmptyState,
  LEVEL_LABELS,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import { assignProgramToStudent } from "@/src/lib/admin/actions";
import { faNum } from "@/src/lib/dashboard/date";
import muscleImage from "@/src/assets/forwebp/dumbbell-bench-press.webp";
import loseImage from "@/src/assets/forwebp/treadmill-run.webp";
import fitImage from "@/src/assets/forwebp/plank.webp";
import healthImage from "@/src/assets/forwebp/walking-lunge.webp";

const GOAL_IMAGES = {
  muscle: muscleImage,
  lose: loseImage,
  fit: fitImage,
  health: healthImage,
};

const GOAL_LABELS = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

const PAGE_SIZE = 12;

export function ProgramsClient({ programs, students }) {
  const router = useRouter();
  const [assignTarget, setAssignTarget] = useState(null);
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [page, setPage] = useState(1);
  const [pending, startTransition] = useTransition();

  const totalDays = programs.reduce((sum, program) => sum + program.dayCount, 0);
  const totalAssigned = programs.reduce((sum, program) => sum + program.assignedCount, 0);

  const pageCount = Math.max(1, Math.ceil(programs.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = useMemo(
    () => programs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [programs, currentPage],
  );

  function assign() {
    if (!assignTarget) return;
    startTransition(async () => {
      const result = await assignProgramToStudent({
        studentId,
        programId: assignTarget.id,
      });
      if (result.ok) {
        toast.success("برنامه اختصاص یافت.");
        setAssignTarget(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="کاتالوگ تمرین"
        title="برنامه‌های تمرینی"
        subtitle="روی هر برنامه بزن تا داخلش بروی، روزها و حرکات را ویرایش کنی یا حذفش کنی."
        actions={
          <Link href="/admin/dashboard/programs/new" className="admin-btn admin-btn-primary w-full">
            <IconPlus size={17} stroke={2.2} />
            ساخت برنامه
          </Link>
        }
      />

      <section className="admin-stats-grid">
        <StatCard icon={IconBarbell} label="برنامه‌ها" value={faNum(programs.length)} tone="green" />
        <StatCard icon={IconDumbbell} label="روزهای تمرین" value={faNum(totalDays)} tone="mint" />
        <StatCard icon={IconUsers} label="انتساب‌ها" value={faNum(totalAssigned)} tone="sky" />
        <StatCard
          icon={IconClock}
          label="میانگین جلسات"
          value={faNum(
            programs.length
              ? Math.round(
                programs.reduce((sum, program) => sum + (program.sessions_count ?? 0), 0) /
                programs.length,
              )
              : 0,
          )}
          tone="amber"
        />
      </section>

      {programs.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="هنوز برنامه‌ای در کاتالوگ نیست"
            text="اولین برنامه‌ی تمرینی را بساز و به دانشجو اختصاص بده."
            action={
              <Link href="/admin/dashboard/programs/new" className="admin-btn admin-btn-primary">
                ساخت برنامه
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <section className="admin-program-grid">
            {visible.map((program) => (
              <article key={program.id} className="admin-card admin-program-card">
                <Link
                  href={`/admin/dashboard/programs/${program.id}`}
                  className="admin-program-cover"
                >
                  <AdminCover
                    src={program.cover_url}
                    fallback={GOAL_IMAGES[program.goal ?? "fit"] ?? fitImage}
                    alt={program.title}
                    sizes="(max-width: 768px) 100vw, 360px"
                  />
                  <span className="admin-program-cover-badge">
                    {program.goal ? GOAL_LABELS[program.goal] : "تمرین"}
                  </span>
                </Link>

                <div className="admin-program-body">
                  <div className="admin-program-head">
                    <Link
                      href={`/admin/dashboard/programs/${program.id}`}
                      className="admin-program-title-link"
                    >
                      <h2 className="admin-program-title">{program.title}</h2>
                    </Link>
                    <StatusBadge tone={program.is_published ? "on" : "muted"}>
                      {program.is_published ? "منتشرشده" : "پیش‌نویس"}
                    </StatusBadge>
                  </div>
                  <p className="admin-program-desc">
                    {program.description ?? "توضیحی برای این برنامه ثبت نشده است."}
                  </p>

                  <div className="admin-program-meta">
                    <span>{program.coach_name ?? "مربی باشگاه"}</span>
                    <span>{LEVEL_LABELS[program.level] ?? "همه‌ی سطوح"}</span>
                  </div>

                  <div className="admin-program-stats">
                    <span>
                      <b>{faNum(program.dayCount)}</b>
                      روز
                    </span>
                    <span>
                      <b>{faNum(program.exerciseCount)}</b>
                      حرکت
                    </span>
                    <span>
                      <b>{faNum(program.assignedCount)}</b>
                      دانشجو
                    </span>
                  </div>

                  <div className="admin-program-actions">
                    <button
                      type="button"
                      onClick={() => setAssignTarget(program)}
                      className="admin-btn admin-btn-ghost admin-btn-sm flex-1"
                    >
                      <IconSend size={15} stroke={1.9} />
                      انتساب به دانشجو
                    </button>
                    <Link
                      href={`/admin/dashboard/programs/${program.id}`}
                      className="admin-btn admin-btn-soft admin-btn-sm"
                      aria-label="ویرایش برنامه"
                      title="ورود به برنامه"
                    >
                      <IconPencil size={15} stroke={1.9} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {pageCount > 1 && (
            <div className="admin-pagination admin-pagination-card">
              <span>
                {faNum(programs.length)} برنامه · صفحه‌ی {faNum(currentPage)} از{" "}
                {faNum(pageCount)}
              </span>
              <div className="admin-pagination-buttons">
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => setPage(number)}
                    data-active={number === currentPage ? "true" : "false"}
                    className="admin-page-btn"
                  >
                    {faNum(number)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {assignTarget && (
        <div className="admin-modal" role="dialog" aria-modal="true">
          <div className="admin-modal-card admin-card">
            <div className="admin-modal-head">
              <div>
                <p className="admin-table-name">{assignTarget.title}</p>
                <p className="admin-table-meta">انتساب برنامه به دانشجو</p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="admin-icon-btn"
                aria-label="بستن"
              >
                <IconX size={18} stroke={2} />
              </button>
            </div>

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
              disabled={pending || !studentId}
            >
              <IconSend size={16} stroke={1.9} />
              {pending ? "در حال انتساب…" : "انتساب برنامه"}
            </button>

            <Link
              href={`/admin/dashboard/programs/${assignTarget.id}`}
              className="admin-btn admin-btn-ghost w-full"
            >
              ورود به برنامه
              <IconChevronLeft size={15} stroke={2} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
