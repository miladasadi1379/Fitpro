/** لِی‌اوت پشتیبانی؛ از همان پوسته‌ی داشبورد استفاده می‌کند. */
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
import { pageMetadata } from "../../src/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "پشتیبانی",
  description:
    "پشتیبانی فیت‌پرو — ثبت تیکت، پیگیری درخواست‌ها، سوالات متداول و راه‌های ارتباط با تیم.",
  path: "/support",
});

async function UserMenuSlot() {
  const viewer = await getViewer();
  return <UserMenu viewer={viewer} />;
}

/** پوسته‌ی پشتیبانی با نقش و منوی کاربر. */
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
