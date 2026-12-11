/** لِی‌اوت مشترک داشبورد: نقش کاربر، منوی کاربر، اعلان‌ها و پوسته. */
import { Suspense } from "react";
import { DashboardShell } from "../../src/components/main/dashboard/dashboard-shell";
import { DashboardShellSkeleton } from "../../src/components/main/dashboard/dashboard-shell-skeleton";
import {
  UserMenu,
  UserMenuSkeleton,
} from "../../src/components/main/dashboard/user-menu";
import {
  countUnreadNotifications,
  getViewer,
  listNotifications,
} from "../../src/lib/dashboard/queries";
import { getStudentChatNotifications } from "../../src/lib/dashboard/chat";
import { PageSkeleton } from "../../src/components/main/dashboard/page-skeleton";
import { PendingOnboardingFlusher } from "../../src/components/main/dashboard/pending-onboarding-flusher";
import {
  NotificationBell,
  NotificationBellSkeleton,
} from "../../src/components/main/dashboard/notification-bell";
export const metadata = {
  title: {
    default: "داشبورد",
    template: "%s | فیت‌پرو",
  },
  description: "داشبورد کاربری فیت‌پرو: برنامه‌ی تمرینی، تغذیه، پیشرفت و پیام‌ها.",
  // پنل کاربری خصوصی است و نباید ایندکس شود.
  robots: { index: false, follow: false },
};
async function UserMenuSlot() {
  const viewer = await getViewer();
  return <UserMenu viewer={viewer} />;
}
async function NotificationsSlot() {
  const viewer = await getViewer();
  if (!viewer) return <NotificationBell initial={[]} unread={0} />;
  const [items, unread, chatItems] = await Promise.all([
    listNotifications(viewer.id),
    countUnreadNotifications(viewer.id),
    getStudentChatNotifications(),
  ]);
  return <NotificationBell initial={items} unread={unread} chatItems={chatItems} />;
}
/**
 * لِی‌اوت داشبورد باید همگام بماند و دسترسی به داده‌ی درخواستی (نقش کاربر) را
 * داخل Suspense انجام دهد؛ در غیر این صورت با Cache Components، پیش‌رندر
 * صفحات زیرمجموعه با خطای «uncached data outside of <Suspense>» شکست می‌خورد.
 */
export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
async function DashboardLayoutContent({ children }) {
  const viewer = await getViewer();
  return (
    <DashboardShell
      role={viewer?.profile?.role ?? null}
      userSlot={
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenuSlot />
        </Suspense>
      }
      notificationsSlot={
        <Suspense fallback={<NotificationBellSkeleton />}>
          <NotificationsSlot />
        </Suspense>
      }
    >
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      <PendingOnboardingFlusher />
    </DashboardShell>
  );
}
