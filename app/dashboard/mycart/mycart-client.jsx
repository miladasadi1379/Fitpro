"use client";

/** کلاینت سبد خرید و دوره‌های خریداری‌شده. */
import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  IconBarbell,
  IconCalendarEvent,
  IconCheck,
  IconChevronDown,
  IconCreditCard,
  IconDownload,
  IconDroplet,
  IconFileInvoice,
  IconRefresh,
  IconShoppingBag,
  IconToolsKitchen2,
  IconTruck,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import { faNum, formatToman, isoToJalali } from "@/src/lib/dashboard/date";

const kindLabels = {
  course: "دوره",
  supplement: "مکمل",
  service: "خدمات",
};

const kindIcon = {
  course: <IconBarbell size={22} stroke={1.8} />,
  supplement: <IconDroplet size={22} stroke={1.8} />,
  service: <IconUsers size={22} stroke={1.8} />,
};

/** رنگ و برچسب چیپ وضعیت هر سفارش. */
const statusMeta = {
  active: {
    label: "فعال",
    className:
      "border border-[#16a34a]/30 bg-[#16a34a]/10 text-[#15803d] dark:text-[#5ee69a]",
  },
  waiting: {
    label: "در انتظار",
    className:
      "border border-[#d97706]/30 bg-[#d97706]/10 text-[#b45309] dark:text-[#fbbf24]",
  },
  done: {
    label: "تکمیل شده",
    className:
      "border border-[#0284c7]/30 bg-[#0284c7]/10 text-[#0369a1] dark:text-[#7dd3fc]",
  },
  cancelled: {
    label: "لغو شده",
    className:
      "border border-[#e11d48]/30 bg-[#e11d48]/10 text-[#be123c] dark:text-[#fda4af]",
  },
};

const tabs = ["همه", "دوره‌ها", "مکمل‌ها", "خدمات"];
const tabFilter = {
  همه: null,
  دوره‌ها: "course",
  مکمل‌ها: "supplement",
  خدمات: "service",
};

/* نمودارها با SVG دستی کشیده می‌شوند تا وابستگی جدیدی به پروژه اضافه نشود. */
const RING_CIRCUMFERENCE = 2 * Math.PI * 32;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * 48;

const WEEKDAY_FA = [
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
  "شنبه",
];

/** جابه‌جایی تاریخ ISO بدون وابستگی به ساعت سیستم. */
function shiftIso(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function weekdayOf(iso) {
  return WEEKDAY_FA[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}

function compactAmount(value) {
  if (value >= 1000) return `${faNum(Math.round(value / 1000))}K`;
  return faNum(Math.round(value));
}

/* mount شدن بدون setState در effect (سازگار با React Compiler) */
const subscribeNoop = () => () => {};
const readMounted = () => true;
const readServerMounted = () => false;

function useMounted() {
  return useSyncExternalStore(subscribeNoop, readMounted, readServerMounted);
}

/** حلقه‌ی درصد با مرکز عدد. */
function ProgressRing({ value, total, color }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const filled = (Math.min(pct, 100) / 100) * RING_CIRCUMFERENCE;
  return (
    <div className="relative">
      <svg viewBox="0 0 80 80" className="h-16 w-16 -rotate-90">
        <circle
          cx="40"
          cy="40"
          r="32"
          fill="none"
          stroke="var(--dash-chip-bg)"
          strokeWidth="7"
        />
        {pct > 0 ? (
          <circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${RING_CIRCUMFERENCE}`}
          />
        ) : null}
      </svg>
      <span className="dash-heading absolute inset-0 flex items-center justify-center text-[11px] font-extrabold">
        {faNum(pct)}٪
      </span>
    </div>
  );
}

export function MyCartClient({ data }) {
  const [tab, setTab] = useState("همه");
  const [openId, setOpenId] = useState(null);
  const mounted = useMounted();
  const orders = data.orders;

  // تاریخ امروز فقط روی کلاینت ساخته می‌شود تا رندر سرور ناپایدار نباشد.
  const todayLabel = useMemo(
    () =>
      mounted
        ? isoToJalali(
            new Intl.DateTimeFormat("en-CA", {
              timeZone: "Asia/Tehran",
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            }).format(new Date()),
          )
        : "",
    [mounted],
  );

  const list = useMemo(() => {
    const filter = tabFilter[tab];
    return filter
      ? orders.filter((item) => item.kind === filter)
      : orders;
  }, [orders, tab]);

  const statusTotals = useMemo(() => {
    const totals = { waiting: 0, paid: 0, cancelled: 0, done: 0 };
    orders.forEach((order) => {
      if (order.status === "waiting") totals.waiting += 1;
      else if (order.status === "cancelled") totals.cancelled += 1;
      else totals.paid += 1;
      if (order.status === "done") totals.done += 1;
    });
    return totals;
  }, [orders]);

  // هفت روز منتهی به آخرین خرید؛ کاملاً از داده‌ی سفارش‌ها ساخته می‌شود.
  const weekly = useMemo(() => {
    const dated = orders
      .map((order) => ({
        on: (order.placed_on ?? "").slice(0, 10),
        amount: order.price_toman ?? 0,
      }))
      .filter((row) => row.on);

    if (dated.length === 0) return { days: [], peak: 0 };

    const last = dated.reduce(
      (max, row) => (row.on > max ? row.on : max),
      dated[0].on,
    );
    const days = Array.from({ length: 7 }, (_, index) => {
      const iso = shiftIso(last, index - 6);
      return { iso, label: weekdayOf(iso), amount: 0 };
    });

    dated.forEach((row) => {
      const day = days.find((item) => item.iso === row.on);
      if (day) day.amount += row.amount;
    });

    const peak = Math.max(...days.map((day) => day.amount), 1);
    return {
      peak,
      days: days.map((day) => ({
        ...day,
        // ستون‌های خالی هم یک خط باریک دارند تا محور خوانا بماند.
        height: day.amount > 0 ? Math.max((day.amount / peak) * 100, 8) : 3,
      })),
    };
  }, [orders]);

  const weeklyTicks = weekly.peak
    ? [weekly.peak, (weekly.peak * 2) / 3, weekly.peak / 3, 0]
    : [];

  const total = orders.length;
  const donutSegments = useMemo(() => {
    const base = [
      { key: "waiting", value: statusTotals.waiting, color: "#16a34a" },
      { key: "paid", value: statusTotals.paid, color: "#38bdf8" },
      { key: "cancelled", value: statusTotals.cancelled, color: "#94a3b8" },
    ];
    let offset = 0;
    return base.map((segment) => {
      const length =
        total > 0 ? (segment.value / total) * DONUT_CIRCUMFERENCE : 0;
      const row = { ...segment, length, offset };
      offset += length;
      return row;
    });
  }, [statusTotals, total]);

  const statCards = [
    {
      key: "invoices",
      label: "سفارش ثبت‌شده",
      value: faNum(data.totals.invoices),
      icon: IconFileInvoice,
      tone: "bg-[#16a34a]/10 text-[#16a34a] dark:text-[#5ee69a]",
    },
    {
      key: "spend",
      label: "مجموع خرید",
      value: formatToman(data.totals.spend),
      icon: IconWallet,
      tone: "bg-[#d97706]/10 text-[#d97706] dark:text-[#fbbf24]",
    },
    {
      key: "active",
      label: "در جریان",
      value: faNum(data.totals.active),
      icon: IconRefresh,
      tone: "bg-[#0284c7]/10 text-[#0284c7] dark:text-[#7dd3fc]",
    },
    {
      key: "invoices-count",
      label: "فاکتور",
      value: faNum(data.totals.invoices),
      icon: IconCreditCard,
      tone: "bg-[#7c3aed]/10 text-[#7c3aed] dark:text-[#c4b5fd]",
    },
  ];

  return (
    <>
      {/* عنوان صفحه + تاریخ */}
      <section className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl font-extrabold md:text-2xl">
            خرید های من
          </h2>
          <p className="dash-muted mt-1.5 text-xs md:text-sm">
            دوره‌های فعال، سفارش‌های مکمل و فاکتورهای قابل دانلود
          </p>
        </div>
        <span className="dash-card flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold">
          <IconCalendarEvent
            size={18}
            stroke={1.8}
            className="text-[#16a34a]"
          />
          <span className="dash-heading tabular-nums">
            {todayLabel || "—"}
          </span>
        </span>
      </section>

      {/* کارت‌های آمار */}
      <section className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="dash-card flex items-center justify-between gap-2 rounded-2xl p-3.5 md:p-4"
            >
              <div className="min-w-0">
                <p className="dash-heading truncate text-sm font-extrabold md:text-base">
                  {card.value}
                </p>
                <p className="dash-muted mt-1 text-[11px] md:text-xs">
                  {card.label}
                </p>
              </div>
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${card.tone}`}
              >
                <Icon size={22} stroke={1.8} />
              </span>
            </div>
          );
        })}
      </section>

      {/* نمودارها */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* خلاصه سریع */}
        <div className="dash-card rounded-2xl p-4 md:p-5">
          <h3 className="dash-heading text-center text-sm font-bold">
            خلاصه سریع
          </h3>
          <div className="mt-5 flex items-start justify-around gap-2">
            {[
              {
                label: "تکمیل‌شده",
                value: statusTotals.done,
                color: "#16a34a",
              },
              {
                label: "در انتظار",
                value: statusTotals.waiting,
                color: "#38bdf8",
              },
              {
                label: "لغو‌شده",
                value: statusTotals.cancelled,
                color: "#a78bfa",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center gap-2"
              >
                <ProgressRing
                  value={item.value}
                  total={total}
                  color={item.color}
                />
                <span className="dash-muted text-[11px]">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* دونات وضعیت سفارش‌ها */}
        <div className="dash-card rounded-2xl p-4 md:p-5">
          <h3 className="dash-heading text-center text-sm font-bold">
            وضعیت سفارش‌ها
          </h3>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
            <div className="relative shrink-0">
              <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="var(--dash-chip-bg)"
                  strokeWidth="16"
                />
                {donutSegments.map((segment) => {
                  if (segment.length === 0) return null;
                  return (
                    <circle
                      key={segment.key}
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke={segment.color}
                      strokeWidth="16"
                      strokeDasharray={`${segment.length} ${DONUT_CIRCUMFERENCE - segment.length}`}
                      strokeDashoffset={-segment.offset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="dash-heading text-lg font-extrabold leading-none">
                  {faNum(total)}
                </span>
                <span className="dash-muted mt-1 text-[11px]">سفارش</span>
              </div>
            </div>

            <ul className="space-y-2.5 text-[12px]">
              {[
                {
                  label: "در انتظار",
                  value: statusTotals.waiting,
                  color: "#16a34a",
                },
                {
                  label: "پرداخت‌شده",
                  value: statusTotals.paid,
                  color: "#38bdf8",
                },
                {
                  label: "لغو‌شده",
                  value: statusTotals.cancelled,
                  color: "#94a3b8",
                },
              ].map((row) => (
                <li
                  key={row.label}
                  className="flex items-center justify-between gap-6"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="dash-muted">{row.label}</span>
                  </span>
                  <span className="dash-heading font-bold">
                    {faNum(row.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* نمودار میله‌ای هفتگی */}
        <div className="dash-card rounded-2xl p-4 md:p-5">
          <h3 className="dash-heading text-center text-sm font-bold">
            میزان خرید هفتگی
          </h3>
          {weekly.days.length === 0 ? (
            <p className="dash-muted mt-8 text-center text-xs">
              هنوز خریدی ثبت نشده است.
            </p>
          ) : (
            <div className="mt-4 flex gap-2">
              <div className="flex h-32 shrink-0 flex-col justify-between pb-0 text-[10px] tabular-nums dash-muted">
                {weeklyTicks.map((tick) => (
                  <span key={tick}>{compactAmount(tick)}</span>
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex h-32 items-end justify-between gap-1.5 border-b border-[var(--dash-line)]">
                  {weekly.days.map((day) => (
                    <div
                      key={day.iso}
                      title={`${day.label}: ${formatToman(day.amount)}`}
                      className="flex h-full flex-1 items-end justify-center"
                    >
                      <span
                        className="w-full max-w-[22px] rounded-t-md"
                        style={{
                          height: `${day.height}%`,
                          backgroundColor:
                            day.amount > 0
                              ? "#16a34a"
                              : "var(--dash-chip-bg)",
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 flex justify-between gap-1.5">
                  {weekly.days.map((day) => (
                    <span
                      key={day.iso}
                      className="dash-muted flex-1 text-center text-[10px]"
                    >
                      {day.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* تب‌ها و خرید جدید */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`rounded-xl px-3.5 py-2 text-[12px] font-bold transition-colors ${
                tab === item
                  ? "btn-primary"
                  : "dash-control"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <Link
          href="/shop"
          className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
        >
          <IconShoppingBag size={17} stroke={2} />
          خرید جدید
        </Link>
      </section>

      {/* سفارش‌ها */}
      <section className="space-y-3">
        {list.length === 0 ? (
          <div className="dash-card flex flex-col items-center justify-center gap-2 rounded-2xl p-8 text-center">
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
          list.map((order) => {
            const isOpen = openId === order.id;
            const meta = statusMeta[order.status] ?? statusMeta.active;
            return (
              <div key={order.id} className="dash-card rounded-2xl p-4 md:p-5">
                <div className="flex flex-wrap items-center gap-4 md:gap-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/10 text-[#16a34a] dark:text-[#5ee69a]">
                    {kindIcon[order.kind] ?? <IconShoppingBag size={22} />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="dash-heading truncate text-sm font-bold md:text-base">
                      {order.title}
                    </p>
                    <span
                      className="dash-chip mt-1.5 inline-block rounded-lg px-2 py-0.5 text-[11px] font-bold dir-ltr"
                      dir="ltr"
                    >
                      {order.code}
                    </span>
                  </div>

                  <dl className="grid grid-cols-3 gap-x-5 gap-y-1 text-[12px] md:gap-x-8">
                    <div>
                      <dt className="dash-muted">تاریخ خرید</dt>
                      <dd className="dash-heading mt-1 font-bold tabular-nums">
                        {isoToJalali(order.placed_on)}
                      </dd>
                    </div>
                    <div>
                      <dt className="dash-muted">وضعیت پرداخت</dt>
                      <dd className="dash-heading mt-1 font-bold dir-ltr" dir="ltr">
                        {order.payment_method ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="dash-muted">نوع خرید</dt>
                      <dd className="dash-heading mt-1 font-bold">
                        {kindLabels[order.kind] ?? "—"}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex shrink-0 flex-col items-stretch gap-2">
                    <span
                      className={`rounded-lg px-3 py-1 text-center text-[11px] font-bold ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                    <a
                      href={`/dashboard/mycart/invoice/${order.id}`}
                      download
                      className="dash-control flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold"
                    >
                      <IconDownload size={14} stroke={1.8} />
                      دانلود فاکتور
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : order.id)}
                    aria-expanded={isOpen}
                    aria-label="جزئیات سفارش"
                    className="dash-control flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  >
                    <IconChevronDown
                      size={16}
                      stroke={2}
                      className={`transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-4 rounded-xl border border-[var(--dash-line)] bg-[var(--dash-chip-bg)] px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
                      <span className="dash-muted">مبلغ سفارش</span>
                      <span className="dash-heading font-extrabold">
                        {formatToman(order.price_toman)}
                      </span>
                    </div>

                    {order.items.length > 0 && (
                      <div className="mt-3">
                        <p className="dash-muted mb-2 text-[12px]">
                          محصولات سفارش
                        </p>
                        <ul className="divide-y divide-[var(--dash-line)] rounded-lg border border-[var(--dash-line)] px-3 py-2">
                          {order.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-3 py-2 text-[12px]"
                            >
                              <span className="dash-heading font-bold">
                                {item.title}
                              </span>
                              <span className="dash-muted">
                                {faNum(item.quantity)} ×{" "}
                                {formatToman(item.unit_price_toman)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {order.status === "waiting" && order.tracking_code && (
                        <span className="dash-control flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold">
                          <IconTruck size={14} stroke={1.8} />
                          کد رهگیری: {order.tracking_code}
                        </span>
                      )}
                      {(order.status === "active" ||
                        order.status === "done") &&
                        order.kind === "course" && (
                          <Link
                            href="/dashboard/workouts"
                            className="btn-primary flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold"
                          >
                            <IconBarbell size={14} stroke={1.8} />
                            رفتن به برنامه
                          </Link>
                        )}
                      {(order.status === "active" ||
                        order.status === "done") &&
                        order.kind === "service" && (
                          <Link
                            href="/dashboard/nutrition"
                            className="btn-primary flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold"
                          >
                            <IconToolsKitchen2 size={14} stroke={1.8} />
                            رفتن به رژیم
                          </Link>
                        )}
                      {order.status === "done" && (
                        <Link
                          href="/dashboard/progress"
                          className="dash-control flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold"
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
      </section>

      {/* پرداخت و پشتیبانی */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="dash-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--dash-line)] pb-3">
            <h3 className="dash-heading text-sm font-bold">روش‌های پرداخت</h3>
          </div>
          <div className="flex flex-col items-center justify-center gap-2 py-7 text-center">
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
