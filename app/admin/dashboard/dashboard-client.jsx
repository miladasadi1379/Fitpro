"use client";

/** نمای کلی داشبورد ادمین: آمار، نمودار و فید فعالیت. */

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconActivity,
  IconArrowLeft,
  IconBarbell,
  IconCalendarStats,
  IconChevronLeft,
  IconLeaf,
  IconPlus,
  IconSearch,
  IconTargetArrow,
  IconUsers,
} from "@tabler/icons-react";
import {
  ActivityChart,
  AdminAvatar,
  GOAL_LABELS,
  MiniBar,
  Pct,
  ProgressRing,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import { saveAdminNote } from "@/src/lib/admin/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
import leafImage from "@/src/assets/home/fitpro-light-fitness-illustration.webp";
// await connection();
// محاسبه بر اساس «امروز» سرور تا رندر سرور و کلاینت یکسان بماند.
function daysSince(iso, todayIso) {
  if (!iso || !todayIso) return 0;
  const start = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
  const now = new Date(`${todayIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((now - start) / 86_400_000));
}

function daysLeft(iso, todayIso) {
  if (!iso || !todayIso) return null;
  const end = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
  const now = new Date(`${todayIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - now) / 86_400_000));
}

export function DashboardClient({ data, viewerName }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [goal, setGoal] = useState("all");
  const [program, setProgram] = useState("all");
  const [selectedId, setSelectedId] = useState(data.students[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  const programTitles = useMemo(
    () =>
      [...new Set(data.students.map((student) => student.activeProgramTitle).filter(Boolean))],
    [data.students],
  );

  const filtered = useMemo(() => {
    const text = query.trim();
    return data.students.filter((student) => {
      if (goal !== "all" && student.goal !== goal) return false;
      if (program !== "all" && student.activeProgramTitle !== program) return false;
      if (!text) return true;
      return (
        student.name.includes(text) ||
        (student.phone ?? "").includes(text) ||
        (student.city ?? "").includes(text) ||
        (student.activeProgramTitle ?? "").includes(text)
      );
    });
  }, [data.students, goal, program, query]);

  const selected =
    data.students.find((student) => student.id === selectedId) ??
    filtered[0] ??
    data.students[0] ??
    null;

  const selectedMaxMinutes = Math.max(
    60,
    ...data.students.map((student) => student.minutes),
  );

  function handleNote(event) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveAdminNote(note);
      if (result.ok) {
        toast.success("یادداشت ذخیره شد.");
        setNote("");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="admin-dash-grid">
      <div className="admin-dash-main">
        {/* خوش‌آمدگویی */}
        <section className="admin-hero">
          <div className="admin-hero-text">
            <span className="admin-eyebrow">پنل مدیریت باشگاه</span>
            <h1 className="admin-hero-title">سلام {viewerName}!</h1>
            <p className="admin-hero-sub">
              امروز حال دانشجویان در مسیر سلامتی و پیشرفت خوب است. هر قدم کوچک،
              یک تغییر بزرگ است.
            </p>
            <div className="admin-hero-actions">
              <Link href="/admin/dashboard/programs/new" className="admin-btn admin-btn-primary">
                <IconPlus size={17} stroke={2.2} />
                برنامه‌ی جدید
              </Link>
              <Link href="/admin/dashboard/students" className="admin-btn admin-btn-ghost">
                مدیریت دانشجویان
                <IconArrowLeft size={16} stroke={2} />
              </Link>
            </div>
          </div>
          <Image
            src={leafImage}
            alt=""
            aria-hidden="true"
            className="admin-hero-art"
            priority
          />
        </section>

        {/* آمار کلی */}
        <section className="admin-stats-grid">
          <StatCard
            icon={IconUsers}
            label="کل دانشجویان"
            value={faNum(data.stats.students)}
            hint={`${faNum(data.stats.newStudents)} نفر جدید در ۷ روز`}
            tone="green"
          />
          <StatCard
            icon={IconBarbell}
            label="برنامه‌ی فعال"
            value={faNum(data.stats.activePrograms)}
            hint={`${faNum(data.programs.length)} برنامه در کاتالوگ`}
            tone="mint"
          />
          <StatCard
            icon={IconCalendarStats}
            label="جلسات امروز"
            value={faNum(data.stats.sessionsToday)}
            hint={`${faNum(data.stats.doneToday)} جلسه انجام شد`}
            tone="sky"
          />
          <StatCard
            icon={IconTargetArrow}
            label="میانگین تعهد"
            value={<Pct value={data.stats.adherence} />}
            hint={`${faNum(data.stats.contents)} مطلب منتشرشده`}
            tone="amber"
          />
        </section>

        {/* فیلترها */}
        <section className="admin-card md:admin-filter-bar max-sm:grid gap-1">
          <div className="admin-search-inline ">
            <IconSearch size={17} stroke={1.8} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جستجوی نام، شهر یا برنامه…"
              aria-label="جستجوی دانشجویان"
            />
          </div>

          <select
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            className="admin-select "
            aria-label="فیلتر هدف"
          >
            <option value="all">همه‌ی اهداف</option>
            {Object.entries(GOAL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={program}
            onChange={(event) => setProgram(event.target.value)}
            className="admin-select"
            aria-label="فیلتر برنامه"
          >
            <option value="all">همه‌ی برنامه‌ها</option>
            {programTitles.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>

          <span className="admin-filter-count">
            {faNum(filtered.length)} دانشجو
          </span>
        </section>

        {/* دانشجویان */}
        {filtered.length === 0 ? (
          <div className="admin-card admin-empty">
            <p className="admin-empty-title">دانشجویی با این فیلتر پیدا نشد</p>
            <p className="admin-empty-text">عبارت جستجو یا فیلترها را تغییر بده.</p>
          </div>
        ) : (
          <section className="admin-student-grid">
            {filtered.map((student) => {
              const active = student.id === selected?.id;
              return (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => setSelectedId(student.id)}
                  data-active={active ? "true" : "false"}
                  className="admin-student-card"
                >
                  <span className="admin-student-top">
                    <AdminAvatar
                      name={student.name}
                      src={student.avatarUrl}
                      size={54}
                      ring={active}
                    />
                    <span className="admin-student-id">
                      <span className="admin-student-name">{student.name}</span>
                      <span className="admin-student-goal">
                        {student.goal ? GOAL_LABELS[student.goal] : "بدون هدف ثبت‌شده"}
                      </span>
                      <span
                        className={`admin-status-dot ${student.activeProgramStatus === "active" ? "is-on" : ""
                          }`}
                      >
                        {student.activeProgramStatus === "active" ? "فعال" : "بدون برنامه"}
                      </span>
                    </span>
                  </span>

                  <span className="admin-student-progress">
                    <ProgressRing value={student.progress} size={58} />
                    <span className="admin-student-bar">
                      <span
                        className="admin-student-bar-fill"
                        style={{ width: `${Math.max(4, student.progress)}%` }}
                      />
                    </span>
                  </span>

                  <span className="admin-student-foot">
                    <span>
                      آخرین فعالیت:{" "}
                      {student.lastActivityOn ? isoToJalali(student.lastActivityOn) : "—"}
                    </span>
                    <span className="admin-student-sessions">
                      <IconBarbell size={13} stroke={1.8} />
                      {faNum(student.sessionsDone)} جلسه
                    </span>
                  </span>
                </button>
              );
            })}
          </section>
        )}
      </div>

      {/* ستون کناری */}
      <aside className="admin-dash-side">
        {selected ? (
          <section className="admin-card admin-detail">
            <div className="admin-detail-head">
              <AdminAvatar name={selected.name} src={selected.avatarUrl} size={62} ring />
              <div className="min-w-0">
                <p className="admin-detail-name">{selected.name}</p>
                <p className="admin-detail-goal">
                  {selected.goal ? GOAL_LABELS[selected.goal] : "بدون هدف"}
                </p>
              </div>
              <StatusBadge tone={selected.activeProgramStatus === "active" ? "on" : "muted"}>
                {selected.activeProgramStatus === "active" ? "فعال" : "غیرفعال"}
              </StatusBadge>
            </div>

            <div className="admin-detail-chips">
              <span>
                <b>{faNum(selected.weeklyDays ?? 0)}</b>
                جلسه در هفته
              </span>
              <span>
                <b>
                  {faNum(selected.sessionsDone)}/{faNum(selected.sessionsPlanned)}
                </b>
                جلسه انجام‌شده
              </span>
              <span>
                <b>
                  {selected.endsOn
                    ? `${faNum(daysLeft(selected.endsOn, data.today))} روز`
                    : "—"}
                </b>
                تا پایان برنامه
              </span>
            </div>

            <div className="admin-detail-body">
              <ProgressRing value={selected.progress} size={132} label="پیشرفت کلی" />
              <div className="admin-detail-bars">
                <MiniBar label="تعهد تمرین" value={selected.progress} />
                <MiniBar
                  label="دقایق تمرین"
                  value={(selected.minutes / selectedMaxMinutes) * 100}
                  tone="#38bdf8"
                />
                <MiniBar
                  label="جلسات انجام‌شده"
                  value={
                    selected.sessionsPlanned
                      ? (selected.sessionsDone / selected.sessionsPlanned) * 100
                      : 0
                  }
                  tone="#a78bfa"
                />
                <MiniBar
                  label="سابقه‌ی عضویت"
                  value={(daysSince(selected.joinedAt, data.today) / 90) * 100}
                  tone="#f59e0b"
                />
              </div>
            </div>

            <div className="admin-detail-foot">
              <span className="admin-chip">
                <IconLeaf size={13} stroke={1.9} />
                {selected.dietTitle ?? "رژیم فعال ندارد"}
              </span>
              <span className="admin-chip">
                <IconActivity size={13} stroke={1.9} />
                {selected.activeProgramTitle ?? "برنامه فعال ندارد"}
              </span>
            </div>

            <Link
              href={`/admin/dashboard/students?q=${encodeURIComponent(selected.name)}`}
              className="admin-btn admin-btn-ghost w-full"
            >
              مشاهده‌ی پروفایل کامل
              <IconChevronLeft size={16} stroke={2} />
            </Link>
          </section>
        ) : null}

        <section className="admin-card">
          <div className="admin-card-head">
            <h2 className="admin-card-title">فعالیت هفتگی</h2>
            <span className="admin-chip">۷ روز اخیر</span>
          </div>
          <ActivityChart data={data.activity} />
          <div className="admin-chart-guide">
            <span className="admin-chart-guide-line">
              <span className="admin-chart-guide-dot" />
              دقایق تمرین هر روز
            </span>
            <span className="admin-chart-guide-range">
              از {isoToJalali(data.activityStart)} تا {isoToJalali(data.today)}
            </span>
          </div>
          <p className="admin-chart-note">
            نمودار از هفت روز پیش شروع می‌شود؛ هر نقطه مجموع دقایق تمرین همان روز است
            و بالاتر بودن نقطه یعنی تمرین بیشتری در آن روز ثبت شده.
          </p>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2 className="admin-card-title">آخرین فعالیت‌ها</h2>
            <Link href="/admin/dashboard/reports" className="admin-link-mini">
              همه
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="admin-empty-text">هنوز فعالیتی ثبت نشده است.</p>
          ) : (
            <ul className="admin-feed">
              {data.recent.map((row) =>
                row.href ? (
                  <li key={row.id}>
                    <Link href={row.href} className="admin-feed-link">
                      <span className="admin-feed-dot" />
                      <span className="min-w-0">
                        <span className="admin-feed-title">{row.title}</span>
                        <span className="admin-feed-meta">{row.meta}</span>
                      </span>
                      <IconChevronLeft size={15} stroke={2} className="admin-feed-go" />
                    </Link>
                  </li>
                ) : (
                  <li key={row.id}>
                    <span className="admin-feed-dot" />
                    <span className="min-w-0">
                      <span className="admin-feed-title">{row.title}</span>
                      <span className="admin-feed-meta">{row.meta}</span>
                    </span>
                  </li>
                ),
              )}
            </ul>
          )}
        </section>

        <section className="admin-card admin-note-card">
          <div className="admin-card-head">
            <h2 className="admin-card-title">اهداف و یادداشت‌ها</h2>
            <IconLeaf size={16} stroke={1.8} />
          </div>
          <p className="admin-note-text">
            {data.note ??
              "هدف این هفته را بنویس تا در داشبورد دانشجویان بماند."}
          </p>
          <form onSubmit={handleNote} className="admin-note-form">
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder="یادداشت جدید برای این هفته…"
              aria-label="یادداشت جدید"
            />
            <button type="submit" className="admin-btn admin-btn-primary" disabled={pending}>
              {pending ? "ذخیره…" : "ذخیره"}
            </button>
          </form>
        </section>
      </aside>
    </div>
  );
}
