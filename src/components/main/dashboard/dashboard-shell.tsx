"use client";
import Image from "next/image"

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import DateObject from "react-date-object";
import { Button } from "@/components/ui/button"
import { ModeToggle } from '@/src/components/ui/toggle-theme';
import {
    IconHome, IconBarbell, IconToolsKitchen2, IconChartLine, IconHelpCircle,
    IconCalendar, IconBell, IconUser, IconShoppingBagCheck, IconShieldCheck
} from "@tabler/icons-react";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTheme } from "next-themes";
import logoDark from '@/public/brand/fitpro-logo-white.svg'
import logoLight from '@/public/brand/fitpro-logo.svg'


const menuItems = [
    { id: "dashboard", label: "داشبورد", href: "/dashboard", icon: IconHome },
    { id: "profile", label: "پروفایل", href: "/dashboard/profile", icon: IconUser },
    { id: "workouts", label: "برنامه‌های من", href: "/dashboard/workouts", icon: IconBarbell },
    { id: "product", label: "خرید های من", href: "/dashboard/mycart", icon: IconShoppingBagCheck },
    { id: "nutrition", label: "تغذیه و رژیم", href: "/dashboard/nutrition", icon: IconToolsKitchen2 },
    { id: "progress", label: "پیشرفت من", href: "/dashboard/progress", icon: IconChartLine },
    { id: "shop", label: "فروشگاه", href: "/shop", icon: IconShoppingBagCheck },
    { id: "admin", label: "مربی/ادمین", href: "/dashboard/admin", icon: IconShieldCheck },
    { id: "support", label: "پشتیبانی", href: "/support", icon: IconHelpCircle },
];

// منوی ادمین/مربی: «داشبورد» هم مثل بقیهٔ لینک‌ها از سایدبار حذف شده و فقط
// «پروفایل»، «برنامه‌های من»، «پشتیبانی» + «بازگشت» پایین سایدبار می‌ماند.
const STAFF_MENU = menuItems.filter((item) =>
    ["profile", "workouts", "support"].includes(item.id)
);

const STAFF_ROLES = new Set(["admin", "coach"]);

// تشخیص mount شدن بدون setState در effect (سازگار با React Compiler)
const subscribeNoop = () => () => {};
const readMounted = () => true;
const readServerMounted = () => false;

function useMounted() {
    return useSyncExternalStore(subscribeNoop, readMounted, readServerMounted);
}

function isStaffRole(role?: string | null) {
    return STAFF_ROLES.has((role ?? "").trim().toLowerCase());
}

export function DashboardShell({
    children,
    userSlot,
    notificationsSlot,
    role,
}: {
    children: React.ReactNode;
    userSlot: React.ReactNode;
    notificationsSlot?: React.ReactNode;
    role?: string | null;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const { resolvedTheme } = useTheme()
    const mounted = useMounted()

    // تاریخ فقط روی کلاینت ساخته می‌شود تا در رندر سرور مقدار ناپایدار نداشته باشیم.
    const initialDate = useMemo(
        () =>
            mounted
                ? new DateObject({ calendar: persian, locale: persian_fa })
                : null,
        [mounted]
    );
    const [pickedDate, setPickedDate] = useState<DateObject | null>(null);
    const selectedDate = pickedDate ?? initialDate;

    const isDark = mounted && resolvedTheme === 'light'
    // کاربر معمولی لینک «مربی/ادمین» را حتی در DOM نمی‌بیند.
    const visibleMenu = isStaffRole(role)
        ? STAFF_MENU
        : menuItems.filter((item) => item.id !== 'admin')

    return (
        <div className="shadow-2x dash-page min-h-screen flex selection:bg-[var(--hero-accent)] selection:text-[var(--hero-accent-ink)] BYekan">
            {/* سایدبار ثابت سمت راست */}
            <aside className="shadow-2xl dash-side w-16 md:w-64 shrink-0 flex flex-col py-6 sticky top-0 h-screen transition-all duration-300 z-30 print:hidden ">
                <div className="px-3 md:px-6 mb-10 flex items-center justify-center md:justify-start max-sm:hidden">
                    <Link
                        href="/"
                        className=" text-xl md:text-2xl font-extrabold  Inter"
                    >
                        <Image src={isDark ? logoDark : logoLight} width={150} height={150} alt="logodashboard" className="m-1" />
                    </Link>
                </div>

                <nav className="flex-1 flex flex-col gap-2 px-2 md:px-1 ">
                    {visibleMenu.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                            item.href === pathname
                                ? true
                                : item.href === "/"
                                    ? pathname === "/"
                                    : item.href === "/dashboard"
                                        ? pathname === "/dashboard"
                                        : pathname.startsWith(item.href);

                        return (
                            <Tooltip key={item.id}>
                                <TooltipTrigger >
                                    <Link
                                        href={item.href}
                                        data-active={isActive ? "true" : "false"}
                                        className="dash-link w-full flex items-center justify-center md:justify-start gap-3 px-3 py-3 "
                                    >
                                        <Icon size={22} stroke={1.8} className="shrink-0" />
                                        <span className="hidden md:inline text-sm">{item.label}</span>
                                    </Link>
                                </TooltipTrigger>
                                <TooltipContent
                                    side="left"
                                    className="dash-tip md:hidden font-medium"
                                >
                                    {item.label}
                                </TooltipContent>
                            </Tooltip>
                        );
                    })}
                </nav>
                <div>
                    <div className="flexC">
                        {userSlot}
                    </div>
                </div>
            </aside>

            {/* ستون سمت چپ: هدر ثابت + محتوای متغیر صفحات */}
            <div className="flex-1 flex flex-col min-w-0  rounded-xl md:m-3 max-sm:m-2 shadow-2xl">
                <header className="px-4 md:px-8 pt-6 pb-4 print:hidden">
                    <div className="max-w-7xl mx-auto flex flex-nowrap items-center justify-between gap-2 md:gap-4 border-b-2 mb-2 pb-2">
                        <Popover>
                            <PopoverTrigger asChild>
                                <button
                                    className="bg-transparent border border-gray-300 dark:border-forest flex shrink-0 items-center gap-1.5 md:gap-2 px-2 py-1.5 md:px-3.5 md:py-2.5 rounded-xl text-[10px] md:text-sm whitespace-nowrap"
                                >
                                    <IconCalendar className="text-[var(--hero-accent)] size-4 md:size-[30px]" />
                                    <span>
                                        {selectedDate
                                            ? selectedDate.format("YYYY/MM/DD")
                                            : "تاریخ روز"}
                                    </span>
                                </button>
                            </PopoverTrigger>
                            <PopoverContent
                                align="end"
                                className="dash-pop w-auto p-0 shadow-2xl bg-transparent backdrop-blur-2xl"
                            >
                                <DatePicker
                                    value={selectedDate}
                                    onChange={(date) => {
                                        setPickedDate(date);
                                        if (!date) return;
                                        const js = date.toDate();
                                        const iso = new Intl.DateTimeFormat("en-CA", {
                                            timeZone: "Asia/Tehran",
                                            year: "numeric",
                                            month: "2-digit",
                                            day: "2-digit",
                                        }).format(js);
                                        if (pathname === "/dashboard") {
                                            router.push(`/dashboard?date=${iso}`);
                                        }
                                    }}
                                    calendar={persian}
                                    locale={persian_fa}
                                    calendarPosition="bottom-left"
                                    className="green-dark-calendar   BYekan border shadow-2xl bg-transparent backdrop-blur-2xl"
                                />
                            </PopoverContent>
                        </Popover>
                        <div className="flex shrink-0 items-center gap-1.5 md:gap-2.5 ">


                            {notificationsSlot ?? (
                                <Button
                                    variant='ghost'
                                    aria-label="اعلان‌ها"
                                    className="nav-btn size-9 md:size-13 p-1.5 md:p-2.5 rounded-4xl shrink-0  "
                                >
                                    <IconBell className="size-5 md:size-8 max-sm:size-15" />
                                </Button>
                            )}
                            <ModeToggle />
                        </div>
                    </div>
                </header>

                <main className="flex-1 px-4 md:px-8 pb-8 pt-2 ">
                    <div className="max-w-7xl mx-auto space-y-6 fp-glow">{children}</div>
                </main>
            </div>
        </div>
    );
}