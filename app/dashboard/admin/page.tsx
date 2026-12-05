import { Suspense } from "react";
import Link from "next/link";

import { getAdminData } from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { AdminClient } from "./admin-client";

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const data = await getAdminData();

  if (!data) {
    return (
      <div className="dash-card rounded-2xl p-8 text-center space-y-3">
        <h2 className="dash-heading text-base font-bold">دسترسی ندارید</h2>
        <p className="dash-muted text-xs">این بخش فقط برای مربی/ادمین است.</p>
        <Link href="/dashboard" className="btn-primary inline-block rounded-xl px-4 py-2 text-xs font-bold">
          بازگشت
        </Link>
      </div>
    );
  }

  return <AdminClient data={data} />;
}
