'use client'
import Link from "next/link";
import { useTheme, } from "next-themes"
import { IconUser, IconUserMinus, IconHome2, IconLogin, IconShoppingBag, IconLogout2, IconLayoutDashboard, IconTallymark4, IconBarbell } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ModeToggle } from '@/src/components/ui/toggle-theme'
import logoDark from '@/public/brand/fitpro-logo-white.svg'
import logoLight from '@/public/brand/fitpro-logo.svg'
import Image from "next/image";
import { createClient } from "@/src/utils/supabase/client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCartCount } from "@/src/lib/cart";
import { toast } from "sonner";

// یک نمونه‌ی مشترک؛ بیرون از بدنه‌ی کامپوننت تا هر رندر کلاینت جدید نسازد
const supabase = createClient()

export default function Nav() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const cartCount = useCartCount();
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const cartLabel = cartCount > 0 ? `سبد خرید، ${cartCount} مورد` : "سبد خرید";

    // console.log('user:', user)
    useEffect(() => {
        let active = true;
        setMounted(true)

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
    }, [supabase]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        setUser(null);
        toast.success('خارج شدید...')
        router.push('/login');
        router.refresh();
    };
    const isDark = mounted && resolvedTheme === 'dark'

    return (
        <>
            {/* Navbar Pc Size */}
            <nav className="max-sm:hidden max-md:hidden navbarTop navbar-shell BYekan font-bold p-5 rounded-full backdrop-blur-3xl bg-red-400">
                <div className="nav-content overflow-y-auto scroll-smooth text-xl">

                    <Link href="/" className="max-sm:hidden ">
                        <Image src={isDark ? logoDark : logoLight} width={150} height={150} alt="logo" className="m-1" />
                    </Link>
                    <ul className="nav-links text-2xl " aria-hidden="true" >
                        <li className="max-sm:flex max-sm:flex-1" >
                            <a href="/" className="navLink text-xl dark:text-amber-50">صفحه اصلی</a>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1">
                            <a href="/shop" className="navLink text-xl dark:text-amber-50">دوره ها</a>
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
            <nav className="md:hidden navbarB navbar-shell p-5 rounded-full overflow-hidden">
                <div className="nav-content overflow-y-auto scroll-smooth ">
                    <ul className="nav-links TextDarkG flexC mx-auto"  >
                        <li className="max-sm:flex max-sm:flex-1 mx-1">
                            <Button variant='outline' className="nav-btn ml-1 p-1 size-13 rounded-4xl">
                                <a href="#">
                                    <IconHome2 className=" size-8" />
                                </a>
                            </Button>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1 mx-1">
                            <Button variant='outline' className="nav-btn ml-1 p-1 size-13 rounded-4xl">
                                <a href="#">
                                    < IconBarbell className=" size-8" />
                                </a>
                            </Button>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1 mx-1">
                            <Button
                                aria-label={cartLabel}
                                title="سبد خرید"
                                size="icon-sm"
                                variant='outline'
                                className="nav-btn relative ml-1 p-1 size-13 rounded-4xl"
                                onClick={() => router.push("/shop#shop-cart")}
                            >
                                <IconShoppingBag className=" size-8" />
                                {cartCount > 0 && (
                                    <Badge className="bgDarkG TextWG size-6 absolute top-0 left-0">
                                        {cartCount.toLocaleString("fa-IR")}
                                    </Badge>
                                )}
                            </Button>
                        </li>
                        <li className="max-sm:flex max-sm:flex-1 mx-1">
                            <ModeToggle className="size-13" iconClassName="size-8" />
                        </li>
                        <li className="max-sm:flex max-sm:flex-1 mx-1">
                            {
                                loading ? (
                                    <div className="nav-btn size-13 rounded-4xl animate-pulse bg-muted" />
                                ) : user ? (
                                    <MenuLogin user={user} onLogout={handleLogout} />
                                ) : (
                                    <Link
                                        href='/login'
                                    >
                                        <Button
                                            aria-label="ورود"
                                            size="icon-sm"
                                            variant='outline'
                                            className="nav-btn relative ml-1 p-1 size-13 rounded-4xl"
                                        >
                                            <IconLogin className=" size-8 TextDarkG" />
                                        </Button>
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
export function MenuLogin({ user, onLogout }) {
    const name = user?.user_metadata?.name || user?.email || 'کاربر';

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={
                <Button aria-label="پروفایل" variant='outline' className="nav-btn max-sm:size-13 md:size-13 rounded-4xl">
                    <IconUser className=" size-8" />
                </Button>
            } />
            <DropdownMenuContent className=' p-5 min-w-md max-sm:mb-5 md:mt-7 font-display hero-sudrface rounded-2xl navbar-shell max-sm:mx-4'>
                <DropdownMenuLabel className="p-3 text-sm ">
                    {name} خوش آمدید...
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="nav-menu-sep" />
                <DropdownMenuItem asChild className='nav-menu-item p-4 cursor-pointer flex justify-between'>
                    <Link href="/dashboard" className="flex w-full items-center justify-between">
                        داشبورد
                        <IconLayoutDashboard className=" size-8" />
                    </Link>
                </DropdownMenuItem >
                <DropdownMenuItem asChild className='nav-menu-item p-4 cursor-pointer flex justify-between'>
                    <Link href="/dashboard/workouts" className="flex w-full items-center justify-between">
                        برنامه های من
                        <IconTallymark4 className=" size-8" />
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