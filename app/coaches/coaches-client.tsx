"use client";

/** کلاینت فهرست مربیان: کارت‌ها، فیلتر و حالت خالی. */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  IconArrowLeft,
  IconArrowsSort,
  IconBarbell,
  IconChevronDown,
  IconSearch,
  IconUserStar,
  IconUsers,
  IconX,
} from "@tabler/icons-react";

import { faNum } from "@/src/lib/dashboard/date";
import type { CoachesData } from "@/src/lib/dashboard/queries";
import Breadcrumb from "@/src/components/ui/breadcrumb";

function CoachAvatar({
  name,
  avatarUrl,
  size = "size-12",
}: {
  name: string;
  avatarUrl: string | null;
  size?: string;
}) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        className={`${size} shrink-0 rounded-2xl object-cover ring-1 ring-[var(--dash-line)]`}
        loading="lazy"
        decoding="async"
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`${size} flex shrink-0 items-center justify-center rounded-2xl bg-[var(--hero-accent)] text-lg font-extrabold text-[var(--hero-accent-ink)]`}
    >
      {(name.trim().charAt(0) || "م").toUpperCase()}
    </span>
  );
}

const PAGE_SIZE = 6;

type CoachSort = "name" | "courses" | "age-asc" | "age-desc";

const SORT_OPTIONS: { value: CoachSort; label: string }[] = [
  { value: "name", label: "نام (الفبایی)" },
  { value: "courses", label: "بیشترین دوره" },
  { value: "age-asc", label: "کمترین سن" },
  { value: "age-desc", label: "بیشترین سن" },
];

/** نمایش کارت مربیان (سمت کلاینت). */
export function CoachesClient({ data }: { data: CoachesData }) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState<string | null>(null);
  const [sort, setSort] = useState<CoachSort>("name");
  const [page, setPage] = useState(1);

  const specialties = useMemo(() => {
    const set = new Set<string>();
    for (const coach of data.coaches) {
      const value = coach.specialty?.trim();
      if (value) set.add(value);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "fa"));
  }, [data.coaches]);

  const coaches = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const filtered = data.coaches.filter((coach) => {
      if (specialty && coach.specialty?.trim() !== specialty) return false;
      if (!needle) return true;

      return [coach.full_name, coach.specialty, coach.field_of_study, coach.bio]
        .filter(Boolean)
        .some((value) => (value as string).toLowerCase().includes(needle));
    });

    const byName = (a: { full_name: string }, b: { full_name: string }) =>
      a.full_name.localeCompare(b.full_name, "fa");

    return filtered.sort((a, b) => {
      if (sort === "courses")
        return b.coursesCount - a.coursesCount || byName(a, b);
      if (sort === "age-asc")
        return (a.age ?? 999) - (b.age ?? 999) || byName(a, b);
      if (sort === "age-desc")
        return (b.age ?? -1) - (a.age ?? -1) || byName(a, b);
      return byName(a, b);
    });
  }, [data.coaches, query, specialty, sort]);

  const totalPages = Math.max(1, Math.ceil(coaches.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = coaches.slice(start, start + PAGE_SIZE);

  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-10 md:pt-32 md:mt-6 max-sm:mt-0 max-sm:mb-10 fp-glow">
      <div className="mx-auto max-w-6xl space-y-6">
        <Breadcrumb items={[{ label: "مربیان" }]} />

        {/* هدر */}
        <section className="dash-card fp-glow relative overflow-hidden rounded-3xl p-6 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-xl">
              <span className="dash-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
                <IconUserStar size={13} stroke={2} />
                تیم مربیان FitPro
              </span>
              <h1 className="dash-heading mt-4 text-2xl font-extrabold leading-tight md:text-3xl">
                مربیان و دوره‌هایشان
              </h1>
              <p className="dash-muted mt-2 text-xs leading-relaxed md:text-sm">
                پروفایل مربی‌ها را ببین: تخصص، رشته‌ی تحصیلی و همه‌ی دوره‌هایی
                که منتشر کرده‌اند. روی هر مربی بزن تا وارد صفحه‌اش شوی.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/shop"
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  فروشگاه دوره‌ها
                  <IconArrowLeft size={15} />
                </Link>
                <a
                  href="#coaches-list"
                  className="dash-control inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  مشاهده‌ی مربیان
                </a>
              </div>
            </div>

            <div className="grid w-full max-w-xs grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-[var(--dash-line)] p-3">
                <span className="dash-chip flex size-8 items-center justify-center rounded-lg">
                  <IconUsers size={16} stroke={1.8} />
                </span>
                <p className="dash-heading mt-2 text-lg font-extrabold">
                  {faNum(data.coaches.length)}
                </p>
                <p className="dash-muted text-[10px]">مربی فعال</p>
              </div>
              <div className="rounded-2xl border border-[var(--dash-line)] p-3">
                <span className="dash-chip flex size-8 items-center justify-center rounded-lg">
                  <IconBarbell size={16} stroke={1.8} />
                </span>
                <p className="dash-heading mt-2 text-lg font-extrabold">
                  {faNum(data.totalCourses)}
                </p>
                <p className="dash-muted text-[10px]">دوره‌ی منتشرشده</p>
              </div>
            </div>
          </div>
        </section>

        {/* جستجو و فیلتر تخصص */}
        <div
          id="coaches-list"
          className="dash-card overflow-hidden rounded-3xl"
        >
          <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <IconSearch
                size={17}
                stroke={1.9}
                className="dash-muted pointer-events-none absolute inset-y-0 start-3.5 my-auto"
              />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="جستجوی نام مربی، تخصص یا رشته…"
                aria-label="جستجوی مربی"
                className="dash-control h-12 w-full rounded-2xl pe-10 ps-11 text-[12px] font-bold outline-none transition placeholder:font-normal placeholder:text-[var(--dash-muted)] focus:border-[var(--hero-accent)] focus:ring-2 focus:ring-[var(--hero-accent)]/25"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPage(1);
                  }}
                  aria-label="پاک کردن جستجو"
                  className="dash-muted absolute inset-y-0 end-2.5 my-auto flex size-7 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] hover:text-[var(--dash-heading)]"
                >
                  <IconX size={14} stroke={2.2} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="dash-control relative flex h-12 items-center gap-2 rounded-2xl pe-9 ps-3.5">
                <IconArrowsSort
                  size={16}
                  stroke={1.9}
                  className="dash-muted shrink-0"
                />
                <span className="dash-muted hidden text-[11px] font-bold sm:inline">
                  مرتب‌سازی
                </span>
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as CoachSort);
                    setPage(1);
                  }}
                  aria-label="مرتب‌سازی مربیان"
                  className="cursor-pointer appearance-none bg-transparent pe-1 text-[11px] font-extrabold outline-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      className="text-[#12271a]"
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
                <IconChevronDown
                  size={14}
                  stroke={2.2}
                  className="dash-muted pointer-events-none absolute inset-y-0 end-3 my-auto"
                />
              </label>
            </div>
          </div>

          {specialties.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--dash-line)] p-3.5">
              <button
                type="button"
                onClick={() => {
                  setSpecialty(null);
                  setPage(1);
                }}
                aria-pressed={specialty === null}
                className={`rounded-full px-3.5 py-2 text-[11px] font-bold transition ${
                  specialty === null
                    ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                    : "dash-muted hover:bg-[var(--dash-chip-bg)]"
                }`}
              >
                همه
                <span className="ms-1.5 text-[10px] opacity-70">
                  {faNum(data.coaches.length)}
                </span>
              </button>

              {specialties.map((value) => {
                const active = specialty === value;
                const count = data.coaches.filter(
                  (coach) => coach.specialty?.trim() === value,
                ).length;

                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setSpecialty(active ? null : value);
                      setPage(1);
                    }}
                    aria-pressed={active}
                    className={`rounded-full px-3.5 py-2 text-[11px] font-bold transition ${
                      active
                        ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                        : "dash-muted hover:bg-[var(--dash-chip-bg)]"
                    }`}
                  >
                    {value}
                    <span className="ms-1.5 text-[10px] opacity-70">
                      {faNum(count)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* کارت‌های مربی */}
        {coaches.length === 0 ? (
          <div className="dash-card rounded-2xl p-10 text-center">
            <p className="dash-muted text-sm">
              {data.coaches.length === 0
                ? "هنوز مربی‌ای ثبت نشده است."
                : "مربی‌ای با این جستجو پیدا نشد."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((coach) => (
              <Link
                key={coach.id}
                href={`/coaches/${coach.id}`}
                className="dash-card group flex flex-col overflow-hidden rounded-3xl transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_26px_50px_-30px_rgba(28,58,39,0.45)]"
              >
                {/* کاور */}
                <div
                  className="relative h-28 overflow-hidden"
                  style={
                    coach.coverUrl
                      ? {
                          backgroundImage: `linear-gradient(180deg, rgba(5,15,10,0.1), rgba(5,15,10,0.65)), url(${coach.coverUrl})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : {
                          backgroundImage:
                            "radial-gradient(120% 120% at 15% 0%, rgba(183,238,204,0.95) 0%, rgba(22,163,74,0.85) 45%, rgba(19,41,28,0.98) 100%)",
                        }
                  }
                >
                  <div
                    aria-hidden
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        "radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)",
                      backgroundSize: "14px 14px",
                    }}
                  />
                  <span className="absolute right-4 top-4 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white ring-1 ring-white/30 backdrop-blur-sm">
                    مربی
                  </span>
                  <div className="absolute inset-x-2 bottom-3">
                    <h2 className="line-clamp-1 text-sm font-extrabold text-white drop-shadow-sm">
                      {coach.full_name}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <CoachAvatar
                      name={coach.full_name}
                      avatarUrl={coach.avatar_url}
                    />
                    <div className="min-w-0">
                      <p className="dash-heading truncate text-[12px] font-bold">
                        {coach.specialty || "تخصص ثبت نشده"}
                      </p>
                      <p className="dash-muted truncate text-[10px]">
                        {[
                          coach.field_of_study,
                          coach.age !== null ? `سن ${faNum(coach.age)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "اطلاعات تحصیلی ثبت نشده"}
                      </p>
                    </div>
                  </div>

                  <p className="dash-muted line-clamp-2 min-h-[2.5rem] text-[11px] leading-relaxed">
                    {coach.bio || "توضیحی برای این مربی ثبت نشده است."}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-3">
                    <span className="dash-chip rounded-md px-2 py-0.5 text-[10px] font-bold">
                      {faNum(coach.coursesCount)} دوره
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--hero-accent)]">
                      مشاهده پروفایل
                      <IconArrowLeft
                        size={13}
                        stroke={2}
                        className="transition-transform duration-300 group-hover:-translate-x-1"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* صفحه‌بندی */}
        {totalPages > 1 && (
          <nav
            aria-label="صفحه‌بندی مربیان"
            className="dash-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3"
          >
            <p className="dash-muted text-[11px] font-bold">
              نمایش {faNum(start + 1)} تا{" "}
              {faNum(Math.min(start + PAGE_SIZE, coaches.length))} از{" "}
              {faNum(coaches.length)} مربی
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
                className="dash-control rounded-xl px-3 py-2 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
                قبلی
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => {
                  const active = pageNumber === currentPage;
                  return (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      aria-current={active ? "page" : undefined}
                      className={`size-9 rounded-xl text-[11px] font-extrabold transition ${
                        active
                          ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                          : "dash-control"
                      }`}
                    >
                      {faNum(pageNumber)}
                    </button>
                  );
                },
              )}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="dash-control rounded-xl px-3 py-2 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          </nav>
        )}
      </div>
    </main>
  );
}
