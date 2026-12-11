/** صفحه‌ی فهرست برنامه‌های تمرینی در پنل ادمین. */

import { Suspense } from "react";
import { connection } from 'next/server';
import {
  getAdminProgramBuilder,
  getAdminPrograms,
} from "@/src/lib/admin/queries";
import { ProgramsClient } from "./programs-client";

export const metadata = {
  title: "برنامه‌های تمرینی",
  description: "کاتالوگ برنامه‌های تمرینی و انتساب آن‌ها به دانشجویان",
};

export default function AdminProgramsPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <ProgramsContent />
    </Suspense>
  );
}

async function ProgramsContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const [programs, builder] = await Promise.all([
    getAdminPrograms(),
    getAdminProgramBuilder(),
  ]);
  return <ProgramsClient programs={programs} students={builder.students} />;
}
