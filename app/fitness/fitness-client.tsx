"use client";

/** کلاینت کتابخانه فیتنس: جست‌وجو، فیلتر دسته و صفحه‌بندی. */

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBarbell,
  IconBulb,
  IconChevronLeft,
  IconChevronRight,
  IconClipboardList,
  IconHeart,
  IconSalad,
  IconSearch,
  IconX,
} from "@tabler/icons-react";

import { faNum } from "@/src/lib/dashboard/date";
import type { FitnessContentPage } from "@/src/lib/dashboard/queries";
import Breadcrumb from "@/src/components/ui/breadcrumb";
import type { FitnessCategory } from "@/src/lib/dashboard/types";
import heroIllustration from "@/src/assets/home/fitpro-light-fitness-illustration.webp";
import { CATEGORY_META, LEVEL_LABELS } from "./fitness-meta";

/* ------------------------------------------------------------------ */
/* تنظیمات نمایش دسته‌بندی‌ها                                          */
/* ------------------------------------------------------------------ */

const SORTS = [
  { key: "newest", label: "جدیدترین" },
  { key: "title-asc", label: "الفبا (أ-ی)" },
  { key: "title-desc", label: "الفبا (ی-أ)" },
  { key: "category", label: "دسته‌بندی" },
] as const;

type SortKey = (typeof SORTS)[number]["key"];

const PER_PAGE = 8;

/* ------------------------------------------------------------------ */
/* انیمیشن ظاهر شدن کارت‌ها                                            */
/* ------------------------------------------------------------------ */

const cardStyle = `
  @keyframes fitFadeInUp {
    from { opacity: 0; transform: translateY(18px) scale(0.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .fit-card { animation: fitFadeInUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
  @media (prefers-reduced-motion: reduce) {
    .fit-card { animation: none; }
  }
`;

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                       */
/* ------------------------------------------------------------------ */

export function FitnessClient({
  initialData,
}: {
  initialData: FitnessContentPage;
}) {
  const items = initialData.items;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | FitnessCategory>("all");
  const [level, setLevel] = useState<
    "all" | "beginner" | "intermediate" | "advanced"
  >("all");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const item of items) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    const result = items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (level !== "all" && item.level !== level) return false;
      if (!term) return true;
      return (
        item.title.toLowerCase().includes(term) ||
        (item.description ?? "").toLowerCase().includes(term) ||
        (item.content ?? "").toLowerCase().includes(term) ||
        item.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    });

    const sorted = [...result];
    switch (sortKey) {
      case "title-asc":
        sorted.sort((a, b) => a.title.localeCompare(b.title, "fa"));
        break;
      case "title-desc":
        sorted.sort((a, b) => b.title.localeCompare(a.title, "fa"));
        break;
      case "category":
        sorted.sort(
          (a, b) =>
            a.category.localeCompare(b.category, "fa") ||
            a.title.localeCompare(b.title, "fa"),
        );
        break;
      default:
        sorted.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
    }
    return sorted;
  }, [items, search, category, level, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PER_PAGE;
  const pageItems = filtered.slice(start, start + PER_PAGE);

  const hasActiveFilter =
    Boolean(search.trim()) || category !== "all" || level !== "all";

  function scrollToList() {
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goToPage(next: number) {
    setPage(Math.min(Math.max(1, next), totalPages));
    scrollToList();
  }

  function pickCategory(next: "all" | FitnessCategory) {
    setCategory(next);
    setPage(1);
  }

  function pickLevel(next: "all" | "beginner" | "intermediate" | "advanced") {
    setLevel(next);
    setPage(1);
  }

  function pickSort(next: SortKey) {
    setSortKey(next);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setLevel("all");
    setPage(1);
  }

  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-12 md:pt-32 md:mt-6 max-sm:mt-0 max-sm:mb-10">
      <style dangerouslySetInnerHTML={{ __html: cardStyle }} />

      <div className="mx-auto max-w-6xl space-y-8">
        <Breadcrumb items={[{ label: "فیتنس" }]} />

        {/* ---------------------------------------------------------- */}
        {/* هیرو                                                       */}
        {/* ---------------------------------------------------------- */}
        <section className="hero-surface fp-glow relative overflow-hidden rounded-[2rem] p-6 md:p-10">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.22),transparent_70%)] blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 right-1/3 size-64 rounded-full bg-[radial-gradient(circle,rgba(141,166,142,0.25),transparent_70%)] blur-2xl"
          />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className="hero-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold">
                <IconHeart size={13} stroke={2.2} />
                کتابخانه‌ی فیتنس
              </span>

              <h1 className="hero-title mt-4 text-3xl font-extrabold leading-tight md:text-[2.6rem]">
                هر حرکت، آسیب و نکته را
                <br className="hidden sm:block" />
                <span className="hero-title-mark"> کامل بشناس</span>
              </h1>

              <p className="hero-sub mt-3 max-w-xl text-sm leading-relaxed md:text-base">
                مرجع تصویری حرکات تمرینی، آسیب‌های رایج ورزشی، نکات سلامت، رژیم
                و تغذیه و تجهیزات — با توضیح گام‌به‌گام تا هم درست تمرین کنی و
                هم از آسیب دور بمانی.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  onClick={scrollToList}
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
                >
                  <IconClipboardList size={17} stroke={2} />
                  شروع کاوش
                </button>
                <Link
                  href="/shop"
                  className="btn-soft inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
                >
                  برنامه‌های تمرینی
                  <IconChevronLeft size={16} stroke={2} />
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-sm">
              <div className="absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.18),transparent_70%)] blur-xl" />
              <Image
                src={heroIllustration}
                alt="ایلوستریتور فیتنس"
                priority
                className="relative h-auto w-full select-none object-contain drop-shadow-xl"
              />
            </div>
          </div>

          {/* آمار */}
          <div className="relative mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatCard
              icon={<IconClipboardList size={18} stroke={1.9} />}
              label="کل مطالب"
              value={faNum(items.length)}
            />
            <StatCard
              icon={<IconBarbell size={18} stroke={1.9} />}
              label="حرکات تمرینی"
              value={faNum(categoryCounts.movement ?? 0)}
            />
            <StatCard
              icon={<IconAlertTriangle size={18} stroke={1.9} />}
              label="آسیب‌های ورزشی"
              value={faNum(categoryCounts.injury ?? 0)}
            />
            <StatCard
              icon={<IconBulb size={18} stroke={1.9} />}
              label="نکات سلامت"
              value={faNum(categoryCounts.tip ?? 0)}
            />
            <StatCard
              icon={<IconSalad size={18} stroke={1.9} />}
              label="رژیم و تغذیه"
              value={faNum(categoryCounts.nutrition ?? 0)}
            />
          </div>
        </section>

        {/* ---------------------------------------------------------- */}
        {/* نوار ابزار: جستجو + مرتب‌سازی + دسته‌بندی                   */}
        {/* ---------------------------------------------------------- */}
        <section className="space-y-3">
          <div className="dash-card flex flex-col gap-3 rounded-2xl p-3 md:flex-row md:items-center md:justify-between">
            {/* جستجو */}
            <div className="relative w-full md:max-w-md">
              <IconSearch
                size={17}
                stroke={2}
                className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[var(--dash-muted)]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="جستجو در عنوان، توضیح و برچسب‌ها…"
                aria-label="جستجو در مطالب فیتنس"
                className="dash-control w-full rounded-xl py-2.5 pe-4 ps-10 text-[12px] outline-none transition focus:border-[var(--hero-accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--hero-accent)_25%,transparent)]"
              />
              {search && (
                <button
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  aria-label="پاک کردن جستجو"
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--dash-muted)] transition hover:text-red-500"
                >
                  <IconX size={16} stroke={2} />
                </button>
              )}
            </div>

            {/* مرتب‌سازی */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-1 text-[11px] font-bold text-[var(--dash-muted)]">
                مرتب‌سازی:
              </span>
              {SORTS.map((option) => {
                const active = sortKey === option.key;
                return (
                  <button
                    key={option.key}
                    onClick={() => pickSort(option.key)}
                    aria-pressed={active}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                      active
                        ? "bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)] ring-1 ring-[var(--dash-line)]"
                        : "text-[var(--dash-muted)] hover:bg-[var(--dash-chip-bg)]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* دسته‌بندی */}
          <div className="flex flex-wrap items-center gap-2">
            <CategoryChip
              active={category === "all"}
              onClick={() => pickCategory("all")}
              icon={<IconClipboardList size={14} stroke={2} />}
              label="همه"
              count={items.length}
            />
            {(Object.keys(CATEGORY_META) as FitnessCategory[]).map((key) => {
              const meta = CATEGORY_META[key];
              const Icon = meta.icon;
              return (
                <CategoryChip
                  key={key}
                  active={category === key}
                  onClick={() => pickCategory(key)}
                  icon={<Icon size={14} stroke={2} />}
                  label={meta.label}
                  count={categoryCounts[key] ?? 0}
                  activeClass="bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                />
              );
            })}
          </div>

          {/* سطح */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-1 text-[11px] font-bold text-[var(--dash-muted)]">
              سطح:
            </span>
            {[
              { key: "all" as const, label: "همه" },
              { key: "beginner" as const, label: LEVEL_LABELS.beginner },
              {
                key: "intermediate" as const,
                label: LEVEL_LABELS.intermediate,
              },
              { key: "advanced" as const, label: LEVEL_LABELS.advanced },
            ].map((option) => {
              const active = level === option.key;
              return (
                <button
                  key={option.key}
                  onClick={() => pickLevel(option.key)}
                  aria-pressed={active}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? "bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)] ring-1 ring-[var(--dash-line)]"
                      : "text-[var(--dash-muted)] hover:bg-[var(--dash-chip-bg)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* ---------------------------------------------------------- */}
        {/* لیست کارت‌ها                                                */}
        {/* ---------------------------------------------------------- */}
        <div ref={listRef} id="fitness-list" className="scroll-mt-28">
          {pageItems.length === 0 ? (
            <div className="dash-card flex flex-col items-center rounded-3xl px-6 py-20 text-center">
              <span className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[var(--dash-chip-bg)] text-[var(--dash-muted)]">
                <IconSearch size={30} stroke={1.8} />
              </span>
              <h2 className="dash-heading text-lg font-extrabold">
                مطلبی پیدا نشد
              </h2>
              <p className="dash-muted mt-1.5 max-w-sm text-sm leading-relaxed">
                با تغییر دسته‌بندی یا کلمات جستجو دوباره تلاش کن.
              </p>
              {hasActiveFilter && (
                <button
                  onClick={clearFilters}
                  className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  <IconX size={15} stroke={2} />
                  پاک کردن فیلترها
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {pageItems.map((item, index) => {
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;
                return (
                  <Link
                    key={item.id}
                    href={`/fitness/${item.id}`}
                    className="fit-card group relative flex flex-col overflow-hidden rounded-3xl border border-[var(--dash-line)] bg-[var(--dash-surface)] shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_55px_-28px_rgba(28,58,39,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hero-accent)]"
                    style={{ animationDelay: `${index * 0.06}s` }}
                  >
                    {/* کاور */}
                    <div className="relative h-44 overflow-hidden">
                      {item.cover_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.cover_url}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center"
                          style={{ backgroundImage: meta.gradient }}
                        >
                          <div
                            aria-hidden
                            className="absolute inset-0 opacity-30"
                            style={{
                              backgroundImage:
                                "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
                              backgroundSize: "16px 16px",
                            }}
                          />
                          <Icon
                            size={44}
                            stroke={1.4}
                            className="relative text-white/85 drop-shadow-lg"
                          />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                      <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-bold text-white ring-1 ring-white/25 backdrop-blur-sm">
                        <Icon size={12} stroke={2} />
                        {meta.label}
                      </span>

                      <h3 className="absolute inset-x-4 bottom-3 line-clamp-2 text-[15px] font-extrabold leading-snug text-white drop-shadow">
                        {item.title}
                      </h3>
                    </div>

                    {/* بدنه */}
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <p className="dash-muted line-clamp-2 min-h-[2.6rem] text-[11.5px] leading-relaxed">
                        {item.description ||
                          "توضیحی برای این مطلب ثبت نشده است."}
                      </p>

                      {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${meta.soft}`}
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-3">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--dash-line)] px-2.5 py-1 text-[10px] font-bold text-[var(--dash-muted)]">
                          <span
                            className={`size-1.5 rounded-full ${meta.ink} bg-current`}
                          />
                          {item.level ? LEVEL_LABELS[item.level] : "همه سطوح"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--hero-accent)]">
                          مطالعه
                          <IconArrowLeft
                            size={14}
                            stroke={2}
                            className="transition-transform duration-300 group-hover:-translate-x-1"
                          />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* ---------------------------------------------------------- */}
        {/* صفحه‌بندی                                                  */}
        {/* ---------------------------------------------------------- */}
        {filtered.length > PER_PAGE && (
          <nav
            aria-label="صفحه‌بندی مطالب فیتنس"
            className="dash-card flex flex-col items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:flex-row"
          >
            <p className="text-[11px] text-[var(--dash-muted)]">
              نمایش {faNum(start + 1)} تا{" "}
              {faNum(Math.min(start + PER_PAGE, filtered.length))} از{" "}
              {faNum(filtered.length)} مطلب
            </p>

            <div className="flex items-center gap-1">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="صفحه قبل"
                className="dash-control inline-flex size-9 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconChevronRight size={16} stroke={2} />
              </button>

              {pageNumbers(currentPage, totalPages).map((number, i, all) => (
                <span key={number} className="flex items-center gap-1">
                  {i > 0 && all[i - 1] !== number - 1 && (
                    <span className="px-0.5 text-[11px] text-[var(--dash-muted)]">
                      …
                    </span>
                  )}
                  <button
                    onClick={() => goToPage(number)}
                    aria-current={number === currentPage ? "page" : undefined}
                    className={`size-9 rounded-lg text-[11px] font-bold transition ${
                      number === currentPage
                        ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]"
                        : "dash-control hover:bg-[var(--dash-chip-bg)]"
                    }`}
                  >
                    {faNum(number)}
                  </button>
                </span>
              ))}

              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="صفحه بعد"
                className="dash-control inline-flex size-9 items-center justify-center rounded-lg transition hover:bg-[var(--dash-chip-bg)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconChevronLeft size={16} stroke={2} />
              </button>
            </div>
          </nav>
        )}
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* کامپوننت‌های کوچک                                                   */
/* ------------------------------------------------------------------ */

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactElement;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--dash-line)] bg-[var(--dash-surface)] p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--dash-chip-bg)] text-[var(--hero-accent)]">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="dash-heading block text-lg font-extrabold leading-none">
          {value}
        </span>
        <span className="mt-1 block truncate text-[10.5px] text-[var(--dash-muted)]">
          {label}
        </span>
      </span>
    </div>
  );
}

function CategoryChip({
  active,
  onClick,
  icon,
  label,
  count,
  activeClass,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactElement;
  label: string;
  count: number;
  activeClass?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold transition ${
        active
          ? (activeClass ??
            "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)] shadow-[var(--btn-glow)]")
          : "dash-control text-[var(--dash-muted)] hover:bg-[var(--dash-chip-bg)] hover:text-[var(--dash-chip-ink)]"
      }`}
    >
      {icon}
      {label}
      <span
        className={`rounded-full px-1.5 py-0.5 text-[9px] ${
          active ? "bg-black/15" : "bg-[var(--dash-chip-bg)]"
        }`}
      >
        {faNum(count)}
      </span>
    </button>
  );
}

function pageNumbers(current: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
}
