/** صفحه فهرست مربیان؛ داده از Supabase و رندر سمت سرور. */
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { getCoachesData } from "@/src/lib/dashboard/queries";
import { CoachesClient } from "./coaches-client";
import { CoachesSkeleton } from "./coaches-skeleton";
import { pageMetadata } from "@/src/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "مربیان فیت‌پرو",
  description:
    "پروفایل مربی‌ها، تخصص، رشته‌ی تحصیلی و دوره‌های منتشرشده‌ی هر مربی در فیت‌پرو.",
  path: "/coaches",
});

/** فهرست مربیان فعال را از دیتابیس می‌خواند و به کلاینت می‌دهد. */
export default function CoachesPage() {
  return (
    <Suspense fallback={<CoachesSkeleton />}>
      <CoachesContent />
    </Suspense>
  );
}

async function CoachesContent() {
  await connection();
  const data = await getCoachesData();
  return <CoachesClient data={data} />;
}
