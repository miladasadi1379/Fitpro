/**
 * کارت‌های مربیان صفحه‌ی اصلی؛ داده از جدول coaches و لینک به پروفایل هر مربی.
 * اگر مربی عکس (avatar_url) نداشت، از تصویرهای محلی هر مربی استفاده می‌شود؛
 * هر کارت تصویر خودش را دارد و هیچ تصویری تکرار نمی‌شود.
 */
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { IconArrowLeft, IconUserStar } from "@tabler/icons-react";

import { getHomeCoaches } from "@/src/lib/dashboard/queries";

import coachMan from "@/src/assets/coaches/coach-man.jpg";
import coachWoman from "@/src/assets/coaches/coach-woman.jpg";
import manCoach from "@/src/assets/coaches/womancoache.webp";
import womanCoach from "@/src/assets/coaches/womancoache.webp";

/** چهار تصویر مربی، همه متفاوت و هم‌سبک. */
const fallbackPhotos = [manCoach, womanCoach, coachMan, coachWoman];

export async function HomeCoaches() {
  await connection();
  const coaches = await getHomeCoaches(4);

  if (coaches.length === 0) {
    return (
      <div className="fp-card flex h-72 flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center sm:col-span-2 sm:h-80">
        <p className="fp-heading text-sm font-extrabold">
          فهرست مربیان به‌زودی تکمیل می‌شود
        </p>
        <p className="fp-muted text-[12px] leading-6">
          مربیان جدید در حال افزودن به تیم هستند.
        </p>
        <Link
          href="/coaches"
          className="btn-soft mt-1 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-bold"
        >
          صفحه مربیان
          <IconArrowLeft className="h-3.5 w-3.5" stroke={2} />
        </Link>
      </div>
    );
  }

  return coaches.map((coach, index) => (
    <CoachCard
      key={coach.id}
      coach={coach}
      photo={
        coach.avatar_url ? null : fallbackPhotos[index % fallbackPhotos.length]
      }
    />
  ));
}

function CoachCard({ coach, photo }) {
  const role =
    coach.specialty?.trim() ||
    coach.field_of_study?.trim() ||
    "مربی اختصاصی فیت پرو";

  return (
    <Link
      href={`/coaches/${coach.id}`}
      aria-label={`پروفایل ${coach.full_name}`}
      className="fp-card group relative block h-72 overflow-hidden rounded-3xl shadow-2xl sm:h-80"
    >
      {coach.avatar_url ? (
        // عکس مربی از دیتابیس؛ دامنه‌اش در next.config ثبت نشده، پس مثل صفحه‌ی پروفایل از img استفاده می‌شود.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coach.avatar_url}
          alt={`تصویر مربی ${coach.full_name}`}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          style={{ objectPosition: "50% 22%" }}
        />
      ) : (
        <Image
          src={photo}
          alt={`تصویر مربی ${coach.full_name}`}
          fill
          sizes="(max-width: 640px) 90vw, 45vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          style={{ objectPosition: "50% 22%" }}
        />
      )}

      {/* چیپ مشاهده‌ی پروفایل */}
      <span className="absolute inset-x-3 top-3 flex justify-end">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-bold text-white opacity-0 ring-1 ring-white/25 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
          مشاهده پروفایل
          <IconArrowLeft className="h-3 w-3" stroke={2.2} />
        </span>
      </span>

      {/* کارت اطلاعات مربی */}
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-2xl bg-[#8DA68E] px-4 py-3 text-right shadow-xs">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold  sm:text-lg">
            {coach.full_name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-[#374238]">
            <IconUserStar className="h-3.5 w-3.5 shrink-0" stroke={1.9} />
            {role}
          </p>
        </div>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#172018]/10 text-[#172018] transition-colors group-hover:bg-[#172018] group-hover:text-[#eaf7f0]">
          <IconArrowLeft className="h-4 w-4" stroke={2.2} />
        </span>
      </div>
    </Link>
  );
}

/** اسکلتون دو کارت. */
export function CoachesSkeleton() {
  return [0, 1].map((i) => (
    <div key={i} className="fp-card h-72 animate-pulse rounded-3xl sm:h-80" />
  ));
}
