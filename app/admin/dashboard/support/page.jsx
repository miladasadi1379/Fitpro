/** صفحه‌ی پشتیبانی پنل ادمین. */

import { Suspense } from "react";
import { connection } from "next/server";
import { getAdminSupportPage } from "@/src/lib/admin/queries";
import { SupportClient } from "./support-client";

export const metadata = {
  title: "پشتیبانی",
  description: "تیکت‌های پشتیبانی کاربران و پاسخ ادمین",
};

export default function AdminSupportPage({ searchParams }) {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <SupportContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SupportContent({ searchParams }) {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const [params, data] = await Promise.all([
    searchParams,
    getAdminSupportPage(),
  ]);
  const ticket = typeof params.ticket === "string" ? params.ticket : "";
  return <SupportClient data={data} initialTicketId={ticket} />;
}
