/**
 * بخش برنامه‌های سکشن دو.
 * برنامه‌های واقعیِ منتشرشده را از Supabase می‌خواند و به گرید کلاینت می‌دهد.
 */
import { connection } from "next/server";

import { getHomePrograms } from "@/src/lib/dashboard/queries";
import { ProgramsGrid } from "./programs-grid";

export async function HomePrograms() {
  // داده هر درخواست تازه خوانده شود (هم‌راستا با الگوی صفحه‌ی فروشگاه)
  await connection();
  const programs = await getHomePrograms(3);
  return <ProgramsGrid programs={programs} />;
}

/** اسکلتون بارگذاری گرید برنامه‌ها. */
export function ProgramsSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="fp-card aspect-[4/5] animate-pulse rounded-[26px]"
        />
      ))}
    </div>
  );
}
