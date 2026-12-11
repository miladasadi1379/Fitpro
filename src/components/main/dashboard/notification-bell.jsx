"use client";

/** زنگ اعلان‌ها برای پنل کاربر و ادمین. */
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconBell, IconCheck } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/src/lib/dashboard/actions";
import { markStudentChatRead } from "@/src/lib/dashboard/chat";
import { faNum, isoDateTimeFa } from "@/src/lib/dashboard/date";

export function NotificationBell({ initial, unread, chatItems = [] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(initial);
  const [unreadCount, setUnreadCount] = useState(unread);
  // پیام‌های دیده‌نشده‌ی مربی؛ در دیتابیس (student_read_at) فیلتر شده‌اند.
  const [chatList, setChatList] = useState(chatItems);
  const [pending, startTransition] = useTransition();

  const allItems = [...chatList, ...items].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  const totalUnread = unreadCount + chatList.length;

  function markOne(id) {
    if (id.startsWith("chat-")) {
      setChatList((prev) => prev.filter((item) => item.id !== id));
      startTransition(async () => {
        await markStudentChatRead();
        router.refresh();
      });
      return;
    }
    setItems((prev) =>
      prev.map((n) =>
        n.id === id
          ? { ...n, read_at: n.read_at ?? new Date().toISOString() }
          : n,
      ),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    startTransition(async () => {
      await markNotificationRead(id);
      router.refresh();
    });
  }
  function markAll() {
    setItems((prev) =>
      prev.map((n) => ({
        ...n,
        read_at: n.read_at ?? new Date().toISOString(),
      })),
    );
    setUnreadCount(0);
    const hadChat = chatList.length > 0;
    setChatList([]);
    startTransition(async () => {
      await markAllNotificationsRead();
      if (hadChat) await markStudentChatRead();
      router.refresh();
    });
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          aria-label="اعلان‌ها"
          className="nav-btn relative size-9 md:size-13 p-1.5 md:p-2.5 rounded-4xl shrink-0"
        >
          <IconBell className="size-5 md:size-8" />
          {totalUnread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--hero-accent)] px-1 text-[12px] font-bold text-[var(--hero-accent-ink)]">
              {totalUnread > 9 ? "۹+" : faNum(totalUnread)}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="dash-pop w-80 p-0 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--dash-line)] px-4 py-3">
          <p className="dash-heading text-xs font-bold">اعلان‌ها</p>
          {allItems.length > 0 && (
            <button
              onClick={markAll}
              disabled={pending}
              className="text-[12px] font-bold text-[var(--hero-accent)] hover:underline disabled:opacity-60"
            >
              خواندن همه
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {allItems.length === 0 ? (
            <p className="dash-muted px-4 py-6 text-center text-xs">
              اعلانی ندارید.
            </p>
          ) : (
            allItems.map((n) => {
              const body = (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <p className="dash-heading text-xs font-bold">{n.title}</p>
                    {!n.read_at && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hero-accent)]" />
                    )}
                  </div>
                  {n.body && (
                    <p className="dash-muted mt-1 text-[12px] leading-relaxed">
                      {n.body}
                    </p>
                  )}
                  <p className="dash-muted mt-1 text-[12px] opacity-70">
                    {isoDateTimeFa(n.created_at)}
                  </p>
                </>
              );
              const cls = `block w-full px-4 py-3 text-right border-b border-[var(--dash-line)] last:border-0 hover:bg-[var(--dash-chip-bg)] ${n.read_at ? "opacity-70" : ""}`;
              return n.link ? (
                <Link
                  key={n.id}
                  href={n.link}
                  className={cls}
                  onClick={() => {
                    markOne(n.id);
                    setOpen(false);
                  }}
                >
                  {body}
                </Link>
              ) : (
                <button
                  key={n.id}
                  className={cls}
                  onClick={() => markOne(n.id)}
                >
                  {body}
                </button>
              );
            })
          )}
        </div>
        <div className="border-t border-[var(--dash-line)] px-4 py-2.5">
          <Link
            href="/dashboard/progress"
            className="dash-muted text-[12px] hover:underline"
            onClick={() => setOpen(false)}
          >
            <IconCheck size={12} className="inline" /> مشاهده‌ی همه
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
export function NotificationBellSkeleton() {
  return (
    <div className="size-9 md:size-13 rounded-4xl dash-chip animate-pulse" />
  );
}
