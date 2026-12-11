/**
 * مطالب صفحه‌ی اصلی: آخرین پست‌های منتشرشده از جدول fitness_contents.
 * برای همه نمایش داده می‌شود، چه کاربر وارد شده باشد چه مهمان باشد.
 */
import { connection } from "next/server";
import Link from "next/link";
import { IconArrowLeft, IconCalendarEvent } from "@tabler/icons-react";

import { CATEGORY_META } from "@/app/fitness/fitness-meta";
import { getFitnessContents } from "@/src/lib/dashboard/queries";
import { isoToJalali } from "@/src/lib/dashboard/date";

export async function HomePosts({ limit = 6 }) {
  await connection();
  const { items } = await getFitnessContents({ perPage: limit });

  if (items.length === 0) {
    return (
      <div className="fp-card flex flex-col items-center justify-center gap-2 rounded-3xl p-8 text-center sm:col-span-2 lg:col-span-3">
        <p className="fp-heading text-sm font-extrabold">مطالب به‌زودی منتشر می‌شود</p>
        <p className="fp-muted text-[12px] leading-6">
          تازه‌ترین نکات تمرینی و تغذیه‌ای اینجا نمایش داده می‌شوند.
        </p>
      </div>
    );
  }

  return items.map((post) => <PostCard key={post.id} post={post} />);
}

function PostCard({ post }) {
  const meta = CATEGORY_META[post.category] ?? CATEGORY_META.tip;
  const Icon = meta.icon;

  return (
    <Link
      href={`/fitness/${post.id}`}
      className="fp-card group flex flex-col overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="relative h-40 w-full overflow-hidden">
        {post.cover_url ? (
          // عکس مطلب از دیتابیس؛ دامنه در next.config ثبت نشده، پس img استفاده می‌شود.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.cover_url}
            alt={post.title}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="block size-full"
            style={{ backgroundImage: meta.gradient }}
          />
        )}
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
          <Icon className="h-3.5 w-3.5" stroke={2} />
          {meta.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 text-right">
        <h3 className="fp-heading line-clamp-2 text-sm font-extrabold leading-6">
          {post.title}
        </h3>
        {post.description && (
          <p className="fp-muted line-clamp-2 text-[12px] leading-6">{post.description}</p>
        )}

        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="fp-meta inline-flex items-center gap-1 text-[11px]">
            <IconCalendarEvent className="h-3.5 w-3.5" stroke={1.9} />
            {isoToJalali(post.created_at?.slice(0, 10))}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--sage)]">
            مطالعه
            <IconArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" stroke={2.2} />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** اسکلتون سه کارت. */
export function PostsSkeleton() {
  return [0, 1, 2].map((i) => (
    <div key={i} className="fp-card h-64 animate-pulse rounded-3xl" />
  ));
}
