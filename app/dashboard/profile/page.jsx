/** صفحه پروفایل: نشست کاربر را می‌خواند و به کلاینت پاس می‌دهد. */
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getProfilePageData } from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { ProfileClient } from "./profile-client";
export const metadata = {
  title: "پروفایل",
  description:
    "مدیریت اطلاعات شخصی، اهداف و مشخصات بدن، امنیت حساب و اعلان‌های فیت‌پرو",
};
export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
async function ProfileContent() {
  // رندر در زمان درخواست؛ بخشی از محتوای پروفایل از تاریخ امروز استفاده می‌کند.
  await connection();
  const data = await getProfilePageData();
  if (!data) {
    return (
      <div className="dash-card rounded-2xl p-6 text-center">
        <p className="dash-heading font-bold">
          برای دیدن پروفایل وارد حساب شوید.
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
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileClient
        profile={data.viewer.profile}
        email={data.viewer.email}
        notifications={data.notifications}
        latestMeasurement={data.latestMeasurement}
      />{" "}
    </Suspense>
  );
}
