"use client";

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
import { isoToJalali } from "@/src/lib/dashboard/date";
import type { InAppNotificationRow } from "@/src/lib/dashboard/types";

export function NotificationBell({
  initial,
  unread,
}: {
  initial: InAppNotificationRow[];
  unread: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(initial);
  const [unreadCount, setUnreadCount] = useState(unread);
  const [pending, startTransition] = useTransition();

  function markOne(id: string) {
    setItems((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read_at: n.read_at ?? new Date().toISOString() } : n
      )
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    startTransition(async () => {
      await markNotificationRead(id);
      router.refresh();
    });
  }

  function markAll() {
    setItems((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
    );
    setUnreadCount(0);
    startTransition(async () => {
      await markAllNotificationsRead();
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
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--hero-accent)] px-1 text-[9px] font-bold text-[var(--hero-accent-ink)]">
              {unreadCount > 9 ? "۹+" : unreadCount.toLocaleString("fa-IR")}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="dash-pop w-80 p-0 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--dash-line)] px-4 py-3">
          <p className="dash-heading text-xs font-bold">اعلان‌ها</p>
          {items.length > 0 && (
            <button
              onClick={markAll}
              disabled={pending}
              className="text-[10px] font-bold text-[var(--hero-accent)] hover:underline disabled:opacity-60"
            >
              خواندن همه
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <p className="dash-muted px-4 py-6 text-center text-xs">اعلانی ندارید.</p>
          ) : (
            items.map((n) => {
              const body = (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <p className="dash-heading text-xs font-bold">{n.title}</p>
                    {!n.read_at && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hero-accent)]" />
                    )}
                  </div>
                  {n.body && <p className="dash-muted mt-1 text-[11px] leading-relaxed">{n.body}</p>}
                  <p className="dash-muted mt-1 text-[10px] opacity-70">
                    {isoToJalali(n.created_at.slice(0, 10))}
                  </p>
                </>
              );
              const cls = `block w-full px-4 py-3 text-right border-b border-[var(--dash-line)] last:border-0 hover:bg-[var(--dash-chip-bg)] ${n.read_at ? "opacity-70" : ""}`;
              return n.link ? (
                <Link
                  key={n.id}
                  href={n.link}
                  className={cls}
                  onClick={() => { markOne(n.id); setOpen(false); }}
                >
                  {body}
                </Link>
              ) : (
                <button key={n.id} className={cls} onClick={() => markOne(n.id)}>
                  {body}
                </button>
              );
            })
          )}
        </div>
        <div className="border-t border-[var(--dash-line)] px-4 py-2.5">
          <Link href="/dashboard/progress" className="dash-muted text-[11px] hover:underline" onClick={() => setOpen(false)}>
            <IconCheck size={12} className="inline" /> مشاهده‌ی همه
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function NotificationBellSkeleton() {
  return <div className="size-9 md:size-13 rounded-4xl dash-chip animate-pulse" />;
}
