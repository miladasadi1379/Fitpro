/** صفحه‌ی جزئیات رژیم در پنل ادمین. */

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAdminNutritionPage } from "@/src/lib/admin/queries";
import { NutritionDetailClient } from "./nutrition-detail-client";
import { connection } from 'next/server';

export const metadata = {
  title: "ویرایش برنامه‌ی غذایی",
  description: "ویرایش روزها، وعده‌ها و آیتم‌های رژیم",
};

export default function AdminNutritionDetailPage({ params }) {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <NutritionDetailContent params={params} />
    </Suspense>
  );
}

async function NutritionDetailContent({ params }) {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const { id } = await params;
  const data = await getAdminNutritionPage();
  const plan = data.plans.find((row) => row.id === id);
  if (!plan) notFound();
  return <NutritionDetailClient data={data} plan={plan} />;
}

