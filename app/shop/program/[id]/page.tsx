/** صفحه جزئیات دوره همراه امکان خرید. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  IconBarbell,
  IconCalendarEvent,
  IconChevronLeft,
  IconRepeat,
  IconTarget,
  IconUserStar,
} from "@tabler/icons-react";

import {
  getProgramDetail,
  getUserPurchases,
} from "@/src/lib/dashboard/queries";
import { faNum } from "@/src/lib/dashboard/date";
import { TomanPrice } from "@/src/components/ui/toman-price";
import Breadcrumb from "@/src/components/ui/breadcrumb";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  pageMetadata,
  plainText,
} from "@/src/lib/site";
import { ProgramPurchase } from "./program-purchase";
import { ProgramDetailSkeleton } from "./program-skeleton";

/** عنوان، توضیح و تصویر اشتراک‌گذاری از خود دوره ساخته می‌شود. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await connection();

  const { id } = await params;
  const data = await getProgramDetail(id);

  if (!data) {
    return { title: "دوره پیدا نشد", robots: { index: false, follow: false } };
  }

  return pageMetadata({
    title: data.program.title,
    description:
      plainText(data.program.description) ||
      `جزئیات دوره‌ی تمرینی ${data.program.title}، مربی و راهنمای خرید در فیت‌پرو.`,
    path: `/shop/program/${data.program.id}`,
    image: data.program.cover_url || undefined,
  });
}

const goalLabels: Record<string, string> = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

const levelLabels: Record<string, string> = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};

/** جزئیات دوره و وضعیت خرید کاربر. */
export default function ProgramPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProgramDetailSkeleton />}>
      <ProgramContent params={params} />
    </Suspense>
  );
}

async function ProgramContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await params;
  const [data, purchases] = await Promise.all([
    getProgramDetail(id),
    getUserPurchases(),
  ]);

  if (!data) notFound();

  const { program, coach, days } = data;
  const purchased = (purchases?.activeProgramIds ?? []).includes(program.id);

  /** داده‌ی ساختاریافته‌ی دوره برای موتورهای جستجو. */
  const courseJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: program.title,
    description: program.description || undefined,
    url: absoluteUrl(`/shop/program/${program.id}`),
    image: program.cover_url || undefined,
    provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    ...(coach
      ? { instructor: { "@type": "Person", name: coach.full_name } }
      : {}),
  };

  const chips = [
    program.goal ? goalLabels[program.goal] : null,
    program.level ? levelLabels[program.level] : null,
    program.duration_weeks ? `${faNum(program.duration_weeks)} هفته` : null,
    program.sessions_count ? `${faNum(program.sessions_count)} جلسه` : null,
  ].filter(Boolean) as string[];

  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-12 md:pt-32 md:mt-6 max-sm:mt-0 max-sm:mb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
      />

      <div className="mx-auto max-w-3xl space-y-6">
        <Breadcrumb
          items={[
            { label: "فروشگاه", href: "/shop" },
            { label: program.title },
          ]}
        />

        {/* هیرو */}
        <article className="dash-card overflow-hidden rounded-[2rem]">
          <div
            className="relative h-52 overflow-hidden md:h-64"
            style={
              program.cover_url
                ? {
                    backgroundImage: `linear-gradient(180deg, rgba(5,15,10,0.1), rgba(5,15,10,0.75)), url(${program.cover_url})`,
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
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            />
            <div className="absolute inset-x-5 bottom-5">
              <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-sm">
                برنامه‌ی تمرینی
              </span>
              <h1 className="mt-2 text-xl font-extrabold leading-tight text-white drop-shadow md:text-2xl">
                {program.title}
              </h1>
            </div>
          </div>

          <div className="p-6 md:p-8">
            {chips.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <span
                    key={chip}
                    className="dash-chip rounded-md px-2.5 py-1 text-[10.5px] font-bold"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}

            <p className="dash-muted text-sm leading-relaxed md:text-[15px]">
              {program.description || "توضیحی برای این دوره ثبت نشده است."}
            </p>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-[var(--dash-line)] pt-5">
              <div>
                <p className="dash-muted text-[10px]">قیمت دوره</p>
                <div className="mt-1.5">
                  <TomanPrice
                    value={program.price_toman}
                    size="lg"
                    className="dash-heading"
                  />
                </div>
              </div>

              <ProgramPurchase
                id={program.id}
                title={program.title}
                price={program.price_toman}
                coverUrl={program.cover_url}
                purchased={purchased}
              />
            </div>
          </div>
        </article>

        {/* مشخصات */}
        <section className="dash-card rounded-2xl p-6 md:p-8">
          <h2 className="dash-heading flex items-center gap-2 text-base font-extrabold">
            <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
            مشخصات دوره
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconTarget size={17} stroke={1.9} className="dash-muted" />
              <div>
                <p className="dash-muted text-[10px]">هدف</p>
                <p className="dash-heading text-[12px] font-bold">
                  {program.goal ? goalLabels[program.goal] : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconBarbell size={17} stroke={1.9} className="dash-muted" />
              <div>
                <p className="dash-muted text-[10px]">سطح</p>
                <p className="dash-heading text-[12px] font-bold">
                  {program.level ? levelLabels[program.level] : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconCalendarEvent
                size={17}
                stroke={1.9}
                className="dash-muted"
              />
              <div>
                <p className="dash-muted text-[10px]">مدت دوره</p>
                <p className="dash-heading text-[12px] font-bold">
                  {program.duration_weeks
                    ? `${faNum(program.duration_weeks)} هفته`
                    : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconRepeat size={17} stroke={1.9} className="dash-muted" />
              <div>
                <p className="dash-muted text-[10px]">تعداد جلسه</p>
                <p className="dash-heading text-[12px] font-bold">
                  {program.sessions_count
                    ? `${faNum(program.sessions_count)} جلسه`
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* برنامه‌ی هفتگی */}
        <section className="dash-card rounded-2xl p-6 md:p-8">
          <h2 className="dash-heading flex items-center gap-2 text-base font-extrabold">
            <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
            برنامه‌ی هفتگی
          </h2>

          {days.length === 0 ? (
            <p className="dash-muted mt-3 text-xs leading-relaxed">
              روزهای این دوره هنوز ثبت نشده است.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {days.map(({ day, exercises }) => (
                <div
                  key={day.id}
                  className="rounded-2xl border border-[var(--dash-line)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="dash-heading text-[13px] font-extrabold">
                      {day.label}
                      <span className="dash-muted font-bold">
                        {" "}
                        · {day.focus}
                      </span>
                    </p>
                    <div className="dash-muted flex flex-wrap items-center gap-2 text-[10px]">
                      {day.is_rest ? (
                        <span className="dash-chip rounded-md px-2 py-0.5">
                          استراحت
                        </span>
                      ) : (
                        day.duration_min && (
                          <span className="dash-chip rounded-md px-2 py-0.5">
                            {faNum(day.duration_min)} دقیقه
                          </span>
                        )
                      )}
                      {day.est_calories ? (
                        <span className="dash-chip rounded-md px-2 py-0.5">
                          {faNum(day.est_calories)} کالری
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {exercises.length > 0 && (
                    <ul className="mt-3 divide-y divide-[var(--dash-line)]">
                      {exercises.map((exercise) => (
                        <li
                          key={exercise.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 text-[11.5px]"
                        >
                          <span className="dash-heading font-bold">
                            {exercise.name}
                          </span>
                          <span className="dash-muted">
                            {[
                              exercise.sets
                                ? `${faNum(exercise.sets)} ست`
                                : null,
                              exercise.reps,
                              exercise.rest_seconds
                                ? `${faNum(exercise.rest_seconds)} ثانیه استراحت`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* مربی */}
        {coach && (
          <Link
            href={`/coaches/${coach.id}`}
            className="dash-card group flex items-center gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:shadow-[0_26px_50px_-30px_rgba(28,58,39,0.45)] md:p-5"
          >
            {coach.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coach.avatar_url}
                alt={coach.full_name}
                className="size-12 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--hero-accent)] text-lg font-extrabold text-[var(--hero-accent-ink)]"
              >
                {(coach.full_name.trim().charAt(0) || "م").toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="dash-muted flex items-center gap-1 text-[10px]">
                <IconUserStar size={12} stroke={1.9} />
                مربی دوره
              </p>
              <p className="dash-heading mt-0.5 truncate text-[13px] font-bold">
                {coach.full_name}
              </p>
              <p className="dash-muted truncate text-[10px]">
                {[coach.specialty, coach.field_of_study]
                  .filter(Boolean)
                  .join(" · ") || "مشاهده‌ی پروفایل مربی"}
              </p>
            </div>
            <IconChevronLeft
              size={18}
              stroke={2}
              className="dash-muted shrink-0 transition-transform duration-300 group-hover:-translate-x-1"
            />
          </Link>
        )}

        <div className="flex justify-start">
          <Link
            href="/shop#shop-list"
            className="dash-control inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <IconChevronLeft size={16} stroke={2} />
            دیدن بقیه‌ی دوره‌ها
          </Link>
        </div>
      </div>
    </main>
  );
}
