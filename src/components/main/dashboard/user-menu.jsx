"use client";

import Link from "next/link";
import {
  IconLogout,
  IconSettings,
  IconUser,
  IconDirection,
} from "@tabler/icons-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { signOutAction } from "@/src/lib/dashboard/actions";
export function UserMenu({ viewer }) {
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();
  function handleSignOut() {
    startSignOut(async () => {
      try {
        await signOutAction();
      } catch {
        toast.error("خروج از حساب انجام نشد؛ دوباره تلاش کنید.");
      } finally {
        router.push("/login");
        router.refresh();
      }
    });
  }
  const name =
    viewer?.profile?.full_name?.trim() ||
    viewer?.email?.split("@")[0] ||
    "کاربر فیت‌پرو";
  const initial = name.trim().charAt(0) || "ف";
  const email = viewer?.email ?? "—";
  const avatarUrl = viewer?.profile?.avatar_url ?? undefined;
  // ادمین/مربی در منوی پروفایل لینک «تنظیمات بدن و اهداف» را نمی‌بیند.
  const isStaff =
    viewer?.profile?.role === "admin" || viewer?.profile?.role === "coach";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 md:gap-3 p-1  md:p-2.5 rounded transition-colors text-right outline-none">
          <Avatar className="h-9 w-9 md:h-11 md:w-11 border-2 border-[var(--hero-accent)]">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
            <AvatarFallback className="dash-chip font-bold">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="hidden md:block text-center leading-tight">
            <span className="block text-xs font-bold  mb-1">{name}</span>
            <span className="block text-[12px]  Inter" dir="ltr">
              {email}
            </span>
          </span>
          <IconDirection
            size={22}
            stroke={1.8}
            className="shrink-0 max-sm:hidden"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-60 p-5 BYekan bg-background  border"
      >
        <DropdownMenuLabel className="dash-muted font-normal text-xs mx-2">
          حساب کاربری
        </DropdownMenuLabel>
        <DropdownMenuSeparator className=" gap-2" />
        <DropdownMenuItem
          asChild
          className="nav-menu-item gap-2 cursor-pointer p-3 mt-2"
        >
          <Link href="/dashboard/profile">
            <IconUser size={18} />
            <span>مشاهده پروفایل</span>
          </Link>
        </DropdownMenuItem>
        {isStaff ? null : (
          <DropdownMenuItem
            asChild
            className="nav-menu-item gap-2 cursor-pointer p-3"
          >
            <Link href="/dashboard/profile#body">
              <IconSettings size={18} />
              <span>تنظیمات بدن و اهداف</span>
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          onClick={handleSignOut}
          disabled={signingOut}
          className="nav-menu-item nav-menu-danger gap-2 cursor-pointer p-3"
        >
          <IconLogout size={18} />
          <span>خروج از حساب</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function UserMenuSkeleton() {
  return (
    <div className="flex items-center gap-2 md:gap-3 p-1 md:p-1.5">
      <span className="hidden md:block h-8 w-24 rounded-lg bg-[var(--dash-chip-bg)] animate-pulse" />
      <span className="h-9 w-9 md:h-11 md:w-11 rounded-full bg-[var(--dash-chip-bg)] animate-pulse" />
    </div>
  );
}
