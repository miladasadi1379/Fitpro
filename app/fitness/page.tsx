/** صفحه کتابخانه فیتنس (حرکات، آسیب، نکات، تغذیه، تجهیزات). */
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { getFitnessContents } from "@/src/lib/dashboard/queries";
import { FitnessClient } from "./fitness-client";
import { FitnessSkeleton } from "./fitness-skeleton";
import { pageMetadata } from "@/src/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "کتابخانه فیتنس؛ حرکات، آسیب‌ها و نکات",
  description:
    "انواع حرکات تمرینی، آسیب‌های ورزشی و نکات سلامت با تصویر و توضیح کامل؛ راهنمای تمرین در خانه.",
  path: "/fitness",
});

/** خواندن فیلترها از searchParams و پاس دادن به کلاینت. */
export default function FitnessPage() {
  return (
    <Suspense fallback={<FitnessSkeleton />}>
      <FitnessContent />
    </Suspense>
  );
}

async function FitnessContent() {
  await connection();
  // کل مطالب منتشرشده را یک‌جا می‌گیریم تا جستجو/فیلتر/مرتب‌سازی روی کل دیتا
  // سمت کلاینت و بدون رفت‌وبرگشت اضافه انجام شود.
  const data = await getFitnessContents({ perPage: 200 });
  return <FitnessClient initialData={data} />;
}
