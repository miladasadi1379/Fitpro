/** صفحه برنامه‌های من: برای ادمین/مربی استودیوی محتوا، برای کاربر برنامه شخصی. */
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  getAdminContentData,
  getWorkoutsData,
} from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { WorkoutsClient } from "./workouts-client";
import { AdminStudio } from "./admin-studio";
export const metadata = {
  title: "برنامه‌های من",
  description: "برنامه تمرینی فعلی، جلسات هفته و سابقه دوره‌های قبلی",
};
export default function WorkoutsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkoutsContent />
    </Suspense>
  );
}
async function WorkoutsContent() {
  // رندر در زمان درخواست تا داده‌ی نقش/نشست کاربر از نسخه‌ی پیش‌رندرشده نیاید.
  await connection();
  // ادمین/مربی به‌جای برنامه‌ی شخصی، استودیوی پست‌ها و برنامه‌های تخصصی را می‌بیند.
  const adminData = await getAdminContentData();
  if (adminData) return <AdminStudio data={adminData} />;
  const data = await getWorkoutsData();
  if (!data) {
    return (
      <div className="dash-card rounded-2xl p-6 text-center">
        <p className="dash-heading font-bold">
          برای دیدن برنامه‌ها وارد حساب شوید.
        </p>
        <Link
          href="/login"
          className="btn-primary inline-block mt-4 rounded-xl px-4 py-2 text-sm font-bold"
        >
          ورود به حساب
        </Link>
      </div>
    );
  }
  return <WorkoutsClient data={data} />;
}
