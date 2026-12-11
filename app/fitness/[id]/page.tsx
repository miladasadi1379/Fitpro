/** صفحه جزئیات یک مطلب فیتنس همراه مطالب مرتبط. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  IconArrowLeft,
  IconCalendarEvent,
  IconChevronLeft,
} from "@tabler/icons-react";

import {
  getFitnessContentById,
  getFitnessContents,
} from "@/src/lib/dashboard/queries";
import type { FitnessContentRow } from "@/src/lib/dashboard/types";
import { isoToJalali } from "@/src/lib/dashboard/date";
import { FitnessDetailSkeleton } from "../fitness-skeleton";
import Breadcrumb from "@/src/components/ui/breadcrumb";
import { pageMetadata, plainText } from "@/src/lib/site";
import { CATEGORY_META, LEVEL_LABELS } from "../fitness-meta";

/** عنوان و توضیح صفحه از خود مطلب ساخته می‌شود. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await connection();

  const { id } = await params;
  const item = await getFitnessContentById(id);

  if (!item) {
    return { title: "مطلب پیدا نشد", robots: { index: false, follow: false } };
  }

  return pageMetadata({
    title: item.title,
    description:
      plainText(item.description) ||
      plainText(item.content) ||
      "جزئیات کامل حرکات تمرینی، آسیب‌های ورزشی و نکات سلامت در فیت‌پرو.",
    path: `/fitness/${item.id}`,
    image: item.cover_url || undefined,
    type: "article",
    publishedTime: item.created_at,
    modifiedTime: item.updated_at,
    tags: item.tags,
  });
}

/** خواندن یک مطلب منتشرشده و مطالب مرتبط. */
export default function FitnessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<FitnessDetailSkeleton />}>
      <FitnessDetailContent params={params} />
    </Suspense>
  );
}

async function FitnessDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const item = await getFitnessContentById(id);
  if (!item) notFound();

  const relatedPage = await getFitnessContents({
    category: item.category,
    perPage: 200,
  });
  const related = relatedPage.items.filter((r) => r.id !== item.id).slice(0, 3);

  return <FitnessDetail item={item} related={related} />;
}

/* ------------------------------------------------------------------ */

function FitnessDetail({
  item,
  related,
}: {
  item: FitnessContentRow;
  related: FitnessContentRow[];
}) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;
  const level = item.level ? LEVEL_LABELS[item.level] : "همه سطوح";

  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:px-8 md:pb-12 md:pt-32 md:mt-6 max-sm:mt-0 max-sm:mb-10">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* بازگشت */}
        <Breadcrumb
          items={[{ label: "فیتنس", href: "/fitness" }, { label: item.title }]}
        />

        {/* هیرو */}
        <article className="dash-card overflow-hidden rounded-[2rem]">
          <div className="relative h-56 overflow-hidden md:h-72">
            {item.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.cover_url}
                alt={item.title}
                className="h-full w-full object-cover"
                loading="eager"
                decoding="async"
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
                    backgroundSize: "18px 18px",
                  }}
                />
                <Icon
                  size={72}
                  stroke={1.2}
                  className="relative text-white/85 drop-shadow-xl"
                />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

            <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-sm">
                <Icon size={13} stroke={2} />
                {meta.label}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-sm">
                سطح: {level}
              </span>
            </div>
          </div>

          <div className="p-6 md:p-9">
            <h1 className="dash-heading text-2xl font-extrabold leading-tight md:text-[2rem]">
              {item.title}
            </h1>

            {item.description && (
              <p className="dash-muted mt-3 text-sm leading-relaxed md:text-base">
                {item.description}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-md px-2.5 py-1 text-[10.5px] font-bold ${meta.soft}`}
                >
                  #{tag}
                </span>
              ))}
              <span className="ms-auto inline-flex items-center gap-1.5 text-[11px] text-[var(--dash-muted)]">
                <IconCalendarEvent size={13} stroke={1.9} />
                {faDigits(isoToJalali(item.created_at))}
              </span>
            </div>
          </div>
        </article>

        {/* متن کامل */}
        {item.content && (
          <section className="dash-card rounded-2xl p-6 md:p-9">
            <h2 className="dash-heading mb-4 flex items-center gap-2 text-lg font-extrabold">
              <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
              جزئیات کامل
            </h2>
            <RichContent content={item.content} />
          </section>
        )}

        {/* مطالب مرتبط */}
        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="dash-heading flex items-center gap-2 text-base font-extrabold">
              <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
              مطالب مشابه
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.map((row) => (
                <RelatedCard key={row.id} item={row} />
              ))}
            </div>
          </section>
        )}

        {/* بازگشت پایین */}
        <div className="flex justify-start">
          <Link
            href="/fitness"
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <IconChevronLeft size={16} stroke={2} />
            بازگشت به کتابخانه
          </Link>
        </div>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */

function faDigits(value: string) {
  return value.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

function RelatedCard({ item }: { item: FitnessContentRow }) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;

  return (
    <Link
      href={`/fitness/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--dash-line)] bg-[var(--dash-surface)] transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative h-24 overflow-hidden">
        {item.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.cover_url}
            alt={item.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ backgroundImage: meta.gradient }}
          >
            <Icon
              size={26}
              stroke={1.6}
              className="text-white/85 drop-shadow"
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <span className={`text-[9.5px] font-bold ${meta.ink}`}>
          {meta.label}
        </span>
        <h3 className="dash-heading line-clamp-2 text-[12.5px] font-bold leading-snug">
          {item.title}
        </h3>
        <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[10.5px] font-bold text-[var(--hero-accent)]">
          مطالعه
          <IconArrowLeft
            size={12}
            stroke={2}
            className="transition-transform duration-300 group-hover:-translate-x-1"
          />
        </span>
      </div>
    </Link>
  );
}

/**
 * محتوا را اگر HTML باشد رندر می‌کند، در غیر این صورت خطوط را به پاراگراف
 * تبدیل می‌کند تا متن ساده‌ی چندخطی درست نمایش داده شود.
 */ function RichContent({ content }: { content: string }) {
  const looksLikeHtml = /<[a-z][\s\S]*>/i.test(content);

  if (looksLikeHtml) {
    return (
      <div
        className="fitness-prose dash-muted text-[13.5px] leading-relaxed md:text-[15px]"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  const paragraphs = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4">
      {paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className="dash-muted whitespace-pre-line text-[13.5px] leading-relaxed md:text-[15px]"
        >
          {paragraph}
        </p>
      ))}
    </div>
  );
}
