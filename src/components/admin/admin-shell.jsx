"use client";

/** پوسته‌ی پنل ادمین: نوار بالا، سایدبار و منوی حساب. */

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconApple,
  IconBarbell,
  IconBell,
  IconChartHistogram,
  IconChevronLeft,
  IconFileText,
  IconHome,
  IconLeaf,
  IconLifebuoy,
  IconLock,
  IconLogout,
  IconMessageCircle,
  IconSearch,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";
import { ModeToggle } from "@/src/components/ui/toggle-theme";
import { AdminAvatar } from "@/src/components/admin/ui";
import { faNum, isoDateTimeFa } from "@/src/lib/dashboard/date";
import { lockAdmin, markAdminOrdersSeen, signOutStaff } from "@/src/lib/admin/actions";
import logoLight from "@/public/brand/fitpro-logo.svg";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "داشبورد", icon: IconHome },
  { href: "/admin/dashboard/content", label: "مدیریت محتوا", icon: IconFileText },
  { href: "/admin/dashboard/programs", label: "برنامه‌های تمرینی", icon: IconBarbell },
  { href: "/admin/dashboard/nutrition", label: "برنامه‌های غذایی", icon: IconApple },
  { href: "/admin/dashboard/students", label: "دانشجویان", icon: IconUsers },
  { href: "/admin/dashboard/chats", label: "گفتگوها", icon: IconMessageCircle },
  { href: "/admin/dashboard/support", label: "پشتیبانی", icon: IconLifebuoy },
  { href: "/admin/dashboard/reports", label: "گزارش‌ها", icon: IconChartHistogram },
  { href: "/admin/dashboard/settings", label: "تنظیمات", icon: IconSettings },
];

/**
 * پوسته‌ی ثابت پنل مدیریت: سایدبار سمت راست (در موبایل فقط آیکون‌ها)،
 * نوار بالای ثابت با جستجو در سمت راست، اعلان واقعی و منوی حساب پایین سایدبار.
 */
export function AdminShell({ viewer, notifications, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const notificationItems = notifications?.items ?? [];
  const unread = notifications?.unread ?? 0;

  function toggleBell() {
    const next = !bellOpen;
    setBellOpen(next);
    // با باز شدن زنگ، اعلان سفارش‌ها دیده‌شده می‌شود و دایره‌ی سبز پاک می‌شود.
    if (next && unread > 0) {
      startTransition(async () => {
        await markAdminOrdersSeen();
        router.refresh();
      });
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    router.push(
      value
        ? `/admin/dashboard/students?q=${encodeURIComponent(value)}`
        : "/admin/dashboard/students",
    );
  }

  function handleLock() {
    setMenuOpen(false);
    startTransition(async () => {
      const result = await lockAdmin();
      if (result.ok) {
        toast.success("پنل قفل شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleSignOut() {
    setMenuOpen(false);
    startTransition(async () => {
      const result = await signOutStaff();
      if (result.ok) {
        toast.success("از حساب خارج شدی.");
        router.push("/login");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="admin-page BYekan">
      <div aria-hidden="true" className="admin-mist">
        <span className="admin-blob admin-blob-1" />
        <span className="admin-blob admin-blob-2" />
        <span className="admin-blob admin-blob-3" />
      </div>

      <div className="admin-shell max-h-screen">
        {/* سایدبار ثابت سمت راست */}
        <aside className="admin-side">
          <Link href="/admin/dashboard" className="admin-brand ml-5">
            <Image src={logoLight} alt="FitPro" width={132} height={132} priority />
          </Link>

          <nav className="admin-nav font-extralight">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin/dashboard"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  data-active={active ? "true" : "false"}
                  className="admin-link font-extralight"
                >
                  <Icon size={21} stroke={1.8} className="shrink-0" />
                  <span className="admin-link-label font-extralight max-lg:hidden">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="admin-side-foot">
            <div className="admin-quote">
              <IconLeaf size={16} stroke={1.8} />
              <p>سلامتی یک انتخاب است؛ هر روز بهتر از دیروز.</p>
            </div>

            <div className="admin-me-wrap">
              {menuOpen && (
                <div className="admin-account-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLock}
                    disabled={pending}
                    className="admin-account-item"
                  >
                    <IconLock size={16} stroke={1.9} />
                    قفل پنل
                  </button>
                  <Link href="/admin/dashboard/settings" className="admin-account-item">
                    <IconSettings size={16} stroke={1.9} />
                    تنظیمات حساب
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    disabled={pending}
                    className="admin-account-item is-danger"
                  >
                    <IconLogout size={16} stroke={1.9} />
                    خروج از حساب
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                title="منوی حساب"
                aria-label="منوی حساب"
                className="admin-me"
                data-open={menuOpen ? "true" : "false"}
              >
                <span className="admin-me-avatar">
                  <AdminAvatar name={viewer.name} src={viewer.avatarUrl} size={38} />
                  <span className="admin-avatar-badge">
                    <IconLock size={11} stroke={2.4} />
                  </span>
                </span>
                <span className="admin-me-text">
                  <span className="admin-me-hello">خوش آمدی</span>
                  <span className="admin-me-name">{viewer.name}</span>
                  <span className="admin-me-role">
                    {viewer.role === "admin" ? "مدیر باشگاه" : "مربی"}
                  </span>
                </span>
                <span className="admin-lock" aria-hidden="true">
                  <IconChevronLeft
                    size={18}
                    stroke={2}
                    style={{ transform: menuOpen ? "rotate(-90deg)" : "none" }}
                  />
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* ستون محتوا */}
        <div className="admin-column">
          <header className="admin-topbar">
            <form onSubmit={submitSearch} className="admin-search">
              <IconSearch size={18} stroke={1.8} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جستجوی دانشجو، برنامه، رژیم یا مطلب…"
                aria-label="جستجوی پنل مدیریت"
              />
            </form>

            <div className="admin-top-actions">
              <div className="admin-bell-wrap">
                <button
                  type="button"
                  onClick={toggleBell}
                  className="admin-icon-btn"
                  aria-label="اعلان‌ها"
                  aria-expanded={bellOpen}
                  title="اعلان‌ها"
                >
                  <IconBell size={27} stroke={1.8} />
                  {unread > 0 && (
                    <span className="admin-bell-dot">
                      {unread > 9 ? "۹+" : faNum(unread)}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="admin-bell-panel" role="menu">
                    <div className="admin-bell-head">
                      <span>اعلان‌ها</span>
                      <Link
                        href="/admin/dashboard/chats"
                        onClick={() => setBellOpen(false)}
                        className="admin-link-mini"
                      >
                        همه
                      </Link>
                    </div>
                    {notificationItems.length === 0 ? (
                      <p className="admin-bell-empty">اعلان تازه‌ای نداری.</p>
                    ) : (
                      <ul className="admin-bell-list">
                        {notificationItems.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={item.href}
                              onClick={() => setBellOpen(false)}
                              className="admin-bell-item"
                            >
                              <span className={`admin-bell-icon is-${item.kind}`}>
                                {item.kind === "message" ? (
                                  <IconMessageCircle size={15} stroke={1.9} />
                                ) : item.kind === "support" ? (
                                  <IconLifebuoy size={15} stroke={1.9} />
                                ) : (
                                  <IconApple size={15} stroke={1.9} />
                                )}
                              </span>
                              <span className="min-w-0">
                                <span className="admin-bell-title">
                                  {item.title}
                                  {item.unread && (
                                    <span
                                      className="admin-bell-dot-mini"
                                      aria-label="خوانده‌نشده"
                                    />
                                  )}
                                </span>
                                <span className="admin-bell-meta">{item.meta}</span>
                                <span className="admin-bell-meta opacity-70">
                                  {isoDateTimeFa(item.at)}
                                </span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <ModeToggle />
            </div>
          </header>

          <main className="admin-main">{children}</main>
        </div>
      </div>
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <div className="admin-page BYekan">
      <div className="admin-shell">
        <aside className="admin-side admin-skeleton-side" />
        <div className="admin-column">
          <header className="admin-topbar">
            <span className="admin-skeleton-line w-72" />
          </header>
          <main className="admin-main">
            <div className="admin-skeleton-card" />
            <div className="admin-skeleton-card" />
          </main>
        </div>
      </div>
    </div>
  );
}
