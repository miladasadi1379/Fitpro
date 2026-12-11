/** لِی‌اوت پنل ادمین: نقش، قفل رمز ادمین و پوسته‌ی ثابت. */
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminNotifications, getAdminViewer } from "@/src/lib/admin/queries";
import { isAdminUnlocked, isStaffRole } from "@/src/lib/admin/session";
import {
  AdminShell,
  AdminShellSkeleton,
} from "@/src/components/admin/admin-shell";
import { AdminGate } from "./gate-form";

export const metadata = {
  title: {
    default: "پنل ادمین",
    template: "%s | پنل ادمین فیت‌پرو",
  },
  description: "داشبورد مدیریت باشگاه: دانشجویان، برنامه‌ها، محتوا و گفتگوها",
  // پنل مدیریت خصوصی است و نباید ایندکس شود.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  // هیچ await ای اینجا نیست؛ داده‌ی نشست داخل Suspense خوانده می‌شود.
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}

async function AdminLayoutContent({ children }) {
  const viewer = await getAdminViewer();
  if (!viewer) redirect("/login?next=/admin/dashboard");

  // ادمین و مربی هر دو اجازه‌ی ورود دارند و فرقی بین نقششان نیست.
  if (!isStaffRole(viewer.role)) {
    return (
      <div className="admin-page BYekan admin-gate-page">
        <div aria-hidden="true" className="admin-mist">
          <span className="admin-blob admin-blob-1" />
          <span className="admin-blob admin-blob-2" />
          <span className="admin-blob admin-blob-3" />
        </div>
        <div className="admin-gate-card admin-card">
          <h1 className="admin-gate-title">دسترسی محدود است</h1>
          <p className="admin-gate-text">
            این پنل برای ادمین و مربی باشگاه است. با حساب ادمین یا مربی وارد شو یا
            به داشبورد خودت برگرد.
          </p>
          <Link href="/dashboard" className="admin-btn admin-btn-primary w-full">
            بازگشت به داشبورد
          </Link>
        </div>
      </div>
    );
  }

  const unlocked = await isAdminUnlocked(viewer.id);
  if (!unlocked) {
    return <AdminGate name={viewer.name} email={viewer.email} />;
  }

  const notifications = await getAdminNotifications();
  return (
    <AdminShell viewer={viewer} notifications={notifications}>
      {children}
    </AdminShell>
  );
}
