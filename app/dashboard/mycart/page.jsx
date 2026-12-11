/** صفحه خریدهای من: سفارش‌ها، فاکتورها و دوره‌های خریداری‌شده. */
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getOrdersData, getViewer } from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { MyCartClient } from "./mycart-client";
export const metadata = {
  title: "خریدهای من",
  description: "دوره‌های فعال، سفارش‌های مکمل و فاکتورهای قبلی",
};
export default function MyCartPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MyCartContent />
    </Suspense>
  );
}
async function MyCartContent() {
  // ادمین/مربی این صفحه را نمی‌بیند؛ مستقیم به داشبورد برگردانده می‌شود (هماهنگ با منوی پنج‌لینکی).
  const viewer = await getViewer();
  const role = viewer?.profile?.role;
  if (role === "admin" || role === "coach") redirect("/dashboard");
  const data = await getOrdersData();
  if (!data) {
    return (
      <div className="dash-card rounded-2xl p-6 text-center">
        <p className="dash-heading font-bold">
          برای دیدن خریدها وارد حساب شوید.
        </p>
        <Link
          href="/login"
          className="btn-primary inline-block mt-4 rounded-xl px-4 py-2 text-sm font-bold"
        >
          ورود به حساب
        </Link>
      </div>
    );
  }
  return <MyCartClient data={data} />;
}
