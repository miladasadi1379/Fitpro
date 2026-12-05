import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getNutritionData } from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { NutritionClient } from "./nutrition-client";

export const metadata: Metadata = {
  title: "تغذیه و رژیم",
  description: "برنامه غذایی روزانه، وعده‌ها، درشت‌مغذی‌ها و مصرف آب",
};

export default function NutritionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NutritionContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NutritionContent({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  const data = await getNutritionData(date);

  if (!data) {
    return (
      <div className="dash-card rounded-2xl p-6 text-center">
        <p className="dash-heading font-bold">برای دیدن رژیم وارد حساب شوید.</p>
        <Link
          href="/login"
          className="btn-primary inline-block mt-4 rounded-xl px-4 py-2 text-sm font-bold"
        >
          ورود به حساب
        </Link>
      </div>
    );
  }

  return <NutritionClient key={data.today} data={data} />;
}
