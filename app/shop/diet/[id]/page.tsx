/** صفحه جزئیات رژیم همراه امکان خرید. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  IconChevronLeft,
  IconFlame,
  IconSalad,
  IconToolsKitchen2,
  IconUserStar,
} from "@tabler/icons-react";

import { getDietDetail, getUserPurchases } from "@/src/lib/dashboard/queries";
import type { DietDayRow, DietPlanRow } from "@/src/lib/dashboard/types";
import { faNum } from "@/src/lib/dashboard/date";
import { TomanPrice } from "@/src/components/ui/toman-price";
import Breadcrumb from "@/src/components/ui/breadcrumb";
import { pageMetadata, plainText } from "@/src/lib/site";
import { DietPurchase } from "./diet-purchase";
import { DietDetailSkeleton } from "./diet-skeleton";

/** عنوان و توضیح صفحه از خود رژیم ساخته می‌شود. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await connection();

  const { id } = await params;
  const data = await getDietDetail(id);

  if (!data) {
    return { title: "رژیم پیدا نشد", robots: { index: false, follow: false } };
  }

  return pageMetadata({
    title: data.plan.title,
    description:
      plainText(data.plan.description) ||
      `جزئیات برنامه‌ی غذایی ${data.plan.title}، وعده‌ها و کالری روزانه در فیت‌پرو.`,
    path: `/shop/diet/${data.plan.id}`,
  });
}

const dayNames = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

const kindLabels: Record<string, string> = {
  cut: "رژیم کات (کاهش وزن)",
  bulk: "رژیم حجم (افزایش وزن)",
  maintain: "رژیم تثبیت",
};

const macroLabels: Record<string, string> = {
  protein: "پروتئین",
  carb: "کربوهیدرات",
  fat: "چربی",
};

/** جزئیات رژیم و وضعیت خرید کاربر. */
export default function DietPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DietDetailSkeleton />}>
      <DietContent params={params} />
    </Suspense>
  );
}

async function DietContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await params;
  const [data, purchases] = await Promise.all([
    getDietDetail(id),
    getUserPurchases(),
  ]);

  if (!data) notFound();

  const purchased = (purchases?.activeDietIds ?? []).includes(data.plan.id);

  return <DietDetail plan={data.plan} days={data.days} purchased={purchased} />;
}

/* ------------------------------------------------------------------ */

function DietDetail({
  plan,
  days,
  purchased,
}: {
  plan: DietPlanRow;
  days: DietDayRow[];
  purchased: boolean;
}) {
  const chips = [
    plan.kind ? kindLabels[plan.kind] : null,
    plan.target_calories ? `${faNum(plan.target_calories)} کالری` : null,
    plan.nutritionist_name ? `مربی تغذیه: ${plan.nutritionist_name}` : null,
  ].filter(Boolean) as string[];

  const macros = [
    { label: "پروتئین", value: plan.protein_pct },
    { label: "کربوهیدرات", value: plan.carb_pct },
    { label: "چربی", value: plan.fat_pct },
  ];

  return (
    <main className="BYekan min-h-screen px-4 pb-28 pt-28 md:mt-6 md:px-8 md:pb-12 md:pt-32 max-sm:mb-10 max-sm:mt-0">
      <div className="mx-auto max-w-3xl space-y-6">
        <Breadcrumb
          items={[{ label: "فروشگاه", href: "/shop" }, { label: plan.title }]}
        />

        {/* هیرو */}
        <article className="dash-card overflow-hidden rounded-[2rem]">
          <div
            className="relative h-52 overflow-hidden md:h-64"
            style={{
              backgroundImage:
                "radial-gradient(120% 120% at 85% 0%, rgba(255,248,226,0.95) 0%, rgba(22,163,74,0.55) 45%, rgba(19,41,28,0.98) 100%)",
            }}
          >
            <div
              aria-hidden
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <IconSalad
                size={72}
                stroke={1.2}
                className="text-white/85 drop-shadow-xl"
              />
            </div>
            <div className="absolute inset-x-5 bottom-5">
              <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/25 backdrop-blur-sm">
                رژیم غذایی
              </span>
              <h1 className="mt-2 text-xl font-extrabold leading-tight text-white drop-shadow md:text-2xl">
                {plan.title}
              </h1>
            </div>
          </div>

          <div className="p-6 md:p-8">
            {chips.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <span
                    key={chip}
                    className="dash-chip rounded-md px-2.5 py-1 text-[10.5px] font-bold"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}

            <p className="dash-muted text-sm leading-relaxed md:text-[15px]">
              {plan.description || "توضیحی برای این رژیم ثبت نشده است."}
            </p>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-[var(--dash-line)] pt-5">
              <div>
                <p className="dash-muted text-[10px]">هزینه‌ی رژیم</p>
                <div className="mt-1.5">
                  <TomanPrice value={0} size="lg" className="dash-heading" />
                </div>
              </div>

              <DietPurchase
                id={plan.id}
                title={plan.title}
                purchased={purchased}
              />
            </div>
          </div>
        </article>

        {/* مشخصات */}
        <section className="dash-card rounded-2xl p-6 md:p-8">
          <h2 className="dash-heading flex items-center gap-2 text-base font-extrabold">
            <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
            مشخصات رژیم
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconSalad size={17} stroke={1.9} className="dash-muted" />
              <div>
                <p className="dash-muted text-[10px]">نوع رژیم</p>
                <p className="dash-heading text-[12px] font-bold">
                  {plan.kind ? kindLabels[plan.kind] : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconFlame size={17} stroke={1.9} className="dash-muted" />
              <div>
                <p className="dash-muted text-[10px]">کالری هدف</p>
                <p className="dash-heading text-[12px] font-bold">
                  {plan.target_calories
                    ? `${faNum(plan.target_calories)} کالری`
                    : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconUserStar size={17} stroke={1.9} className="dash-muted" />
              <div>
                <p className="dash-muted text-[10px]">مربی تغذیه</p>
                <p className="dash-heading text-[12px] font-bold">
                  {plan.nutritionist_name || "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--dash-line)] p-3">
              <IconToolsKitchen2
                size={17}
                stroke={1.9}
                className="dash-muted"
              />
              <div>
                <p className="dash-muted text-[10px]">تعداد روزهای برنامه</p>
                <p className="dash-heading text-[12px] font-bold">
                  {days.length > 0 ? `${faNum(days.length)} روز` : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* درصد درشت‌مغذی‌ها */}
          {macros.some((macro) => macro.value) && (
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {macros.map((macro) => (
                <div
                  key={macro.label}
                  className="rounded-xl border border-[var(--dash-line)] p-3 text-center"
                >
                  <p className="dash-heading text-sm font-extrabold">
                    {macro.value ? `${faNum(macro.value)}٪` : "—"}
                  </p>
                  <p className="dash-muted mt-0.5 text-[10px]">{macro.label}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* برنامه‌ی هفتگی */}
        <section className="dash-card rounded-2xl p-6 md:p-8">
          <h2 className="dash-heading flex items-center gap-2 text-base font-extrabold">
            <span className="size-1.5 rounded-full bg-[var(--hero-accent)]" />
            برنامه‌ی هفتگی
          </h2>

          {days.length === 0 ? (
            <p className="dash-muted mt-3 text-xs leading-relaxed">
              روزهای این رژیم هنوز ثبت نشده است.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {days.map((day) => (
                <div
                  key={day.id}
                  className="rounded-2xl border border-[var(--dash-line)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="dash-heading text-[13px] font-extrabold">
                      {dayNames[day.day_of_week] ??
                        `روز ${day.day_of_week + 1}`}
                    </p>
                    <div className="dash-muted flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="dash-chip rounded-md px-2 py-0.5">
                        {faNum(day.target_calories)} کالری
                      </span>
                      <span className="dash-chip rounded-md px-2 py-0.5">
                        {faNum(day.meals.length)} وعده
                      </span>
                    </div>
                  </div>

                  {day.note && (
                    <p className="dash-muted mt-2 text-[11px] leading-relaxed">
                      {day.note}
                    </p>
                  )}

                  {day.meals.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {day.meals.map((meal) => (
                        <div
                          key={meal.id}
                          className="rounded-xl bg-[var(--dash-chip-bg)] p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="dash-heading text-[12px] font-bold">
                              {meal.title}
                              {meal.meal_time && (
                                <span
                                  className="dash-muted font-normal"
                                  dir="ltr"
                                >
                                  {" "}
                                  — {meal.meal_time.slice(0, 5)}
                                </span>
                              )}
                            </p>
                            <span className="dash-muted text-[10px]">
                              {faNum(meal.calories)} کالری
                              {meal.macro_primary
                                ? ` · ${macroLabels[meal.macro_primary]}`
                                : ""}
                            </span>
                          </div>

                          {meal.items.length > 0 && (
                            <ul className="dash-muted mt-2 space-y-1 border-t border-[var(--dash-line)] pt-2 text-[11px]">
                              {meal.items.map((itemRow) => (
                                <li
                                  key={itemRow.id}
                                  className="flex flex-wrap items-center justify-between gap-2"
                                >
                                  <span>{itemRow.name}</span>
                                  <span className="dash-muted">
                                    {[
                                      itemRow.amount_text,
                                      itemRow.calories
                                        ? `${faNum(itemRow.calories)} کالری`
                                        : null,
                                    ]
                                      .filter(Boolean)
                                      .join(" · ") || "—"}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-start">
          <Link
            href="/shop#shop-list"
            className="dash-control inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <IconChevronLeft size={16} stroke={2} />
            دیدن بقیه‌ی محصولات
          </Link>
        </div>
      </div>
    </main>
  );
}
