/** صفحه‌ی ساخت برنامه‌ی تمرینی جدید. */

import { Suspense } from "react";
import { getAdminProgramBuilder } from "@/src/lib/admin/queries";
import { ProgramBuilder } from "./program-builder";

export const metadata = {
  title: "ساخت و انتساب برنامه",
  description: "ساخت برنامه‌ی تمرینی اختصاصی و انتساب آن به دانشجو",
};

export default function NewProgramPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <NewProgramContent />
    </Suspense>
  );
}

async function NewProgramContent() {
  const data = await getAdminProgramBuilder();
  return <ProgramBuilder data={data} />;
}
