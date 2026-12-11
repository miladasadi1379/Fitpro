'use client'
import Link from "next/link";
import { useTheme, } from "next-themes"
import {
    IconUser, IconUserMinus, IconHome2, IconLogin, IconShoppingBag,
    IconLogout2, IconLayoutDashboard, IconBarbell, IconJumpRope
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ModeToggle } from '@/src/components/ui/toggle-theme'
import logoDark from '@/public/brand/fitpro-logo-white.svg'
import logoLight from '@/public/brand/fitpro-logo.svg'
import Image from "next/image";
import { createClient } from "@/src/utils/supabase/client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useCartCount } from "@/src/lib/cart";
import { useMounted } from "@/src/lib/use-mounted";
import { toast } from "sonner";

// یک نمونه‌ی مشترک؛ بیرون از بدنه‌ی کامپوننت تا هر رندر کلاینت جدید نسازد
const supabase = createClient()

export default function Nav() {
    const router = useRouter();
    const pathname = usePathname();
    const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const cartCount = useCartCount();
    const { resolvedTheme } = useTheme()
    // تم فقط در مرورگر معلوم است؛ تا پایان mount لوگوی روشن رندر می‌شود
    // تا خروجی سرور و کلاینت یکی بماند (خطای hydration)
    const mounted = useMounted()
    const cartLabel = cartCount > 0 ? `سبد خرید، ${cartCount} مورد` : "سبد خرید";

    // console.log('user:', user)
    useEffect(() => {
        let active = true;

        // کاربر فعلی را می‌گیریم؛ getUser به‌جای getSession امن است (توکن را اعتبارسنجی می‌کند)
        supabase.auth.getUser().then(({ data }) => {
            if (!active) return;
            setUser(data.user ?? null);
            setLoading(false);
        });

        // ورود/خروج در هر تب یا تب دیگر بلافاصله روی نوبار اثر بگذارد
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setUser(session?.user ?? null);
                setLoading(false);
            }
        );

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        setUser(null);
        toast.success('خارج شدید...')
        router.refresh();
    };
    const isDark = mounted && resolvedTheme === 'dark'
    const mobile = 'absolute top-9 left-4'
    return (
        <>
            {/* Navbar Pc Size */}
            <nav className="max-sm:hidden max-md:hidden max-sm:absolute  navbarTop navbar-shell BYekan font-bold p-5 rounded-full backdrop-blur-3xl bg-red-400">
                <div className="nav-content overflow-y-auto scroll-smooth text-xl">

                    <Link href="/" className="max-sm:hidden ">
                        <Image src={isDark ? logoDark : logoLight} width={150} height={150} alt="logo" className="m-1" />
                    </Link>
                    <ul className="nav-links text-2xl " aria-hidden="true" >
                        <li className="max-sm:flex max-sm:flex-1" >
                            <Link href="/" className="navLink text-xl dark:text-amber-50">صفحه اصلی</Link>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1">
                            <Link href="/shop" className="navLink text-xl dark:text-amber-50">دوره ها</Link>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1">
                            <Link href="/fitness" className="navLink text-xl dark:text-amber-50">فیتنس</Link>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1">
                            <Link href="/coaches" className="navLink text-xl dark:text-amber-50">مربیان</Link>
                        </li>
                    </ul>
                    <div className="flexC  ">
                        <ModeToggle />
                        <Button
                            aria-label={cartLabel}
                            title="سبد خرید"
                            variant='outline'
                            className="nav-btn relative ml-1 p-1 size-13 mr-1 rounded-4xl"
                            onClick={() => router.push("/shop#shop-cart")}
                        >
                            <IconShoppingBag className=" size-8" />
                            {cartCount > 0 && (
                                <Badge className=" size-6 absolute top-0 left-0 bgDarkG TextWG">
                                    {cartCount.toLocaleString("fa-IR")}
                                </Badge>
                            )}
                        </Button>
                        {
                            loading ? (
                                <div className="nav-btn ml-1 mr-1 size-13 rounded-4xl animate-pulse bg-muted" />
                            ) : user ? (
                                <MenuLogin user={user} onLogout={handleLogout} />
                            ) : (
                                <Link
                                    href='/login'
                                    className="nav-btn relative ml-1 p-2 mr-1 rounded-4xl"
                                >
                                    <IconUserMinus className=" size-8 TextDarkG" />
                                </Link>
                            )
                        }
                    </div>
                </div>
            </nav>

            {/* NavPhoneSize */}
            <nav className="md:hidden navbarB navbar-shell p-1 rounded-full overflow-hidden">
                <div className="nav-content overflow-hidden">
                    <ul className="nav-links TextDarkG w-full justify-center overflow-hidden gap-1">
                        <li className="flex justify-center">
                            <Link
                                href="/"
                                aria-current={isActive("/") ? "page" : undefined}
                                className={`nav-btn flex flex-col items-center justify-center gap-0.5 size-14 rounded-4xl overflow-hidden text-xs ${isActive("/") ? "bg-[var(--nav-accent-bg)] text-[var(--nav-accent-ink)]" : ""}`}
                            >
                                <IconHome2 className="size-8" />
                                <span>خانه</span>
                            </Link>
                        </li>
                        <li className="flex justify-center">
                            <Link
                                href="/fitness"
                                aria-current={isActive("/fitness") ? "page" : undefined}
                                className={`nav-btn flex flex-col items-center justify-center gap-0.5 size-14 rounded-4xl overflow-hidden text-xs ${isActive("/fitness") ? "bg-[var(--nav-accent-bg)] text-[var(--nav-accent-ink)]" : ""}`}
                            >
                                <IconBarbell className="size-8" />
                                <span>فیتنس</span>
                            </Link>
                        </li>
                        <li className="flex justify-center">
                            <Button
                                aria-label={cartLabel}
                                title="سبد خرید"
                                variant='outline'
                                className={`nav-btn relative flex flex-col items-center justify-center gap-0.5 size-14 rounded-4xl overflow-hidden text-xs ${isActive("/shop") ? "bg-[var(--nav-accent-bg)] text-[var(--nav-accent-ink)]" : ""}`}
                                onClick={() => router.push("/shop#shop-cart")}
                            >
                                <IconShoppingBag className="size-8" />
                                <span>فروشگاه</span>
                                {cartCount > 0 && (
                                    <Badge className="bgDarkG TextWG size-5 absolute top-0 left-0 text-[10px]">
                                        {cartCount.toLocaleString("fa-IR")}
                                    </Badge>
                                )}
                            </Button>
                        </li>

                        <li className="flex justify-center">
                            <ModeToggle
                                label="تم"
                                className="nav-btn relative flex flex-col items-center justify-center gap-0.5 size-14 rounded-4xl overflow-hidden text-xs hover:no-underline"
                                iconClassName="size-8"
                            />
                        </li>

                        <li className="flex justify-center">
                            {
                                loading ? (
                                    <div className="nav-btn size-14 rounded-4xl animate-pulse bg-muted" />
                                ) : user ? (
                                    <MenuLogin mobile={mobile} user={user} onLogout={handleLogout} />
                                ) : (
                                    <Link
                                        href='/login'
                                        className="nav-btn flex flex-col items-center justify-center gap-0.5 size-14 rounded-4xl overflow-hidden text-xs"
                                    >
                                        <IconLogin className="size-8 TextDarkG" />
                                        <span>ورود</span>
                                    </Link>
                                )
                            }
                        </li>
                    </ul>
                </div>
            </nav>
        </>
    );
}

// after login icon
export function MenuLogin({ onLogout }) {
    return (
        <DropdownMenu >
            <DropdownMenuTrigger render={
                <Button aria-label="پروفایل"
                    variant='outline'
                    className="nav-btn m-0 max-sm:flex max-sm:flex-col max-sm:items-center max-sm:justify-center max-sm:gap-0.5 max-sm:size-17 max-sm:overflow-hidden max-sm:text-xs md:size-13 rounded-4xl ">
                    <IconUser className="size-10 max-sm:size-8" />
                    <span className="md:hidden">پروفایل</span>
                </Button>

            } />
            <DropdownMenuContent className='shadow-2xl p-3 max-sm:min-w-sm  min-w-md max-sm:mb-5 md:mt-7 font-display hero-sudrface rounded-2xl navbar-shell max-sm:mx-4'>
                <DropdownMenuItem asChild className='nav-menu-item p-4 cursor-pointer flex justify-between'>
                    <Link href="/dashboard" className="flex w-full items-center justify-between">
                        داشبورد
                        <IconLayoutDashboard className=" size-8" />
                    </Link>
                </DropdownMenuItem >
                <DropdownMenuItem asChild className='nav-menu-item p-4 cursor-pointer flex justify-between'>
                    <Link href="/dashboard/workouts" className="flex w-full items-center justify-between">
                        برنامه های من
                        <IconJumpRope className=" size-8" />
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="nav-menu-sep" />
                <DropdownMenuItem
                    variant="destructive"
                    onClick={onLogout}
                    className='nav-menu-item nav-menu-danger p-4 mt-2 cursor-pointer flex justify-between'
                >
                    خروج از حساب
                    <IconLogout2 className=" size-8" />
                </DropdownMenuItem >
            </DropdownMenuContent>
        </DropdownMenu>
    )
}




// <div className="flex justify-center fixed  w-full top-0 left-0 z-20  start-0">
//             <nav className="     w-full   backdrop-blur-[5px]  border-1  rounded-4xl m-5 " >