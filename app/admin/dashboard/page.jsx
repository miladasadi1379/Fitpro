/** صفحه‌ی داشبورد ادمین. */

import { Suspense } from "react";
import { connection } from 'next/server';
import { getAdminOverview, getAdminViewer } from "@/src/lib/admin/queries";
import { DashboardClient } from "./dashboard-client";

export const metadata = {
  title: "داشبورد",
  description: "نمای کلی دانشجویان، برنامه‌ها و فعالیت هفته",
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const [data, viewer] = await Promise.all([getAdminOverview(), getAdminViewer()]);
  if (!data) {
    return (
      <div className="admin-card p-6 text-center">
        <p className="admin-empty-title">داده‌ای برای نمایش نیست</p>
        <p className="admin-empty-text">دوباره وارد شو یا اتصال دیتابیس را بررسی کن.</p>
      </div>
    );
  }
  return <DashboardClient data={data} viewerName={viewer?.name ?? "مربی"} />;
}