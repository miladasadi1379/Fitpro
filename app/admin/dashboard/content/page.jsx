/** صفحه‌ی مدیریت محتوا در پنل ادمین. */

import { Suspense } from "react";
import { getAdminContentPage } from "@/src/lib/admin/queries";
import { ContentClient } from "./content-client";
import { connection } from 'next/server';

export const metadata = {
  title: "مدیریت محتوا",
  description: "مدیریت مطالب کتابخانه‌ی فیتنس",
};

export default function AdminContentPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <ContentContent />
    </Suspense>
  );
}

async function ContentContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const data = await getAdminContentPage();
  return <ContentClient data={data} />;
}

