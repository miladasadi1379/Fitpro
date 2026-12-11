/** صفحه‌ی تنظیمات پنل ادمین. */

import { Suspense } from "react";
import { getAdminSettingsPage } from "@/src/lib/admin/queries";
import { SettingsClient } from "./settings-client";
import { connection } from 'next/server';

export const metadata = {
  title: "تنظیمات",
  description: "تنظیمات حساب ادمین و خلاصه‌ی داده‌ها",
};

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const data = await getAdminSettingsPage();
  if (!data) {
    return (
      <div className="admin-card p-6 text-center">
        <p className="admin-empty-title">اطلاعات حساب در دسترس نیست</p>
      </div>
    );
  }
  return <SettingsClient data={data} />;
}

