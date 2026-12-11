/** صفحه اصلی داشبورد: خلاصه فعالیت امروز، برنامه ورزشی، وعده‌ها و نمودار هفتگی. */
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import {
    IconArrowLeft,
    IconBarbell,
    IconClock,
    IconCoffee,
    IconDroplet,
    IconSalad,
    IconSoup,
    IconToolsKitchen2,
} from "@tabler/icons-react";
import { getDashboardData } from "@/src/lib/dashboard/queries";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { ProgramPlanCard } from "./program-plan-card";

/** عکس هر وعده، هم‌راستا با صفحه‌ی تغذیه */
function mealPhoto(title) {
    if (title.includes("صبح")) return "/nutrition/breakfast.jpg";
    if (title.includes("نهار")) return "/nutrition/lunch.jpg";
    if (title.includes("شام")) return "/nutrition/dinner.jpg";
    return "/nutrition/snack.jpg";
}
const weekdayLabels = [
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
    "شنبه",
];
/** آیکون مناسب هر وعده بر اساس عنوانش */
function mealIcon(title) {
    if (title.includes("صبح")) return IconCoffee;
    if (title.includes("نهار")) return IconToolsKitchen2;
    if (title.includes("شام")) return IconSoup;
    return IconSalad;
}
function weekdayLabel(date) {
    const day = new Date(`${date}T00:00:00Z`).getUTCDay();
    return weekdayLabels[day] ?? "";
}
export default function DashboardPage({ searchParams }) {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <DashboardContent searchParams={searchParams} />
        </Suspense>
    );
}
async function DashboardContent({ searchParams }) {
    const { date } = await searchParams;
    const data = await getDashboardData(date);
    if (!data) {
        return (
            <div className="dash-card rounded-2xl p-6 text-center">
                <p className="dash-heading font-bold">
                    برای دیدن داشبورد وارد حساب شوید.
                </p>
                <Link
                    href="/login"
                    className="btn-primary inline-block mt-4 rounded-xl px-4 py-2 text-sm font-bold"
                >
                    ورود به حساب
                </Link>
            </div>
        );
    }
    const {
        activity,
        todayDay,
        todayDayIsToday,
        todayExercises,
        activeProgram,
        programChoices,
        weekly,
        weekNo,
        todayMeals,
        savedPlan,
        tips,
    } = data;
    // حرکات روز برنامه برای وقتی کاربر دوره‌ی خریداری‌شده ندارد و برنامه‌اش
    // توسط مربی اختصاص داده شده است.
    const fallbackExercises = todayExercises.map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
        restSeconds: exercise.rest_seconds,
        imageUrl: null,
    }));
    const burned = activity.burned_calories ?? 0;
    const consumed = activity.consumed_calories ?? 0;
    const water = activity.water_glasses ?? 0;
    const waterTarget = activity.water_target || 8;
    const goalCalories = todayDay?.est_calories ?? 0;
    // اگر برنامه‌ی امروز کالری هدف ندارد (روز استراحت یا برنامه‌ی بدون
    // روزبندی)، حلقه با وجود کالری سوزانده‌شده خالی نمی‌ماند.
    const activityPercent =
        goalCalories > 0
            ? Math.min(100, Math.round((burned / goalCalories) * 100))
            : burned > 0
                ? 100
                : 0;
    const maxWeekly = Math.max(...weekly.map((item) => item.calories), 1);
    const weekTotal = weekly.reduce((sum, item) => sum + item.calories, 0);
    const weekMinutes = weekly.reduce((sum, item) => sum + item.minutes, 0);
    const weekSessions = weekly.reduce((sum, item) => sum + item.sessions, 0);
    return (
        <>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4 BYekan">
                {/* کارت ۱: مدت تمرین */}
                <div className="dash-card rounded-2xl p-5 flex items-center justify-between shadow-2xl">
                    <div>
                        <h2 className="font-bold text-base md:text-lg">مدت تمرین</h2>
                        <p className="text-xs md:text-sm mt-1">
                            {faNum(activity.workout_minutes)} دقیقه تمرین امروز
                        </p>
                    </div>
                    <div className="w-12 h-12 rounded-full dash-chip flex items-center justify-center shrink-0">
                        <IconClock size={24} stroke={2} />
                    </div>
                </div>

                {/* کارت ۲: مصرف آب */}
                <div className="dash-card rounded-2xl p-5 flex items-center justify-between">
                    <div>
                        <h2 className="font-bold text-base md:text-lg">
                            {" "}
                            نوشیدن روزانه آب
                        </h2>
                        <p className="text-xs md:text-sm mt-1">
                            {faNum(water)} لیوان از {faNum(waterTarget)} لیوان
                        </p>
                    </div>
                    <div className="w-12 h-12 rounded-full dash-chip flex items-center justify-center shrink-0">
                        <IconDroplet size={24} stroke={2} />
                    </div>
                </div>

                {/* کارت ۳: فعالیت امروز */}
                <div className="dash-card rounded-2xl p-5 flex items-center justify-between">
                    <div>
                        <h2 className="font-bold text-base md:text-lg">فعالیت امروز</h2>
                        <p className="text-xs md:text-sm mt-1">
                            کالری سوزانده‌شده: {faNum(burned)} کیلو کالری
                        </p>
                        <p className="dash-muted text-[12px] mt-1">
                            کالری دریافتی: {faNum(consumed)}
                        </p>
                    </div>
                    <ProgressRing value={activityPercent} />
                </div>
            </section>

            {/* ردیف میانی: برنامه‌ی ذخیره‌شده (راست) + وعده‌های امروز (چپ) */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* سمت راست: اطلاعات برنامه‌ی ذخیره‌شده */}
                <div className="flex flex-col">
                    <h3 className="dash-heading text-base font-bold mb-3">
                        برنامه‌ی ورزشی من
                    </h3>
                    <ProgramPlanCard
                        programs={programChoices}
                        fallbackExercises={fallbackExercises}
                        savedPlan={savedPlan}
                        activeTitle={activeProgram?.title ?? null}
                        activeCoach={activeProgram?.coach_name ?? null}
                        weekNo={weekNo}
                        todayLabel={todayDay?.label ?? null}
                        todayFocus={todayDay?.focus ?? null}
                        todayIsToday={todayDayIsToday}
                        isRest={Boolean(todayDay?.is_rest)}
                    />
                </div>

                {/* سمت چپ: وعده‌های امروز (فقط نام غذاها، بدون کالری) */}
                <div className="flex flex-col">
                    <h3 className="dash-heading text-base font-bold mb-3">
                        وعده‌های امروز
                    </h3>
                    <div className="dash-card flex flex-1 flex-col rounded-2xl p-5">
                        {todayMeals.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center gap-2 py-6 text-center">
                                <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--dash-chip-bg)]">
                                    <IconToolsKitchen2 size={24} stroke={1.6} />
                                </span>
                                <p className="dash-heading text-sm font-bold">
                                    هنوز رژیمی برای امروز نداری
                                </p>
                                <p className="dash-muted text-[12px] leading-relaxed">
                                    بعد از دریافت رژیم، وعده‌های صبحانه، ناهار و شام همین‌جا نمایش
                                    داده می‌شود.
                                </p>
                                <Link
                                    href="/dashboard/nutrition"
                                    className="dash-control mt-1 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold"
                                >
                                    بخش تغذیه
                                    <IconArrowLeft size={13} stroke={2} />
                                </Link>
                            </div>
                        ) : (
                            <div className="flex flex-1 flex-col gap-3">
                                {todayMeals.map((meal) => {
                                    const MealIcon = mealIcon(meal.title);
                                    return (
                                        <div
                                            key={meal.id}
                                            className="overflow-hidden rounded-2xl border border-[var(--dash-line)]"
                                        >
                                            {/* عکس بالا */}
                                            <div className="relative h-32 w-full">
                                                <Image
                                                    src={mealPhoto(meal.title)}
                                                    alt={meal.title}
                                                    fill
                                                    sizes="(max-width: 1024px) 100vw, 40vw"
                                                    className="object-cover"
                                                />
                                            </div>
                                            {/* نوشته‌ها زیر عکس */}
                                            <div className="p-3">
                                                <p className="dash-heading flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-bold">
                                                    <span className="flex items-center gap-1.5">
                                                        <MealIcon size={15} stroke={1.9} />
                                                        {meal.title}
                                                    </span>
                                                    {meal.mealTime && (
                                                        <span
                                                            className="dash-muted text-[11px]"
                                                            dir="ltr"
                                                        >
                                                            {meal.mealTime.slice(0, 5)}
                                                        </span>
                                                    )}
                                                </p>
                                                <ul className="mt-2 flex flex-wrap gap-1.5">
                                                    {meal.items.length > 0 ? (
                                                        meal.items.map((name, index) => (
                                                            <li
                                                                key={`${meal.id}-${index}`}
                                                                className="dash-muted rounded-md bg-[var(--dash-chip-bg)] px-2 py-0.5 text-[11.5px]"
                                                            >
                                                                {name}
                                                            </li>
                                                        ))
                                                    ) : (
                                                        <li className="dash-muted text-[11.5px]">
                                                            آیتمی برای این وعده ثبت نشده است.
                                                        </li>
                                                    )}
                                                </ul>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* نمودار و جدول پیشرفت هفتگی */}
            <section>
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="dash-heading text-base font-bold">
                        نمودار پیشرفت هفتگی
                    </h3>
                    <span className="dash-muted text-xs">کالری سوزی</span>
                </div>
                <div className="dash-card rounded-2xl p-5">
                    <div
                        className="flex h-32 items-end justify-between gap-2"
                        aria-hidden
                    >
                        {weekly.map((item) => (
                            <div
                                key={item.date}
                                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                            >
                                <span className="dash-muted text-[12px]">
                                    {faNum(item.calories)}
                                </span>
                                <div
                                    className="w-full rounded-t-md bg-(--hero-accent)/80"
                                    style={{
                                        height: `${Math.max(4, Math.round((item.calories / maxWeekly) * 88))}px`,
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                    <div className="dash-muted mt-2 flex items-center justify-between gap-1 text-[12px]">
                        {weekly.map((item) => (
                            <span key={item.date} className="flex-1 text-center">
                                {weekdayLabel(item.date)}
                            </span>
                        ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-(--dash-line) pt-3">
                        <span className="dash-muted flex items-center gap-1.5 text-[12px]">
                            <IconBarbell size={14} stroke={1.8} />
                            مجموع هفته
                        </span>
                        <span className="dash-heading text-sm font-extrabold">
                            {faNum(weekTotal)} کالری
                        </span>
                    </div>

                    {/* جدول پیشرفت هفتگی — داده از workout_sessions سرور */}
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[22rem] border-collapse text-[12px]">
                            <thead>
                                <tr className="dash-muted border-b border-(--dash-line)">
                                    <th className="py-2 text-start font-bold">روز</th>
                                    <th className="py-2 text-start font-bold">تاریخ</th>
                                    <th className="py-2 text-center font-bold">جلسه</th>
                                    <th className="py-2 text-center font-bold">دقیقه</th>
                                    <th className="py-2 text-center font-bold">کالری</th>
                                </tr>
                            </thead>
                            <tbody>
                                {weekly.map((item) => (
                                    <tr
                                        key={item.date}
                                        className="border-b border-[var(--dash-line)] last:border-0"
                                    >
                                        <td className="py-1.5">{weekdayLabel(item.date)}</td>
                                        <td className="py-1.5" dir="ltr">
                                            {isoToJalali(item.date)}
                                        </td>
                                        <td className="py-1.5 text-center">
                                            {item.done ? (
                                                <span className="inline-flex items-center rounded-md bg-[var(--hero-accent)] px-1.5 py-0.5 text-[12px] font-bold text-[var(--hero-accent-ink)]">
                                                    انجام شد
                                                </span>
                                            ) : (
                                                <span className="dash-muted">—</span>
                                            )}
                                        </td>
                                        <td className="py-1.5 text-center">
                                            {faNum(item.minutes)}
                                        </td>
                                        <td className="py-1.5 text-center">
                                            {faNum(item.calories)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="dash-heading font-extrabold">
                                    <td className="pt-2" colSpan={2}>
                                        جمع هفته
                                    </td>
                                    <td className="pt-2 text-center">{faNum(weekSessions)}</td>
                                    <td className="pt-2 text-center">{faNum(weekMinutes)}</td>
                                    <td className="pt-2 text-center">{faNum(weekTotal)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </section>

            {/* ردیف پایین: توصیه‌های روز از دیتابیس */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="dash-card rounded-2xl p-5 space-y-2">
                    <h4 className="dash-heading font-bold text-base">
                        {tips.health?.title ?? "توصیه روز"}
                    </h4>
                    <p className="dash-muted text-xs md:text-sm leading-relaxed BYekan">
                        {tips.health?.description ??
                            "نکات سلامت روزانه در بخش فیتنس منتشر می‌شود و همین‌جا نمایش داده می‌شود."}
                    </p>
                    {tips.health && (
                        <Link
                            href={`/fitness/${tips.health.id}`}
                            className="dash-muted inline-flex items-center gap-1 text-[12px] font-bold transition hover:text-[var(--hero-accent)]"
                        >
                            مطالعه‌ی کامل
                            <IconArrowLeft size={13} stroke={2} />
                        </Link>
                    )}
                </div>

                <div className="dash-card rounded-2xl p-5 space-y-2">
                    <h4 className="dash-heading font-bold text-base">
                        {tips.nutrition?.title ?? "نکته تغذیه‌ای"}
                    </h4>
                    <p className="dash-muted text-xs md:text-sm leading-relaxed BYekan">
                        {tips.nutrition?.description ??
                            "نکات تغذیه‌ای از کتابخانه‌ی فیتنس خوانده و همین‌جا نمایش داده می‌شود."}
                    </p>
                    {tips.nutrition && (
                        <Link
                            href={`/fitness/${tips.nutrition.id}`}
                            className="dash-muted inline-flex items-center gap-1 text-[12px] font-bold transition hover:text-[var(--hero-accent)]"
                        >
                            مطالعه‌ی کامل
                            <IconArrowLeft size={13} stroke={2} />
                        </Link>
                    )}
                </div>
            </section>
        </>
    );
}
/** حلقه‌ی درصدی فعالیت امروز — طبق عدد واقعی درصد پر می‌شود. */
function ProgressRing({ value }) {
    const size = 56;
    const stroke = 5;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const percent = Math.max(0, Math.min(100, Math.round(value)));
    const offset = circumference - (percent / 100) * circumference;
    return (
        <div
            className="relative shrink-0"
            style={{ width: size, height: size }}
            role="img"
            aria-label={`${faNum(percent)} درصد از فعالیت امروز`}
        >
            <svg width={size} height={size} className="-rotate-90" aria-hidden>
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    style={{ stroke: "var(--dash-line)" }}
                    strokeWidth={stroke}
                />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    style={{ stroke: "var(--hero-accent)" }}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[12px] font-extrabold Inter">
                {faNum(percent)} ٪
            </span>
        </div>
    );
}
