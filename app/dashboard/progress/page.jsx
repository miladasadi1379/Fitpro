/** صفحه پیشرفت: اندازه‌های بدن، رکوردها، گزارش‌های هفتگی و عکس‌ها. */
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProgressData, getViewer } from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { ProgressClient } from "./progress-client";
export const metadata = {
  title: "پیشرفت من",
  description: "روند وزن، اندازه‌های بدن، رکوردها و گزارش‌های هفتگی",
};
export default function ProgressPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProgressContent />
    </Suspense>
  );
}
async function ProgressContent() {
  // ادمین/مربی این صفحه را نمی‌بیند؛ مستقیم به داشبورد برگردانده می‌شود (هماهنگ با منوی پنج‌لینکی).
  const viewer = await getViewer();
  const role = viewer?.profile?.role;
  if (role === "admin" || role === "coach") redirect("/dashboard");
  const data = await getProgressData();
  if (!data) {
    return (
      <div className="dash-card rounded-2xl p-6 text-center">
        <p className="dash-heading font-bold">
          برای دیدن پیشرفت وارد حساب شوید.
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
  return <ProgressClient data={data} />;
}
