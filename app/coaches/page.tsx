import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { getCoachesData } from "@/src/lib/dashboard/queries";
import { CoachesClient } from "./coaches-client";
import { CoachesSkeleton } from "./coaches-skeleton";

export const metadata: Metadata = {
  title: "مربیان | FitPro",
  description: "پروفایل مربی‌ها، تخصص، رشته‌ی تحصیلی و دوره‌های منتشرشده",
};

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
