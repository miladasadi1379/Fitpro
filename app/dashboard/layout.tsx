import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DashboardShell } from '../../src/components/main/dashboard/dashboard-shell';
import { DashboardShellSkeleton } from '../../src/components/main/dashboard/dashboard-shell-skeleton';
import {
    UserMenu,
    UserMenuSkeleton,
} from '../../src/components/main/dashboard/user-menu';
import {
    countUnreadNotifications,
    getViewer,
    listNotifications,
} from '../../src/lib/dashboard/queries';
import { PageSkeleton } from '../../src/components/main/dashboard/page-skeleton';
import { PendingOnboardingFlusher } from '../../src/components/main/dashboard/pending-onboarding-flusher';
import {
    NotificationBell,
    NotificationBellSkeleton,
} from '../../src/components/main/dashboard/notification-bell';

export const metadata: Metadata = {
    title: {
        default: 'داشبورد | FitPro',
        template: '%s | FitPro',
    },
    description: 'فیت پرو پنل مدیریت'
};

async function UserMenuSlot() {
    const viewer = await getViewer();
    return <UserMenu viewer={viewer} />;
}

async function NotificationsSlot() {
    const viewer = await getViewer();
    if (!viewer) return <NotificationBell initial={[]} unread={0} />;
    const [items, unread] = await Promise.all([
        listNotifications(viewer.id),
        countUnreadNotifications(viewer.id),
    ]);
    return <NotificationBell initial={items} unread={unread} />;
}

/**
 * لِی‌اوت داشبورد باید همگام بماند و دسترسی به داده‌ی درخواستی (نقش کاربر) را
 * داخل Suspense انجام دهد؛ در غیر این صورت با Cache Components، پیش‌رندر
 * صفحات زیرمجموعه با خطای «uncached data outside of <Suspense>» شکست می‌خورد.
 */
export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense fallback={<DashboardShellSkeleton />}>
            <DashboardLayoutContent>{children}</DashboardLayoutContent>
        </Suspense>
    );
}

async function DashboardLayoutContent({
    children,
}: {
    children: React.ReactNode;
}) {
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
