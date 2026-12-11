/** صفحه جزئیات برنامه/پست: روزهای هفته و حرکات هر روز. */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { IconArrowRight, IconBarbell, IconNews } from "@tabler/icons-react";
import { getAdminContentData, getViewer } from "@/src/lib/dashboard/queries";
import { faNum, formatToman, isoToJalali } from "@/src/lib/dashboard/date";
import { AdminDeleteButton } from "../../admin-studio";
const exerciseTypes = {
  strength: "قدرتی",
  hypertrophy: "حجمی",
  cardio: "هوازی",
  core: "شکم و مرکز بدن",
  flexibility: "کششی",
  warmup: "گرم‌کردن",
  cooldown: "سردکردن",
};
const categoryLabels = {
  movement: "حرکت تمرینی",
  injury: "آسیب ورزشی",
  tip: "نکته‌ی سلامت",
  nutrition: "تغذیه",
  equipment: "تجهیزات",
};
const goalLabels = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};
const levelLabels = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};
export default function AdminContentPage({ params }) {
  // با Cache Components، دسترسی زمان درخواست (نشست کاربر) باید داخل
  // <Suspense> باشد؛ وگرنه Next خطای blocking route می‌دهد.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminContent params={params} />
    </Suspense>
  );
}
async function AdminContent({ params }) {
  // این صفحه باید حتماً در زمان درخواست رندر شود؛ وگرنه ممکن است نسخه‌ی
  // پیش‌رندرشده بدون نشست کاربر سرو شود و «دسترسی ندارید» نشان دهد.
  await connection();
  const { kind, id } = await params;
  const viewer = await getViewer();
  if (!viewer) {
    redirect(
      `/login?next=${encodeURIComponent(`/dashboard/workouts/${kind}/${id}`)}`,
    );
  }
  const data = await getAdminContentData();
  if (!data) redirect("/dashboard/workouts");
  if (kind !== "post" && kind !== "program") notFound();
  const post =
    kind === "post" ? data.posts.find((item) => item.id === id) : undefined;
  const program =
    kind === "program"
      ? data.programs.find((item) => item.id === id)
      : undefined;
  if (!post && !program) notFound();
  const backLink = (label) => (
    <Link
      href="/dashboard/workouts"
      className="dash-muted inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition hover:bg-[var(--dash-chip-bg)]"
    >
      <IconArrowRight size={14} stroke={1.9} />
      {label}
    </Link>
  );
  if (post) {
    return (
      <>
        <section className="dash-card fp-glow rounded-3xl p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {backLink("برنامه‌های من")}
            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${
                  post.is_published
                    ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                    : "dash-control"
                }`}
              >
                {post.is_published ? "منتشرشده" : "پیش‌نویس"}
              </span>
            </div>
          </div>

          <span className="dash-chip mt-4 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-bold">
            <IconNews size={12} stroke={2} />
            {categoryLabels[post.category] ?? post.category}
          </span>

          <h1 className="dash-heading mt-3 text-xl font-extrabold md:text-2xl">
            {post.title}
          </h1>
          <p className="dash-muted mt-1.5 text-[12px]">
            {post.level
              ? (levelLabels[post.level] ?? post.level)
              : "همه‌ی سطوح"}{" "}
            · {isoToJalali(post.created_at.slice(0, 10))}
          </p>

          {post.description && (
            <p className="dash-muted mt-4 text-xs leading-relaxed">
              {post.description}
            </p>
          )}

          {post.content && (
            <div className="dash-card mt-5 whitespace-pre-line rounded-2xl p-4 text-xs leading-relaxed">
              {post.content}
            </div>
          )}

          {post.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="dash-chip rounded-md px-2 py-0.5 text-[12px]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-1.5 border-t border-[var(--dash-line)] pt-4">
            <Link
              href={`/dashboard/workouts?edit=post-${post.id}`}
              className="btn-primary rounded-xl px-4 py-2 text-[12px] font-bold"
            >
              ویرایش پست
            </Link>
            <AdminDeleteButton kind="post" id={post.id} title={post.title} />
          </div>
        </section>
      </>
    );
  }
  if (!program) notFound();
  return (
    <>
      <section className="dash-card fp-glow rounded-3xl p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {backLink("برنامه‌های من")}
          <span
            className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${
              program.is_published
                ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                : "dash-control"
            }`}
          >
            {program.is_published ? "منتشرشده" : "پیش‌نویس"}
          </span>
        </div>

        <span className="dash-chip mt-4 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-bold">
          <IconBarbell size={12} stroke={2} />
          برنامه‌ی تخصصی
        </span>

        <h1 className="dash-heading mt-3 text-xl font-extrabold md:text-2xl">
          {program.title}
        </h1>
        <p className="dash-muted mt-1.5 text-[12px]">
          {program.coach_name ? `مربی: ${program.coach_name} · ` : ""}
          {goalLabels[program.goal ?? ""] ?? "بدون هدف"} ·{" "}
          {levelLabels[program.level ?? ""] ?? "بدون سطح"}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="dash-chip rounded-md px-2 py-0.5 text-[12px]">
            {faNum(program.duration_weeks ?? 0)} هفته
          </span>
          <span className="dash-chip rounded-md px-2 py-0.5 text-[12px]">
            {faNum(program.sessions_count ?? 0)} جلسه
          </span>
          <span className="dash-chip rounded-md px-2 py-0.5 text-[12px]">
            {program.price_toman > 0
              ? formatToman(program.price_toman)
              : "رایگان"}
          </span>
          <span className="dash-chip rounded-md px-2 py-0.5 text-[12px]">
            {faNum(program.days.length)} روز برنامه
          </span>
        </div>

        {program.description && (
          <p className="dash-muted mt-4 text-xs leading-relaxed">
            {program.description}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-1.5 border-t border-[var(--dash-line)] pt-4">
          <Link
            href={`/dashboard/workouts?edit=program-${program.id}`}
            className="btn-primary rounded-xl px-4 py-2 text-[12px] font-bold"
          >
            ویرایش برنامه
          </Link>
          <AdminDeleteButton
            kind="program"
            id={program.id}
            title={program.title}
          />
        </div>
      </section>

      {program.days.length === 0 ? (
        <section className="dash-card rounded-2xl p-8 text-center">
          <p className="dash-muted text-xs">
            برای این برنامه روزی ثبت نشده است؛ با «ویرایش برنامه» روزها و
            حرکت‌ها را اضافه کنید.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {program.days.map(({ day, exercises }) => (
            <article key={day.id} className="dash-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--dash-line)] pb-3">
                <div>
                  <h3 className="dash-heading text-sm font-bold">
                    {day.label} — {day.focus}
                  </h3>
                  <p className="dash-muted mt-0.5 text-[12px]">
                    {day.is_rest
                      ? "روز استراحت"
                      : day.duration_min
                        ? `${faNum(day.duration_min)} دقیقه`
                        : "بدون مدت"}
                  </p>
                </div>
                <span className="dash-chip rounded-lg px-2 py-0.5 text-[12px] font-bold">
                  {faNum(exercises.length)} حرکت
                </span>
              </div>

              {exercises.length === 0 ? (
                <p className="dash-muted mt-3 text-[12px]">
                  حرکتی برای این روز ثبت نشده است.
                </p>
              ) : (
                <ul className="mt-1 divide-y divide-[var(--dash-line)]">
                  {exercises.map((exercise, index) => (
                    <li
                      key={exercise.id}
                      className="flex items-start gap-2.5 py-2.5"
                    >
                      <span className="dash-chip mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-[12px] font-bold">
                        {faNum(index + 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="dash-heading text-[12px] font-bold">
                          {exercise.name}
                        </p>
                        <p className="dash-muted text-[12px]">
                          {exerciseTypes[exercise.exercise_type ?? ""] ??
                            "بدون نوع"}{" "}
                          ·{" "}
                          {exercise.sets
                            ? `${faNum(exercise.sets)} ست`
                            : "بدون ست"}{" "}
                          × {exercise.reps ?? "—"}
                          {exercise.rest_seconds
                            ? ` · استراحت ${faNum(exercise.rest_seconds)} ثانیه`
                            : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
