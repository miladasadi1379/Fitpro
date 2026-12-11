/** صفحه‌ی فهرست دانشجوها. */

import { Suspense } from "react";
import { getAdminStudents } from "@/src/lib/admin/queries";
import { StudentsClient } from "./students-client";
import { connection } from 'next/server';

export const metadata = {
  title: "دانشجویان",
  description: "مدیریت دانشجویان، انتساب برنامه و رژیم",
};

export default function AdminStudentsPage({ searchParams }) {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <StudentsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function StudentsContent({ searchParams }) {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const [params, data] = await Promise.all([searchParams, getAdminStudents()]);
  const q = typeof params.q === "string" ? params.q : "";
  // با تغییر عبارت جستجو، کلاینت دوباره ساخته می‌شود تا کادر جستجو همگام بماند.
  return <StudentsClient key={q} data={data} initialQuery={q} />;
}

