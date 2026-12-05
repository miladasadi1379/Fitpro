"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  IconBarbell,
  IconCalendarEvent,
  IconCheck,
  IconCreditCard,
  IconDownload,
  IconDroplet,
  IconFileInvoice,
  IconReceipt,
  IconShoppingBag,
  IconToolsKitchen2,
  IconTruck,
  IconUsers,
} from "@tabler/icons-react";

import { faNum, formatToman, isoToJalali } from "@/src/lib/dashboard/date";
import type { OrderWithItems, OrdersData } from "@/src/lib/dashboard/queries";
import type { OrderRow } from "@/src/lib/dashboard/types";

type Kind = OrderRow["kind"];
type Status = OrderRow["status"];

const kindLabels: Record<Kind, string> = {
  course: "دوره",
  supplement: "مکمل",
  service: "خدمات",
};

const kindIcon: Record<Kind, ReactNode> = {
  course: <IconBarbell size={20} stroke={1.8} />,
  supplement: <IconDroplet size={20} stroke={1.8} />,
  service: <IconUsers size={20} stroke={1.8} />,
};

const stateMeta: Record<Status, { label: string; className: string }> = {
  active: {
    label: "فعال",
    className: "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]",
  },
  waiting: {
    label: "در انتظار",
    className: "bg-[var(--dash-chip-bg)] text-[var(--dash-chip-ink)]",
  },
  done: {
    label: "تکمیل شده",
    className: "border border-[var(--dash-line)]",
  },
  cancelled: {
    label: "لغو شده",
    className: "border border-[var(--dash-line)] opacity-70",
  },
};

const tabs = ["همه", "دوره‌ها", "مکمل‌ها", "خدمات"] as const;
type Tab = (typeof tabs)[number];

const tabFilter: Record<Tab, Kind | null> = {
  همه: null,
  دوره‌ها: "course",
  مکمل‌ها: "supplement",
  خدمات: "service",
};

function orderSubtitle(order: OrderWithItems) {
  const parts = [order.code];
  if (order.payment_method) parts.push(order.payment_method);
  return parts.join(" · ");
}

export function MyCartClient({ data }: { data: OrdersData }) {
  const [tab, setTab] = useState<Tab>("همه");
  const [openId, setOpenId] = useState<string | null>(
    data.orders[0]?.id ?? null
  );

  const list = useMemo(() => {
    const filter = tabFilter[tab];
    return filter
      ? data.orders.filter((item) => item.kind === filter)
      : data.orders;
  }, [data.orders, tab]);

  const inProgress = data.totals.active;

  return (
    <>
      {/* عنوان صفحه */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl md:text-2xl font-extrabold">
            خرید های من
          </h2>
          <p className="dash-muted text-xs md:text-sm mt-1.5">
            دوره‌های فعال، سفارش‌های مکمل و فاکتورهای قبلی
          </p>
        </div>
        <div className="dash-chip flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
          <IconShoppingBag size={18} stroke={1.8} />
          <span>{faNum(inProgress)} سفارش در جریان</span>
        </div>
      </section>

      {/* خلاصه بالا */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="hero-panel fp-glow rounded-2xl p-5 md:p-6 lg:col-span-2 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold">
                <IconCreditCard size={14} stroke={1.8} />
                خلاصه خریدها
              </span>
              <h3 className="mt-3 text-lg md:text-xl font-extrabold">
                {data.totals.invoices > 0
                  ? `${faNum(data.totals.invoices)} سفارش ثبت‌شده`
                  : "هنوز سفارشی ثبت نکرده‌ای"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                مجموع خرید: {formatToman(data.totals.spend)}
              </p>
            </div>
            <div className="dash-chip rounded-xl px-3 py-2 text-center shrink-0">
              <p className="text-lg font-extrabold leading-none">
                {faNum(inProgress)}
              </p>
              <p className="mt-1 text-[10px] opacity-70">در جریان</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/shop"
              className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              <IconShoppingBag size={16} stroke={2} />
              خرید جدید
            </Link>
            <Link
              href="/dashboard/workouts"
              className="rounded-xl border border-white/25 px-4 py-2.5 text-xs font-bold transition-colors hover:bg-white/10"
            >
              برنامه‌های من
            </Link>
          </div>
        </div>

        {/* آمار خرید */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="dash-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="dash-muted text-[11px]">مجموع خرید</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {faNum(data.totals.spend)}
              </p>
              <p className="dash-muted text-[10px]">تومان</p>
            </div>
            <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
              <IconReceipt size={22} stroke={1.8} />
            </div>
          </div>
          <div className="dash-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="dash-muted text-[11px]">فاکتورهای ثبت‌شده</p>
              <p className="dash-heading mt-1 text-lg font-extrabold">
                {faNum(data.totals.invoices)} مورد
              </p>
            </div>
            <div className="dash-chip flex h-11 w-11 items-center justify-center rounded-full shrink-0">
              <IconFileInvoice size={22} stroke={1.8} />
            </div>
          </div>
        </div>
      </section>

      {/* تب‌های فیلتر */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="dash-heading text-base font-bold">سفارش‌های من</h3>
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  tab === item
                    ? "bg-[var(--hero-accent)] text-[var(--hero-accent-ink)]"
                    : "dash-control"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-card overflow-hidden rounded-2xl">
          {list.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
              <IconShoppingBag size={28} stroke={1.5} className="dash-muted" />
              <p className="dash-heading text-sm font-bold">
                سفارشی در این دسته وجود ندارد
              </p>
              <p className="dash-muted text-xs">
                پس از خرید دوره، مکمل یا خدمات، جزئیات آن همین‌جا نمایش داده
                می‌شود.
              </p>
            </div>
          ) : (
            list.map((order, index) => {
              const isOpen = openId === order.id;
              const meta = stateMeta[order.status];
              return (
                <div
                  key={order.id}
                  className={
                    index !== list.length - 1
                      ? "border-b border-[var(--dash-line)]"
                      : ""
                  }
                >
                  <button
                    onClick={() => setOpenId(isOpen ? null : order.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-right md:p-5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="dash-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                        {kindIcon[order.kind]}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="dash-heading text-sm font-bold">
                            {order.title}
                          </p>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="dash-muted mt-0.5 text-[11px]">
                          {orderSubtitle(order)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px]">
                      <span className="dash-muted flex items-center gap-1">
                        <IconCalendarEvent size={14} stroke={1.8} />
                        {isoToJalali(order.placed_on)}
                      </span>
                      <span className="dash-heading font-extrabold">
                        {formatToman(order.price_toman)}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[var(--dash-line)] bg-[var(--dash-chip-bg)] px-4 py-4 md:px-5">
                      <div className="grid grid-cols-1 gap-3 text-[11px] sm:grid-cols-4">
                        <div>
                          <p className="dash-muted">کد سفارش</p>
                          <p className="dash-heading mt-1 font-bold dir-ltr">{order.code}</p>
                        </div>
                        <div>
                          <p className="dash-muted">روش پرداخت</p>
                          <p className="dash-heading mt-1 font-bold">
                            {order.payment_method ?? "—"}
                          </p>
                        </div>
                        <div>
                          <p className="dash-muted">وضعیت</p>
                          <p className={`dash-heading mt-1 font-bold ${meta.className}`}>
                            {meta.label}
                          </p>
                        </div>
                        <div>
                          <p className="dash-muted">نوع خرید</p>
                          <p className="dash-heading mt-1 font-bold">
                            {kindLabels[order.kind]}
                          </p>
                        </div>
                      </div>

                      {order.items.length > 0 && (
                        <div className="mt-3">
                          <p className="dash-muted text-[10px] mb-2">محصولات سفارش</p>
                          <ul className="divide-y divide-[var(--dash-line)] rounded-lg border border-[var(--dash-line)] px-3 py-2">
                            {order.items.map((item) => (
                              <li
                                key={item.id}
                                className="flex items-center justify-between gap-3 py-2 text-[11px]"
                              >
                                <span className="dash-heading font-bold">{item.title}</span>
                                <span className="dash-muted">
                                  {faNum(item.quantity)} ×{" "}
                                  {formatToman(item.unit_price_toman)}
                                </span>
                              </li>
                            ))}
                            <li className="mt-2 pt-2 border-t border-[var(--dash-line)] flex items-center justify-between">
                              <span className="dash-muted">مجموع</span>
                              <span className="dash-heading font-bold">
                                {formatToman(order.price_toman)}
                              </span>
                            </li>
                          </ul>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2">
                        <a
                          href={`/dashboard/mycart/invoice/${order.id}`}
                          download
                          className="dash-control flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold"
                        >
                          <IconDownload size={14} stroke={1.8} />
                          دانلود فاکتور
                        </a>
                        {order.status === "waiting" && order.tracking_code && (
                          <span className="dash-control flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold">
                            <IconTruck size={14} stroke={1.8} />
                            کد رهگیری: {order.tracking_code}
                          </span>
                        )}
                        {(order.status === "active" || order.status === "done") && order.kind === "course" && (
                          <Link
                            href="/dashboard/workouts"
                            className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-bold"
                          >
                            <IconBarbell size={14} stroke={1.8} />
                            رفتن به برنامه
                          </Link>
                        )}
                        {(order.status === "active" || order.status === "done") && order.kind === "service" && (
                          <Link
                            href="/dashboard/nutrition"
                            className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-bold"
                          >
                            <IconToolsKitchen2 size={14} stroke={1.8} />
                            رفتن به رژیم
                          </Link>
                        )}
                        {order.status === "done" && (
                          <Link
                            href="/dashboard/progress"
                            className="dash-control flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold"
                          >
                            <IconCheck size={14} stroke={2.2} />
                            مشاهده گزارش
                          </Link>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* روش پرداخت‌ها */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="dash-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--dash-line)] pb-3">
            <h3 className="dash-heading text-sm font-bold">روش‌های پرداخت</h3>
          </div>
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <IconCreditCard size={26} stroke={1.5} className="dash-muted" />
            <p className="dash-muted text-xs leading-relaxed">
              کارت بانکی ذخیره‌شده‌ای وجود ندارد. در پرداخت بعدی می‌توانی کارت
              جدید اضافه کنی.
            </p>
          </div>
        </div>

        <div className="dash-card rounded-2xl p-5">
          <h3 className="dash-heading text-sm font-bold">پشتیبانی خرید</h3>
          <p className="dash-muted mt-2 text-xs leading-relaxed">
            اگر سفارشی را دریافت نکردی یا مبلغی دو بار کم شده، تیکت بزن؛ تا ۲۴
            ساعت کاری بررسی می‌شود.
          </p>
          <Link
            href="/support"
            className="dash-control mt-4 block w-full rounded-xl px-4 py-2 text-center text-xs font-bold"
          >
            ثبت درخواست پشتیبانی
          </Link>
        </div>
      </section>
    </>
  );
}
