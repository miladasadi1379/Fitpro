/** صفحه‌ی جزئیات برنامه‌ی تمرینی در پنل ادمین. */

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from 'next/server';
import { getAdminProgramDetail } from "@/src/lib/admin/queries";
import { ProgramDetailClient } from "./program-detail-client";

export const metadata = {
  title: "جزئیات برنامه",
  description: "ویرایش روزها، حرکات و تصویر برنامه‌ی تمرینی",
};

export default function AdminProgramDetailPage({ params }) {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <ProgramDetailContent params={params} />
    </Suspense>
  );
}

async function ProgramDetailContent({ params }) {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const { id } = await params;
  const data = await getAdminProgramDetail(id);
  if (!data) notFound();
  return <ProgramDetailClient data={data} />;
}

