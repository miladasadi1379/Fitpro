/** صفحه‌ی فهرست رژیم‌های غذایی در پنل ادمین. */

import { Suspense } from "react";
import { connection } from 'next/server';
import { getAdminNutritionPage } from "@/src/lib/admin/queries";
import { NutritionListClient } from "./nutrition-list-client";

export const metadata = {
  title: "برنامه‌های غذایی",
  description: "فهرست رژیم‌های غذایی باشگاه و ورود به ویرایش هر برنامه",
};

export default function AdminNutritionPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <NutritionContent />
    </Suspense>
  );
}

async function NutritionContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const data = await getAdminNutritionPage();
  return <NutritionListClient data={data} />;
}

