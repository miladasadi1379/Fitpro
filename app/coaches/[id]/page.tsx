/** صفحه پروفایل یک مربی همراه دوره‌هایش. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  IconArrowLeft,
  IconBarbell,
  IconBook,
  IconCalendarEvent,
  IconUserStar,
} from "@tabler/icons-react";

import { getCoachData } from "@/src/lib/dashboard/queries";
import { faNum } from "@/src/lib/dashboard/date";
import { TomanPrice } from "@/src/components/ui/toman-price";
import Breadcrumb from "@/src/components/ui/breadcrumb";
import type { CoachRow, ProgramRow } from "@/src/lib/dashboard/types";
import { pageMetadata, plainText } from "@/src/lib/site";
import { CoachDetailSkeleton } from "../coaches-skeleton";

/** عنوان و توضیح پروفایل از داده‌ی مربی ساخته می‌شود. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await connection();

  const { id } = await params;
  const data = await getCoachData(id);

  if (!data) {
    return { title: "مربی پیدا نشد", robots: { index: false, follow: false } };
  }

  const { coach, programs } = data;
  const specialty = coach.specialty ? `، ${coach.specialty}` : "";

  return pageMetadata({
    title: `${coach.full_name} — مربی فیت‌پرو`,
    description:
      plainText(coach.bio) ||
      `پروفایل ${coach.full_name}${specialty} در فیت‌پرو؛ ${faNum(programs.length)} دوره‌ی منتشرشده.`,
    path: `/coaches/${coach.id}`,
    image: coach.avatar_url || undefined,
    type: "profile",
  });
}

/** دریافت مربی از پارامتر مسیر و رندر پروفایل یا ۴۰۴. */
export default function CoachPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CoachDetailSkeleton />}>
      <CoachContent params={params} />
    </Suspense>
  );
}

async function CoachContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await params;
  const data = await getCoachData(id);
  if (!data) notFound();

  return <CoachProfile coach={data.coach} programs={data.programs} />;
}

/* ------------------------------------------------------------------ */

function CoachProfile({
  coach,
  programs,
}: {
  coach: CoachRow;
  programs: ProgramRow[];
}) {
  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-12 md:pt-32 md:mt-6 max-sm:mt-0 max-sm:mb-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <Breadcrumb
          items={[
            { label: "مربیان", href: "/coaches" },
            { label: coach.full_name },
          ]}
        />

        {/* پروفایل */}
        <section className="dash-card fp-glow overflow-hidden rounded-3xl">
          <div className="grid grid-cols-1 md:grid-cols-3">
            {/* عکس مربی — یک‌سوم کادر، تمام‌قد */}
            <div className="relative h-64 w-full overflow-hidden md:col-span-1 md:h-auto md:min-h-[19rem]">
              {coach.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coach.avatar_url}
                  alt={coach.full_name}
                  className="absolute inset-0 size-full object-cover"
                  decoding="async"
                />
              ) : (
                <span
                  aria-hidden
                  className="absolute inset-0 flex items-center justify-center bg-[var(--hero-accent)] text-6xl font-extrabold text-[var(--hero-accent-ink)]"
                >
                  {(coach.full_name.trim().charAt(0) || "م").toUpperCase()}
                </span>
              )}
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent md:bg-gradient-to-l"
              />
              <span className="absolute bottom-3 right-3 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white ring-1 ring-white/30 backdrop-blur-sm md:bottom-auto md:top-3 md:right-auto md:left-3">
                مربی
              </span>
            </div>

            <div className="min-w-0 p-6 md:col-span-2 md:p-8">
              <h4 className="dash-heading text-2xl font-extrabold md:text-3xl">
                {coach.full_name}
              </h4>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                {coach.specialty && (
                  <span className="dash-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold">
                    <IconUserStar size={13} stroke={1.9} />
                    {coach.specialty}
                  </span>
                )}
                {coach.field_of_study && (
                  <span className="dash-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold">
                    <IconBook size={13} stroke={1.9} />
                    {coach.field_of_study}
                  </span>
                )}
                {coach.age !== null && (
                  <span className="dash-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold">
                    <IconCalendarEvent size={13} stroke={1.9} />
                    {faNum(coach.age)} سال
                  </span>
                )}
                <span className="dash-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold">
                  <IconBarbell size={13} stroke={1.9} />
                  {faNum(programs.length)} دوره
                </span>
              </div>

              {coach.bio && (
                <p className="dash-muted mt-4 text-xs leading-relaxed md:text-sm">
                  {coach.bio}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* دوره‌های مربی */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="dash-heading flex items-center gap-2 text-base font-extrabold">
              <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
              دوره‌های منتشرشده
            </h2>
            <span className="dash-muted text-[11px]">
              {faNum(programs.length)} دوره
            </span>
          </div>

          {programs.length === 0 ? (
            <div className="dash-card rounded-2xl p-8 text-center">
              <p className="dash-muted text-sm">
                این مربی هنوز دوره‌ای منتشر نکرده است.
              </p>
              <Link
                href="/shop"
                className="dash-control mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[11px] font-bold"
              >
                رفتن به فروشگاه
                <IconArrowLeft size={14} stroke={2} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {programs.map((program) => (
                <CourseCard key={program.id} program={program} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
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

function CourseCard({ program }: { program: ProgramRow }) {
  const chips = [
    program.goal ? goalLabels[program.goal] : null,
    program.level ? levelLabels[program.level] : null,
    program.duration_weeks ? `${faNum(program.duration_weeks)} هفته` : null,
  ].filter(Boolean) as string[];

  return (
    <Link
      href={`/shop/program/${program.id}`}
      className="dash-card group flex flex-col overflow-hidden rounded-3xl transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_26px_50px_-30px_rgba(28,58,39,0.45)]"
    >
      <div
        className="relative h-28 overflow-hidden"
        style={
          program.cover_url
            ? {
                backgroundImage: `linear-gradient(180deg, rgba(5,15,10,0.15), rgba(5,15,10,0.6)), url(${program.cover_url})`,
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
          برنامه‌ی تمرینی
        </span>
        <div className="absolute inset-x-4 bottom-3">
          <h3 className="line-clamp-1 text-sm font-extrabold text-white drop-shadow-sm">
            {program.title}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="dash-muted line-clamp-2 min-h-[2.5rem] text-[11px] leading-relaxed">
          {program.description || "توضیحی برای این دوره ثبت نشده است."}
        </p>

        {chips.length > 0 && (
          <div className="dash-muted flex flex-wrap gap-1.5 text-[10px]">
            {chips.map((chip) => (
              <span key={chip} className="dash-chip rounded-md px-2 py-0.5">
                {chip}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--dash-line)] pt-3">
          <TomanPrice value={program.price_toman} className="dash-heading" />
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--hero-accent)]">
            مشاهده دوره
            <IconArrowLeft
              size={13}
              stroke={2}
              className="transition-transform duration-300 group-hover:-translate-x-1"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
