import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { DashboardShell } from "../../src/components/main/dashboard/dashboard-shell";
import { DashboardShellSkeleton } from "../../src/components/main/dashboard/dashboard-shell-skeleton";
import {
    UserMenu,
    UserMenuSkeleton,
} from "../../src/components/main/dashboard/user-menu";
import { getViewer } from "../../src/lib/dashboard/queries";

export const metadata: Metadata = {
    title: "پشتیبانی | FitPro",
    description: "پشتیبانی فیت پرو — تیکت‌ها، سوالات متداول و راه‌های ارتباط",
};

async function UserMenuSlot() {
    const viewer = await getViewer();
    return <UserMenu viewer={viewer} />;
}

export default function SupportLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<DashboardShellSkeleton />}>
            <SupportLayoutContent>{children}</SupportLayoutContent>
        </Suspense>
    );
}

async function SupportLayoutContent({ children }: { children: ReactNode }) {
    const viewer = await getViewer();

    return (
        <DashboardShell
            role={viewer?.profile?.role ?? null}
            userSlot={
                <Suspense fallback={<UserMenuSkeleton />}>
                    <UserMenuSlot />
                </Suspense>
            }
        >
            {children}
        </DashboardShell>
    );
}
