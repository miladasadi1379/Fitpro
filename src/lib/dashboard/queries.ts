import { cache } from "react";
import { connection } from "next/server";
import { createClient } from "@/src/utils/supabase/server";
import type {
  BodyMeasurementRow,
  CoachRow,
  CourseReactionRow,
  DailyActivityRow,
  DietDayRow,
  FitnessCategory,
  FitnessContentRow,
  DietMealItemRow,
  DietMealRow,
  DietPlanRow,
  ExerciseLogRow,
  InAppNotificationRow,
  MealLogRow,
  NotificationRow,
  OrderItemRow,
  OrderRow,
  PersonalRecordRow,
  ProfileRow,
  ProgramDayRow,
  ProgramExerciseRow,
  ProgramRow,
  ProgressPhotoRow,
  SavedPlanRow,
  SupportTicketMessageRow,
  SupportTicketRow,
  UserProgramRow,
  Viewer,
  WaterLogRow,
  WeeklyReportRow,
  WorkoutSessionRow,
} from "./types";

const TEHRAN = "Asia/Tehran";

/** تاریخ امروز به وقت تهران با فرمت YYYY-MM-DD */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TEHRAN,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** تاریخ n روز قبل (به وقت تهران) با فرمت YYYY-MM-DD */
export function isoDaysAgo(days: number) {
  return isoDaysAgoFrom(todayISO(), days);
}

/** n روز قبل از یک تاریخ YYYY-MM-DD */
export function isoDaysAgoFrom(baseISO: string, days: number) {
  const [year, month, day] = baseISO.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/** اندیس روز هفته یک تاریخ YYYY-MM-DD با شروع شنبه: شنبه=۰ … جمعه=۶ */
export function weekdayIndexFor(dateISO: string) {
  const jsDay = new Date(`${dateISO}T00:00:00Z`).getUTCDay(); // ۰=یکشنبه
  return (jsDay + 1) % 7;
}

/** شروع هفته‌ی فارسی (شنبه) تاریخ داده‌شده */
export function weekStartISO(dateISO: string = todayISO()) {
  return isoDaysAgoFrom(dateISO, weekdayIndexFor(dateISO));
}

/** تشخیص فرمت YYYY-MM-DD */
export function isValidISODate(
  value: string | undefined | null,
): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** ایندکس روز هفته با شروع شنبه: شنبه=۰ … جمعه=۶ */
export function weekdayIndex() {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: TEHRAN,
    weekday: "short",
  }).format(new Date());
  const map: Record<string, number> = {
    Sat: 0,
    Sun: 1,
    Mon: 2,
    Tue: 3,
    Wed: 4,
    Thu: 5,
    Fri: 6,
  };
  return map[weekday] ?? 0;
}

async function db() {
  return createClient();
}

/**
 * کاربر جاری + پروفایلش. اگر پروفایل (به هر دلیلی) ساخته نشده باشد،
 * همان لحظه ساخته می‌شود تا بقیه‌ی صفحه‌ها داده‌ی معتبر داشته باشند.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // با Cache Components، هر دسترسی به داده‌ی درخواستی (کاربر، تاریخ امروز، …)
  // باید بعد از connection() انجام شود تا از پیش‌رندر خارج شود.
  await connection();

  const supabase = await db();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let profile = (existing as ProfileRow | null) ?? null;

  if (!profile) {
    const fallbackName =
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      null;

    const { data: created } = await supabase
      .from("profiles")
      .upsert({ id: user.id, full_name: fallbackName }, { onConflict: "id" })
      .select("*")
      .maybeSingle();

    profile = (created as ProfileRow | null) ?? null;
  }

  return { id: user.id, email: user.email ?? null, profile };
});

/** تنظیمات اعلان کاربر. */
export async function getNotifications(
  userId: string,
): Promise<NotificationRow | null> {
  const supabase = await db();
  const { data } = await supabase
    .from("notification_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  return (data as NotificationRow | null) ?? null;
}

/** آخرین اندازه‌گیری ثبت‌شده‌ی کاربر. */
export async function getLatestMeasurement(
  userId: string,
): Promise<BodyMeasurementRow | null> {
  const supabase = await db();
  const { data } = await supabase
    .from("body_measurements")
    .select("*")
    .eq("user_id", userId)
    .order("measured_on", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data as BodyMeasurementRow | null) ?? null;
}

/* ------------------------------------------------------------------ */
/* داشبورد                                                            */
/* ------------------------------------------------------------------ */

/** یک وعده‌ی امروز برای کارت داشبورد. */
export type DashboardMeal = {
  id: string;
  title: string;
  mealTime: string | null;
  items: string[];
};

/** داده‌های صفحه‌ی اصلی داشبورد. */
export type DashboardData = {
  viewer: Viewer;
  activity: DailyActivityRow;
  todaySession: WorkoutSessionRow | null;
  todayDay: ProgramDayRow | null;
  todayDayIsToday: boolean;
  todayExercises: ProgramExerciseRow[];
  activeProgram: UserProgramRow | null;
  /** دوره‌های خریداری‌شده با حرکاتشان؛ برای انتخاب برنامه در کارت داشبورد. */
  programChoices: {
    key: string;
    title: string;
    days: PurchasedDay[];
    exercises: PurchasedExercise[];
  }[];
  weekNo: number;
  todayMeals: DashboardMeal[];
  savedPlan: SavedPlanRow | null;
  tips: {
    health: FitnessContentRow | null;
    nutrition: FitnessContentRow | null;
  };
  weekly: {
    date: string;
    calories: number;
    minutes: number;
    sessions: number;
    done: boolean;
  }[];
};

/**
 * کالری هر جلسه‌ی تمام‌شده. اگر کالری ثبت نشده باشد از مدت جلسه تخمین زده
 * می‌شود (حدود ۷ کیلوکالری در دقیقه) تا کارت «کالری سوزانده‌شده» صفر نماند.
 */
function sessionCalories(row: {
  calories_burned: number | null;
  duration_min: number | null;
}) {
  const stored = row.calories_burned ?? 0;
  if (stored > 0) return stored;
  return Math.round((row.duration_min ?? 0) * 7);
}

const emptyActivity = (userId: string): DailyActivityRow => ({
  user_id: userId,
  day: todayISO(),
  burned_calories: 0,
  workout_minutes: 0,
  consumed_calories: 0,
  water_glasses: 0,
  water_target: 8,
});

/** خلاصه‌ی امروز: فعالیت، برنامه‌ی ورزشی، وعده‌ها و نمودار هفته. */
export async function getDashboardData(
  dateISO?: string,
): Promise<DashboardData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;

  const supabase = await db();
  const today = isValidISODate(dateISO) ? dateISO : todayISO();
  const weekStart = isoDaysAgoFrom(today, 6);

  const [
    todaySessionsRes,
    todayMealLogsRes,
    activeProgramRes,
    weekSessionsRes,
    waterRes,
    healthTipRes,
    nutritionTipRes,
    savedPlanRes,
  ] = await Promise.all([
    supabase
      .from("workout_sessions")
      .select("duration_min, calories_burned")
      .eq("scheduled_on", today)
      .eq("status", "done"),
    supabase
      .from("meal_logs")
      .select("calories")
      .eq("logged_on", today)
      .eq("is_done", true),
    supabase
      .from("user_programs")
      .select("*")
      .eq("status", "active")
      .order("started_on", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("workout_sessions")
      .select("*")
      .gte("scheduled_on", weekStart)
      .lte("scheduled_on", today),
    supabase
      .from("water_logs")
      .select("*")
      .eq("logged_on", today)
      .maybeSingle(),
    // توصیه‌های روز از کتابخانه‌ی فیتنس (دسته‌ی نکات سلامت و تغذیه)
    supabase
      .from("fitness_contents")
      .select("*")
      .eq("category", "tip")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("fitness_contents")
      .select("*")
      .eq("category", "nutrition")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    // برنامه‌ی مختصری که کاربر از دوره‌های خریداری‌شده ذخیره کرده است
    supabase
      .from("saved_plans")
      .select("*")
      .eq("user_id", viewer.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  // خلاصه‌ی روز مستقیماً از جلسات و وعده‌ها با تاریخ تهران حساب می‌شود؛
  // نمای v_daily_activity به current_date پایگاه‌داده (UTC) وابسته است.
  const todaySessions =
    (todaySessionsRes.data as
      | { duration_min: number | null; calories_burned: number | null }[]
      | null) ?? [];
  const todayMealLogs =
    (todayMealLogsRes.data as { calories: number }[] | null) ?? [];
  const activity: DailyActivityRow = {
    ...emptyActivity(viewer.id),
    day: today,
    burned_calories: todaySessions.reduce(
      (sum, row) => sum + sessionCalories(row),
      0,
    ),
    workout_minutes: todaySessions.reduce(
      (sum, row) => sum + (row.duration_min ?? 0),
      0,
    ),
    consumed_calories: todayMealLogs.reduce(
      (sum, row) => sum + (row.calories ?? 0),
      0,
    ),
  };

  const water = waterRes.data as WaterLogRow | null;
  if (water) {
    activity.water_glasses = water.glasses;
    activity.water_target = water.target_glasses;
  }

  let activeProgram = (activeProgramRes.data as UserProgramRow | null) ?? null;

  // آخرین دوره‌ی خریداری‌شده مبنای «برنامه‌ی امروز» است و همان فهرست،
  // گزینه‌های انتخاب برنامه در کارت «برنامه‌ی ورزشی من» را می‌سازد.
  const purchasedCourses = (
    await getPurchasedCourses(supabase, viewer.id)
  ).filter((course) => course.status !== "cancelled");
  const purchasedProgramId =
    purchasedCourses.find((course) => course.programId)?.programId ?? null;
  const programChoices = purchasedCourses.map((course) => ({
    key: course.key,
    title: course.title,
    days: course.days,
    exercises: course.exercises,
  }));

  if (purchasedProgramId) {
    const { data: purchasedUserProgram } = await supabase
      .from("user_programs")
      .select("*")
      .eq("user_id", viewer.id)
      .eq("program_id", purchasedProgramId)
      .order("started_on", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (purchasedUserProgram) {
      activeProgram = purchasedUserProgram as UserProgramRow;
    } else {
      // سفارش ثبت شده ولی ردیف user_programs ساخته نشده؛ مستقیم از خود برنامه استفاده می‌کنیم.
      const { data: purchasedProgram } = await supabase
        .from("programs")
        .select("*")
        .eq("id", purchasedProgramId)
        .maybeSingle();

      const programRow = purchasedProgram as ProgramRow | null;
      if (programRow) {
        activeProgram = {
          id: `purchase-${programRow.id}`,
          program_id: programRow.id,
          title: programRow.title,
          coach_name: programRow.coach_name,
          goal: programRow.goal,
          status: "active",
          started_on: today,
          ends_on: null,
          adherence_pct: null,
          result_note: null,
          coach_note: null,
          coach_note_at: null,
        };
      }
    }
  }

  // شماره‌ی هفته‌ی جاری برنامه (۱ = هفته‌ی اول)
  const weekNo = activeProgram?.started_on
    ? Math.max(
        1,
        Math.floor(
          (Date.parse(`${today}T00:00:00Z`) -
            Date.parse(`${activeProgram.started_on}T00:00:00Z`)) /
            86400000 /
            7,
        ) + 1,
      )
    : 1;

  let todayDay: ProgramDayRow | null = null;
  let todayExercises: ProgramExerciseRow[] = [];
  let todaySession: WorkoutSessionRow | null = null;
  let todayDayIsToday = false;

  // شناسه‌ی برنامه‌ای که باید خلاصه‌ی حرکاتش را نشان دهیم: اول آخرین خرید،
  // بعد program_id ردیف user_programs و در نهایت تطبیق با عنوان.
  let programForTodayId: string | null =
    purchasedProgramId ?? activeProgram?.program_id ?? null;

  if (!programForTodayId && activeProgram?.title) {
    const { data: programByTitle } = await supabase
      .from("programs")
      .select("id")
      .ilike("title", activeProgram.title.trim())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    programForTodayId = (programByTitle?.id as string | undefined) ?? null;
  }

  if (programForTodayId) {
    // همه‌ی روزهای برنامه را می‌خوانیم تا اگر هفته‌ی جاری/روز امروز ثبت نشده
    // بود، بتوانیم خلاصه‌ی یکی از روزهای ذخیره‌شده را نشان دهیم.
    const { data: days } = await supabase
      .from("program_days")
      .select("*")
      .eq("program_id", programForTodayId)
      .order("week_no", { ascending: true })
      .order("day_of_week", { ascending: true });

    const allDays = (days as ProgramDayRow[] | null) ?? [];
    const weekday = weekdayIndexFor(today);

    const weekDays = allDays.filter((d) => d.week_no === weekNo);
    const firstWeekDays = allDays.filter((d) => d.week_no === 1);
    const baseDays =
      weekDays.length > 0
        ? weekDays
        : firstWeekDays.length > 0
          ? firstWeekDays
          : allDays;

    const exactDay = baseDays.find((d) => d.day_of_week === weekday) ?? null;
    const upcomingTrainingDay =
      baseDays.find((d) => !d.is_rest && d.day_of_week > weekday) ??
      baseDays.find((d) => !d.is_rest) ??
      null;

    todayDay = exactDay ?? upcomingTrainingDay ?? baseDays[0] ?? null;
    todayDayIsToday = Boolean(exactDay);

    if (todayDay) {
      const [exercisesRes, sessionRes] = await Promise.all([
        supabase
          .from("program_exercises")
          .select("*")
          .eq("program_day_id", todayDay.id)
          .order("position", { ascending: true }),
        exactDay
          ? supabase
              .from("workout_sessions")
              .select("*")
              .eq("scheduled_on", today)
              .eq("program_day_id", todayDay.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      todayExercises = (exercisesRes.data as ProgramExerciseRow[] | null) ?? [];
      todaySession = (sessionRes.data as WorkoutSessionRow | null) ?? null;
    }
  }

  const weekSessions =
    (weekSessionsRes.data as WorkoutSessionRow[] | null) ?? [];
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = isoDaysAgoFrom(today, 6 - index);
    const daySessions = weekSessions.filter((s) => s.scheduled_on === date);
    const doneSessions = daySessions.filter((s) => s.status === "done");
    return {
      date,
      calories: doneSessions.reduce(
        (sum, s) => sum + sessionCalories(s),
        0,
      ),
      minutes: doneSessions.reduce((sum, s) => sum + (s.duration_min ?? 0), 0),
      sessions: doneSessions.length,
      done: doneSessions.length > 0,
    };
  });

  // وعده‌های امروز: از رژیم فعال کاربر (و اگر نبود، آخرین رژیم منتشرشده)
  let dietPlanId: string | null = null;
  const { data: userDiet } = await supabase
    .from("user_diet_plans")
    .select("diet_plan_id")
    .eq("user_id", viewer.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (userDiet?.diet_plan_id) {
    dietPlanId = userDiet.diet_plan_id as string;
  } else {
    const { data: publishedPlan } = await supabase
      .from("diet_plans")
      .select("id")
      .eq("is_published", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    dietPlanId = (publishedPlan?.id as string | undefined) ?? null;
  }

  let todayMeals: DashboardMeal[] = [];
  if (dietPlanId) {
    const { data: dietDay } = await supabase
      .from("diet_days")
      .select("id")
      .eq("diet_plan_id", dietPlanId)
      .eq("day_of_week", weekdayIndexFor(today))
      .maybeSingle();

    if (dietDay?.id) {
      const { data: mealRows } = await supabase
        .from("diet_meals")
        .select(
          "id, title, meal_time, position, diet_meal_items(name, position)",
        )
        .eq("diet_day_id", dietDay.id)
        .order("position", { ascending: true });

      type RawMeal = {
        id: string;
        title: string;
        meal_time: string | null;
        position: number;
        diet_meal_items: { name: string; position: number }[] | null;
      };

      todayMeals = ((mealRows as RawMeal[] | null) ?? [])
        .sort((a, b) => a.position - b.position)
        .map((meal) => ({
          id: meal.id,
          title: meal.title,
          mealTime: meal.meal_time,
          items: [...(meal.diet_meal_items ?? [])]
            .sort((a, b) => a.position - b.position)
            .map((item) => item.name),
        }));
    }
  }

  return {
    viewer,
    activity,
    todaySession,
    todayDay,
    todayDayIsToday,
    todayExercises,
    activeProgram,
    programChoices,
    weekNo,
    todayMeals,
    savedPlan: (savedPlanRes.data as SavedPlanRow | null) ?? null,
    tips: {
      health: (healthTipRes.data as FitnessContentRow | null) ?? null,
      nutrition: (nutritionTipRes.data as FitnessContentRow | null) ?? null,
    },
    weekly,
  };
}

/* ------------------------------------------------------------------ */
/* پروفایل                                                            */
/* ------------------------------------------------------------------ */

export type ProfilePageData = {
  viewer: Viewer;
  notifications: NotificationRow | null;
  latestMeasurement: BodyMeasurementRow | null;
};

/** نشست کاربر، تنظیمات اعلان و آخرین اندازه‌گیری. */
export async function getProfilePageData(): Promise<ProfilePageData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;

  const [notifications, latestMeasurement] = await Promise.all([
    getNotifications(viewer.id),
    getLatestMeasurement(viewer.id),
  ]);

  return { viewer, notifications, latestMeasurement };
}

/* ------------------------------------------------------------------ */
/* برنامه‌های تمرینی                                                    */
/* ------------------------------------------------------------------ */

export type WorkoutDay = {
  day: ProgramDayRow;
  exercises: ProgramExerciseRow[];
  session: WorkoutSessionRow | null;
  logs: ExerciseLogRow[];
};

/** حرکت یک دوره‌ی خریداری‌شده (برای نمایش مرحله‌به‌مرحله). */
export type PurchasedExercise = {
  id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  restSeconds: number | null;
  /** اگر ستون تصویر در program_exercises وجود داشته باشد */
  imageUrl: string | null;
};

/** یک روز از برنامه‌ی خریداری‌شده همراه با حرکاتش. */
export type PurchasedDay = {
  id: string;
  label: string;
  focus: string;
  isRest: boolean;
  exercises: PurchasedExercise[];
};

/** دوره‌ی خریداری‌شده، استخراج‌شده از سفارش‌ها. */
export type PurchasedCourse = {
  key: string;
  title: string;
  orderCode: string;
  orderId: string;
  programId: string | null;
  status: OrderRow["status"];
  placedOn: string;
  exercises: PurchasedExercise[];
  /** روزهای برنامه (هفته‌ی اول) هر کدام با حرکات همان روز */
  days: PurchasedDay[];
  /** کاربر این دوره را پسندیده است (course_reactions.liked) */
  liked: boolean;
  /** کاربر این دوره را ذخیره کرده است (course_reactions.saved) */
  saved: boolean;
};

type Db = Awaited<ReturnType<typeof db>>;

type CourseOrder = {
  id: string;
  code: string;
  title: string;
  status: OrderRow["status"];
  placed_on: string;
};

/**
 * دوره‌های خریداری‌شده‌ی کاربر از سفارش‌ها، همراه با حرکات واقعی هر برنامه.
 * مشترک بین کارت «برنامه‌ی ورزشی من» داشبورد و فهرست دوره‌ها در صفحه‌ی تمرین.
 */
async function getPurchasedCourses(
  supabase: Db,
  userId: string,
): Promise<PurchasedCourse[]> {
  const { data: orderRows } = await supabase
    .from("orders")
    .select("id, code, title, kind, status, placed_on")
    .eq("user_id", userId)
    .eq("kind", "course")
    .order("placed_on", { ascending: false })
    .order("created_at", { ascending: false });

  const orders = (orderRows as CourseOrder[] | null) ?? [];
  if (orders.length === 0) return [];

  const { data: itemRows } = await supabase
    .from("order_items")
    .select("id, order_id, title, program_id")
    .in(
      "order_id",
      orders.map((order) => order.id),
    );

  const items =
    (itemRows as
      | {
          id: string;
          order_id: string;
          title: string;
          program_id: string | null;
        }[]
      | null) ?? [];

  const purchased: PurchasedCourse[] = [];
  const seenTitles = new Set<string>();

  for (const order of orders) {
    const orderEntries = items.filter((item) => item.order_id === order.id);
    const entries =
      orderEntries.length > 0
        ? orderEntries
        : [
            {
              id: order.id,
              order_id: order.id,
              title: order.title,
              program_id: null,
            },
          ];

    for (const entry of entries) {
      if (seenTitles.has(entry.title)) continue;
      seenTitles.add(entry.title);
      purchased.push({
        key: `${order.id}:${entry.id}`,
        title: entry.title,
        orderCode: order.code,
        orderId: order.id,
        programId: entry.program_id,
        status: order.status,
        placedOn: order.placed_on,
        exercises: [],
        days: [],
        liked: false,
        saved: false,
      });
    }
  }

  const programIds = [
    ...new Set(
      purchased
        .map((course) => course.programId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  if (programIds.length === 0) return purchased;

  const { data: dayRows } = await supabase
    .from("program_days")
    .select("id, program_id, day_of_week, week_no, label, focus, is_rest")
    .in("program_id", programIds)
    .eq("week_no", 1)
    .order("day_of_week", { ascending: true });

  type PurchasedDayRow = {
    id: string;
    program_id: string;
    day_of_week: number;
    week_no: number;
    label: string;
    focus: string;
    is_rest: boolean;
  };

  const days = (dayRows as PurchasedDayRow[] | null) ?? [];
  if (days.length === 0) return purchased;

  const { data: exerciseRows } = await supabase
    .from("program_exercises")
    .select("*")
    .in(
      "program_day_id",
      days.map((day) => day.id),
    )
    .order("position", { ascending: true });

  type PurchasedExerciseRow = ProgramExerciseRow & {
    image_url?: string | null;
  };

  const exercises =
    (exerciseRows as PurchasedExerciseRow[] | null) ?? [];

  const toExercise = (row: PurchasedExerciseRow): PurchasedExercise => ({
    id: row.id,
    name: row.name,
    sets: row.sets,
    reps: row.reps,
    restSeconds: row.rest_seconds,
    imageUrl: row.image_url ?? null,
  });

  for (const course of purchased) {
    if (!course.programId) continue;
    const courseDays = days.filter(
      (day) => day.program_id === course.programId,
    );

    course.days = courseDays.map((day) => ({
      id: day.id,
      label: day.label,
      focus: day.focus,
      isRest: day.is_rest,
      exercises: exercises
        .filter((row) => row.program_day_id === day.id)
        .map(toExercise),
    }));
    course.exercises = course.days.flatMap((day) => day.exercises);
  }

  return purchased;
}

/** داده‌های صفحه‌ی برنامه‌های من. */
export type WorkoutsData = {
  viewer: Viewer;
  today: string;
  weekday: number;
  activeProgram: UserProgramRow | null;
  days: WorkoutDay[];
  weekStats: { done: number; total: number; calories: number };
  archive: UserProgramRow[];
  purchased: PurchasedCourse[];
  savedPlans: SavedPlanRow[];
  /** جلسه‌ی دستی امروز (بدون روز برنامه) برای نمایش وضعیت ثبت در صفحه */
  manualSession: WorkoutSessionRow | null;
};

/** برنامه‌ی فعال، جلسات هفته، خریدها و برنامه‌های ذخیره‌شده. */
export async function getWorkoutsData(): Promise<WorkoutsData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;

  const supabase = await db();
  const today = todayISO();
  const weekStart = isoDaysAgo(6);

  const [
    activeProgramRes,
    archiveRes,
    weekSessionsRes,
    savedPlansRes,
    manualSessionRes,
  ] = await Promise.all([
    supabase
      .from("user_programs")
      .select("*")
      .eq("status", "active")
      .order("started_on", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("user_programs")
      .select("*")
      .in("status", ["completed", "cancelled"])
      .order("started_on", { ascending: false })
      .limit(10),
    supabase
      .from("workout_sessions")
      .select("*")
      .gte("scheduled_on", weekStart)
      .lte("scheduled_on", today),
    supabase
      .from("saved_plans")
      .select("*")
      .order("created_at", { ascending: false }),
    // جلسه‌ی دستی امروز (program_day_id = null) برای وضعیت «ثبت شد».
    // ایندکس یکتای جدول، NULL را تکراری نمی‌داند؛ پس کوئری با کاربر و ردیف
    // آخر محدود می‌شود تا maybeSingle روی چند ردیف خطا ندهد.
    supabase
      .from("workout_sessions")
      .select("*")
      .eq("user_id", viewer.id)
      .eq("scheduled_on", today)
      .is("program_day_id", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const activeProgram =
    (activeProgramRes.data as UserProgramRow | null) ?? null;
  const archive = (archiveRes.data as UserProgramRow[] | null) ?? [];
  const weekSessions =
    (weekSessionsRes.data as WorkoutSessionRow[] | null) ?? [];

  const purchased = await getPurchasedCourses(supabase, viewer.id);

  // قلب و ذخیره‌ی کاربر روی خریدها؛ اگر جدول ساخته نشده باشد، همه خاموش است.
  const { data: reactionRows } = await supabase
    .from("course_reactions")
    .select("course_key, liked, saved")
    .eq("user_id", viewer.id);

  const reactions = new Map(
    (
      (reactionRows as
        | Pick<CourseReactionRow, "course_key" | "liked" | "saved">[]
        | null) ?? []
    ).map((row) => [row.course_key, row] as const),
  );

  for (const course of purchased) {
    const reaction = reactions.get(course.key);
    course.liked = reaction?.liked ?? false;
    course.saved = reaction?.saved ?? false;
  }

  const savedPlans = (savedPlansRes.data as SavedPlanRow[] | null) ?? [];

  let days: WorkoutDay[] = [];

  if (activeProgram?.program_id) {
    const { data: dayRows } = await supabase
      .from("program_days")
      .select("*")
      .eq("program_id", activeProgram.program_id)
      .eq("week_no", 1)
      .order("day_of_week", { ascending: true });

    const dayList = (dayRows as ProgramDayRow[] | null) ?? [];
    const dayIds = dayList.map((d) => d.id);

    let exercises: ProgramExerciseRow[] = [];
    let sessions: WorkoutSessionRow[] = [];

    if (dayIds.length > 0) {
      const [exercisesRes, sessionsRes] = await Promise.all([
        supabase
          .from("program_exercises")
          .select("*")
          .in("program_day_id", dayIds)
          .order("position", { ascending: true }),
        supabase
          .from("workout_sessions")
          .select("*")
          .in("program_day_id", dayIds)
          .gte("scheduled_on", weekStart)
          .lte("scheduled_on", today),
      ]);

      exercises = (exercisesRes.data as ProgramExerciseRow[] | null) ?? [];
      sessions = (sessionsRes.data as WorkoutSessionRow[] | null) ?? [];
    }

    const sessionIds = sessions.map((s) => s.id);
    let logs: ExerciseLogRow[] = [];

    if (sessionIds.length > 0) {
      const { data: logRows } = await supabase
        .from("exercise_logs")
        .select("*")
        .in("session_id", sessionIds);
      logs = (logRows as ExerciseLogRow[] | null) ?? [];
    }

    days = dayList.map((day) => {
      const session = sessions.find((s) => s.program_day_id === day.id) ?? null;
      return {
        day,
        exercises: exercises.filter((e) => e.program_day_id === day.id),
        session,
        logs: session ? logs.filter((l) => l.session_id === session.id) : [],
      };
    });
  }

  const doneSessions = weekSessions.filter((s) => s.status === "done");

  return {
    viewer,
    today,
    weekday: weekdayIndexFor(today),
    activeProgram,
    days,
    weekStats: {
      done: doneSessions.length,
      total: days.filter((d) => !d.day.is_rest).length,
      calories: doneSessions.reduce(
        (sum, s) => sum + sessionCalories(s),
        0,
      ),
    },
    archive,
    purchased,
    savedPlans,
    manualSession:
      (manualSessionRes.data as WorkoutSessionRow | null) ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* تغذیه                                                              */
/* ------------------------------------------------------------------ */

export type NutritionData = {
  viewer: Viewer;
  today: string;
  weekday: number;
  plan: DietPlanRow | null;
  days: DietDayRow[];
  logs: MealLogRow[];
  /** لاگ‌های کل هفته‌ی جاری برای نمودار «نمای هفته» */
  weekLogs: MealLogRow[];
  water: WaterLogRow | null;
  measurements: BodyMeasurementRow[];
};

/** بازه‌ی هفته‌ی فارسی (شنبه…جمعه) برای یک تاریخ YYYY-MM-DD */
function persianWeekRange(dateISO: string) {
  const date = new Date(`${dateISO}T00:00:00Z`);
  const diff = (date.getUTCDay() + 1) % 7; // ۰=شنبه … ۶=جمعه
  const start = new Date(date);
  start.setUTCDate(start.getUTCDate() - diff);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

/** رژیم فعال، وعده‌های روز و لاگ‌های غذا و آب. */
export async function getNutritionData(
  dateISO?: string,
): Promise<NutritionData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;

  const supabase = await db();
  const today = isValidISODate(dateISO) ? dateISO : todayISO();
  const week = persianWeekRange(today);

  const [planRes, logsRes, weekLogsRes, waterRes, measurementsRes] =
    await Promise.all([
    supabase
      .from("diet_plans")
      .select(
        `id, slug, title, description, nutritionist_name, kind, target_calories, protein_pct, carb_pct, fat_pct,
         diet_days (
           id, diet_plan_id, day_of_week, target_calories, note,
           diet_meals (
             id, diet_day_id, position, title, meal_time, calories, macro_primary,
             diet_meal_items ( * )
           )
         )`,
      )
      .eq("is_published", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase.from("meal_logs").select("*").eq("logged_on", today),
    supabase
      .from("meal_logs")
      .select("*")
      .gte("logged_on", week.start)
      .lte("logged_on", week.end),
    supabase
      .from("water_logs")
      .select("*")
      .eq("logged_on", today)
      .maybeSingle(),
    supabase
      .from("body_measurements")
      .select("*")
      .order("measured_on", { ascending: false })
      .limit(6),
  ]);

  type PlanWithDays = DietPlanRow & {
    diet_days: (Omit<DietDayRow, "meals"> & {
      diet_meals: (Omit<DietMealRow, "items"> & {
        diet_meal_items: DietMealItemRow[];
      })[];
    })[];
  };

  const rawPlan = planRes.data as PlanWithDays | null;

  const plan: DietPlanRow | null = rawPlan
    ? {
        id: rawPlan.id,
        slug: rawPlan.slug,
        title: rawPlan.title,
        description: rawPlan.description,
        nutritionist_name: rawPlan.nutritionist_name,
        kind: rawPlan.kind,
        target_calories: rawPlan.target_calories,
        protein_pct: rawPlan.protein_pct,
        carb_pct: rawPlan.carb_pct,
        fat_pct: rawPlan.fat_pct,
      }
    : null;

  const days: DietDayRow[] = (rawPlan?.diet_days ?? [])
    .map((day) => ({
      id: day.id,
      diet_plan_id: day.diet_plan_id,
      day_of_week: day.day_of_week,
      target_calories: day.target_calories,
      note: day.note,
      meals: [...(day.diet_meals ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((meal) => ({
          id: meal.id,
          diet_day_id: meal.diet_day_id,
          position: meal.position,
          title: meal.title,
          meal_time: meal.meal_time,
          calories: meal.calories,
          macro_primary: meal.macro_primary,
          items: [...(meal.diet_meal_items ?? [])].sort(
            (a, b) => a.position - b.position,
          ),
        })),
    }))
    .sort((a, b) => a.day_of_week - b.day_of_week);

  return {
    viewer,
    today,
    weekday: weekdayIndexFor(today),
    plan,
    days,
    logs: (logsRes.data as MealLogRow[] | null) ?? [],
    weekLogs: (weekLogsRes.data as MealLogRow[] | null) ?? [],
    water: (waterRes.data as WaterLogRow | null) ?? null,
    measurements: (measurementsRes.data as BodyMeasurementRow[] | null) ?? [],
  };
}

/* ------------------------------------------------------------------ */
/* پیشرفت                                                             */
/* ------------------------------------------------------------------ */

export type ProgressWeekRow = {
  weekNo: number;
  start: string;
  end: string;
  done: number;
  total: number;
  minutes: number;
  calories: number;
};

/** داده‌های صفحه‌ی پیشرفت. */
export type ProgressData = {
  viewer: Viewer;
  today: string;
  measurements: BodyMeasurementRow[];
  records: PersonalRecordRow[];
  reports: WeeklyReportRow[];
  activeProgram: UserProgramRow | null;
  stats: { sessionsDone: number; sessionsTotal: number; weeks: number };
  weeklyTable: ProgressWeekRow[];
  photos: ProgressPhotoRow[];
};

/** اندازه‌ها، رکوردها، گزارش‌های هفتگی و عکس‌های پیشرفت. */
export async function getProgressData(): Promise<ProgressData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;

  const supabase = await db();

  const [
    measurementsRes,
    recordsRes,
    reportsRes,
    programRes,
    sessionsRes,
    photos,
  ] = await Promise.all([
    supabase
      .from("body_measurements")
      .select("*")
      .order("measured_on", { ascending: false })
      .limit(24),
    supabase
      .from("personal_records")
      .select("*")
      .order("achieved_on", { ascending: false })
      .limit(12),
    supabase
      .from("weekly_reports")
      .select("*")
      .order("week_started_on", { ascending: false })
      .limit(8),
    supabase
      .from("user_programs")
      .select("*")
      .eq("status", "active")
      .order("started_on", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("workout_sessions")
      .select("id, status, scheduled_on, duration_min, calories_burned"),
    getProgressPhotos(viewer.id),
  ]);

  type SessionLite = {
    id: string;
    status: string;
    scheduled_on: string;
    duration_min: number | null;
    calories_burned: number | null;
  };

  const sessions = (sessionsRes.data as SessionLite[] | null) ?? [];
  const reports = (reportsRes.data as WeeklyReportRow[] | null) ?? [];
  const activeProgram = (programRes.data as UserProgramRow | null) ?? null;
  const today = todayISO();

  // جدول پیشرفت هفتگی (۸ هفته‌ی اخیر، هفته‌ی فارسی شنبه…جمعه) از workout_sessions
  const thisWeekStart = weekStartISO(today);
  const weeklyTable: ProgressWeekRow[] = Array.from(
    { length: 8 },
    (_, index) => {
      const weeksAgo = 7 - index;
      const start = isoDaysAgoFrom(thisWeekStart, weeksAgo * 7);
      const end = isoDaysAgoFrom(start, -6);

      const rows = sessions.filter(
        (session) =>
          session.scheduled_on >= start && session.scheduled_on <= end,
      );
      const doneRows = rows.filter((session) => session.status === "done");

      let weekNo = index + 1;
      if (activeProgram?.started_on) {
        weekNo =
          Math.floor(
            (Date.parse(`${start}T00:00:00Z`) -
              Date.parse(`${activeProgram.started_on}T00:00:00Z`)) /
              86400000 /
              7,
          ) + 1;
        if (weekNo < 1) weekNo = 1;
      }

      return {
        weekNo,
        start,
        end,
        done: doneRows.length,
        total: rows.length,
        minutes: doneRows.reduce(
          (sum, row) => sum + (row.duration_min ?? 0),
          0,
        ),
        calories: doneRows.reduce(
          (sum, row) => sum + sessionCalories(row),
          0,
        ),
      };
    },
  );

  return {
    viewer,
    today,
    measurements: (measurementsRes.data as BodyMeasurementRow[] | null) ?? [],
    records: (recordsRes.data as PersonalRecordRow[] | null) ?? [],
    reports,
    activeProgram,
    stats: {
      sessionsDone: sessions.filter((s) => s.status === "done").length,
      sessionsTotal: sessions.length,
      weeks: reports.length,
    },
    weeklyTable,
    photos,
  };
}

/* ------------------------------------------------------------------ */
/* خریدها                                                             */
/* ------------------------------------------------------------------ */

export type OrderWithItems = OrderRow & { items: OrderItemRow[] };

/** داده‌های صفحه‌ی خریدهای من. */
export type OrdersData = {
  viewer: Viewer;
  orders: OrderWithItems[];
  totals: { spend: number; active: number; invoices: number };
};

/** سفارش‌های کاربر بدون تکرار، همراه جمع‌های صفحه. */
export async function getOrdersData(): Promise<OrdersData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;

  const supabase = await db();

  const { data: orderRows } = await supabase
    .from("orders")
    .select("*")
    .order("placed_on", { ascending: false });

  const allOrders = (orderRows as OrderRow[] | null) ?? [];
  const orderIds = allOrders.map((o) => o.id);

  let items: OrderItemRow[] = [];
  if (orderIds.length > 0) {
    const { data: itemRows } = await supabase
      .from("order_items")
      .select("*")
      .in("order_id", orderIds);
    items = (itemRows as OrderItemRow[] | null) ?? [];
  }

  // حذف سفارش‌های تکراری: اگر یک دوره/خدمت چند بار ثبت شده باشد فقط
  // جدیدترین سفارش (لیست بر اساس تاریخ نزولی است) نمایش داده می‌شود.
  // مکمل‌ها ممکن است واقعاً چند بار خریداری شوند، پس یکتا نمی‌شوند.
  const seenKeys = new Set<string>();
  const orders = allOrders.filter((order) => {
    const programId = items.find(
      (item) => item.order_id === order.id && item.program_id,
    )?.program_id;

    const key = programId
      ? `program:${programId}`
      : order.kind === "supplement"
        ? `order:${order.id}`
        : `${order.kind}:${order.title.trim()}`;

    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });

  return {
    viewer,
    orders: orders.map((order) => ({
      ...order,
      items: items.filter((item) => item.order_id === order.id),
    })),
    totals: {
      spend: orders.reduce((sum, o) => sum + (o.price_toman ?? 0), 0),
      active: orders.filter(
        (o) => o.status === "active" || o.status === "waiting",
      ).length,
      invoices: orders.length,
    },
  };
}

/* ------------------------------------------------------------------ */
/* اعلان‌های درون‌برنامه‌ای                                             */
/* ------------------------------------------------------------------ */

export async function listNotifications(
  userId: string,
  limit = 30,
): Promise<InAppNotificationRow[]> {
  const supabase = await db();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as InAppNotificationRow[] | null) ?? [];
}

/** تعداد اعلان‌های خوانده‌نشده. */
export async function countUnreadNotifications(
  userId: string,
): Promise<number> {
  const supabase = await db();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

/* ------------------------------------------------------------------ */
/* پشتیبانی                                                            */
/* ------------------------------------------------------------------ */

export type SupportTicketWithMeta = SupportTicketRow & {
  messages: SupportTicketMessageRow[];
};

/** تیکت‌های کاربر با پیام‌های هر تیکت. */
export async function getSupportTickets(
  userId: string,
): Promise<SupportTicketWithMeta[]> {
  const supabase = await db();
  const { data: ticketRows } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const tickets = (ticketRows as SupportTicketRow[] | null) ?? [];
  if (tickets.length === 0) return [];

  const { data: messageRows } = await supabase
    .from("support_ticket_messages")
    .select("*")
    .in(
      "ticket_id",
      tickets.map((t) => t.id),
    )
    .order("created_at", { ascending: true });

  const messages = (messageRows as SupportTicketMessageRow[] | null) ?? [];

  return tickets.map((ticket) => ({
    ...ticket,
    messages: messages.filter((m) => m.ticket_id === ticket.id),
  }));
}

/* ------------------------------------------------------------------ */
/* فروشگاه برنامه‌ها و رژیم‌ها                                          */
/* ------------------------------------------------------------------ */

export type ShopData = {
  programs: ProgramRow[];
  diets: DietPlanRow[];
};

/** دوره‌ها و رژیم‌های منتشرشده برای فروشگاه. */
export async function getShopData(): Promise<ShopData> {
  const supabase = await db();
  const [programsRes, dietsRes] = await Promise.all([
    supabase
      .from("programs")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("diet_plans")
      .select(
        "id, slug, title, description, nutritionist_name, kind, target_calories, protein_pct, carb_pct, fat_pct, is_published",
      )
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
  ]);

  return {
    programs: (programsRes.data as ProgramRow[] | null) ?? [],
    diets: (dietsRes.data as DietPlanRow[] | null) ?? [],
  };
}

/**
 * چند برنامه‌ی تمرینی منتشرشده برای گالری صفحه‌ی اصلی.
 * فقط ستون‌های لازم کارت خوانده می‌شوند تا حجم پاسخ کم بماند.
 */
export async function getHomePrograms(limit = 9): Promise<ProgramRow[]> {
  const supabase = await db();
  const { data } = await supabase
    .from("programs")
    .select(
      "id, slug, title, description, coach_id, coach_name, goal, level, duration_weeks, sessions_count, price_toman, cover_url, is_published",
    )
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as ProgramRow[] | null) ?? [];
}

/**
 * چند مربی فعال برای بخش مربیان صفحه‌ی اصلی.
 * ترتیب الفبا تا در هر رفرش ثابت بمانند.
 */
export async function getHomeCoaches(limit = 4): Promise<CoachRow[]> {
  const supabase = await db();
  const { data } = await supabase
    .from("coaches")
    .select(
      "id, full_name, age, specialty, field_of_study, bio, avatar_url, is_active",
    )
    .eq("is_active", true)
    .order("full_name", { ascending: true })
    .limit(limit);

  return (data as CoachRow[] | null) ?? [];
}

/* ------------------------------------------------------------------ */
/* مربیان                                                              */
/* ------------------------------------------------------------------ */

/** دوره‌های یک مربی: اول با coach_id، اگر خالی بود با coach_name (سازگاری). */
function programsOfCoach(programs: ProgramRow[], coach: CoachRow) {
  const name = (coach.full_name ?? "").trim().toLowerCase();

  return programs.filter((program) => {
    if (program.coach_id) return program.coach_id === coach.id;
    return (program.coach_name ?? "").trim().toLowerCase() === name;
  });
}

/** مربی همراه تعداد دوره‌ها و تصویر کاور. */
export type CoachListItem = CoachRow & {
  coursesCount: number;
  coverUrl: string | null;
};

/** داده‌های صفحه‌ی مربیان. */
export type CoachesData = {
  coaches: CoachListItem[];
  totalCourses: number;
};

/** مربیان فعال و تعداد دوره‌های هر کدام. */
export async function getCoachesData(): Promise<CoachesData> {
  const supabase = await db();

  const [coachesRes, programsRes] = await Promise.all([
    supabase
      .from("coaches")
      .select("*")
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
    supabase
      .from("programs")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
  ]);

  // تا وقتی migration 0009 اجرا نشده، فهرست خالی برمی‌گردد و بقیه‌ی سایت سالم می‌ماند.
  const coaches = (coachesRes.data as CoachRow[] | null) ?? [];
  const programs = (programsRes.data as ProgramRow[] | null) ?? [];

  return {
    coaches: coaches.map((coach) => {
      const courses = programsOfCoach(programs, coach);
      return {
        ...coach,
        coursesCount: courses.length,
        coverUrl:
          courses.find((program) => program.cover_url)?.cover_url ?? null,
      };
    }),
    totalCourses: programs.length,
  };
}

/** داده‌های صفحه‌ی یک مربی. */
export type CoachData = {
  coach: CoachRow;
  programs: ProgramRow[];
};

/** یک مربی همراه دوره‌هایش. */
export async function getCoachData(id: string): Promise<CoachData | null> {
  if (!UUID_RE.test(id)) return null;

  const supabase = await db();

  const { data: coachData } = await supabase
    .from("coaches")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const coach = (coachData as CoachRow | null) ?? null;
  if (!coach) return null;

  const { data: programsData } = await supabase
    .from("programs")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  return {
    coach,
    programs: programsOfCoach(
      (programsData as ProgramRow[] | null) ?? [],
      coach,
    ),
  };
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** روز برنامه همراه حرکاتش. */
export type ProgramDayWithExercises = {
  day: ProgramDayRow;
  exercises: ProgramExerciseRow[];
};

/** جزئیات دوره: خود دوره، مربی و روزها. */
export type ProgramDetail = {
  program: ProgramRow;
  coach: CoachRow | null;
  days: ProgramDayWithExercises[];
};

/** جزئیات یک دوره‌ی منتشرشده با روزها و حرکات. */
export async function getProgramDetail(
  id: string,
): Promise<ProgramDetail | null> {
  if (!UUID_RE.test(id)) return null;

  const supabase = await db();

  const { data } = await supabase
    .from("programs")
    .select("*")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  const program = (data as ProgramRow | null) ?? null;
  if (!program) return null;

  let coach: CoachRow | null = null;

  if (program.coach_id) {
    const { data: coachData } = await supabase
      .from("coaches")
      .select("*")
      .eq("id", program.coach_id)
      .maybeSingle();
    coach = (coachData as CoachRow | null) ?? null;
  }

  if (!coach && program.coach_name) {
    const { data: coachData } = await supabase
      .from("coaches")
      .select("*")
      .ilike("full_name", program.coach_name.trim())
      .maybeSingle();
    coach = (coachData as CoachRow | null) ?? null;
  }

  const { data: dayRows } = await supabase
    .from("program_days")
    .select("*")
    .eq("program_id", id)
    .order("week_no", { ascending: true })
    .order("day_of_week", { ascending: true });

  const dayList = (dayRows as ProgramDayRow[] | null) ?? [];
  let days: ProgramDayWithExercises[] = [];

  if (dayList.length > 0) {
    const { data: exerciseRows } = await supabase
      .from("program_exercises")
      .select("*")
      .in(
        "program_day_id",
        dayList.map((day) => day.id),
      )
      .order("position", { ascending: true });

    const exercises = (exerciseRows as ProgramExerciseRow[] | null) ?? [];
    days = dayList.map((day) => ({
      day,
      exercises: exercises.filter((ex) => ex.program_day_id === day.id),
    }));
  }

  return { program, coach, days };
}

/* ------------------------------------------------------------------ */
/* جزئیات رژیم غذایی                                                   */
/* ------------------------------------------------------------------ */

export type DietDetail = {
  plan: DietPlanRow;
  days: DietDayRow[];
};

/** جزئیات یک رژیم غذایی منتشرشده. */
export async function getDietDetail(id: string): Promise<DietDetail | null> {
  if (!UUID_RE.test(id)) return null;

  const supabase = await db();

  const { data } = await supabase
    .from("diet_plans")
    .select(
      `id, slug, title, description, nutritionist_name, kind, target_calories, protein_pct, carb_pct, fat_pct,
       diet_days (
         id, diet_plan_id, day_of_week, target_calories, note,
         diet_meals (
           id, diet_day_id, position, title, meal_time, calories, macro_primary,
           diet_meal_items ( * )
         )
       )`,
    )
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  type RawPlan = DietPlanRow & {
    diet_days: (Omit<DietDayRow, "meals"> & {
      diet_meals: (Omit<DietMealRow, "items"> & {
        diet_meal_items: DietMealItemRow[];
      })[];
    })[];
  };

  const raw = data as RawPlan | null;
  if (!raw) return null;

  const plan: DietPlanRow = {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    description: raw.description,
    nutritionist_name: raw.nutritionist_name,
    kind: raw.kind,
    target_calories: raw.target_calories,
    protein_pct: raw.protein_pct,
    carb_pct: raw.carb_pct,
    fat_pct: raw.fat_pct,
  };

  const days: DietDayRow[] = (raw.diet_days ?? [])
    .map((day) => ({
      id: day.id,
      diet_plan_id: day.diet_plan_id,
      day_of_week: day.day_of_week,
      target_calories: day.target_calories,
      note: day.note,
      meals: [...(day.diet_meals ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((meal) => ({
          id: meal.id,
          diet_day_id: meal.diet_day_id,
          position: meal.position,
          title: meal.title,
          meal_time: meal.meal_time,
          calories: meal.calories,
          macro_primary: meal.macro_primary,
          items: [...(meal.diet_meal_items ?? [])].sort(
            (a, b) => a.position - b.position,
          ),
        })),
    }))
    .sort((a, b) => a.day_of_week - b.day_of_week);

  return { plan, days };
}

/** شناسه‌های برنامه و رژیم فعال کاربر. */
export type UserPurchases = {
  activeProgramIds: string[];
  activeDietIds: string[];
};

/** خریدهای فعال کاربر برای نمایش برچسب خریداری‌شده. */
export async function getUserPurchases(): Promise<UserPurchases | null> {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [programsRes, dietsRes] = await Promise.all([
    supabase
      .from("user_programs")
      .select("program_id")
      .eq("user_id", user.id)
      .eq("status", "active"),
    supabase
      .from("user_diet_plans")
      .select("diet_plan_id")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  return {
    activeProgramIds: (
      (programsRes.data as { program_id: string }[] | null) ?? []
    ).map((p) => p.program_id),
    activeDietIds: (
      (dietsRes.data as { diet_plan_id: string }[] | null) ?? []
    ).map((d) => d.diet_plan_id),
  };
}

/* ------------------------------------------------------------------ */
/* محتوای فیتنس (حرکات، آسیب، نکات، تجهیزات)                         */
/* ------------------------------------------------------------------ */

export type FitnessContentFilters = {
  search?: string | null;
  category?: FitnessCategory | "all" | null;
  level?: string | "all" | null;
  sort?: "newest" | "title-asc" | "title-desc" | "category";
  page?: number;
  perPage?: number;
};

/** یک صفحه از نتایج کتابخانه‌ی فیتنس. */
export type FitnessContentPage = {
  items: FitnessContentRow[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

const PER_PAGE_DEFAULT = 9;

/** جست‌وجو، فیلتر و صفحه‌بندی مطالب فیتنس. */
export async function getFitnessContents(
  filters: FitnessContentFilters = {},
): Promise<FitnessContentPage> {
  const supabase = await db();

  const page = Math.max(1, filters.page ?? 1);
  const perPage = Math.max(
    1,
    Math.min(500, filters.perPage ?? PER_PAGE_DEFAULT),
  );
  const start = (page - 1) * perPage;

  let query = supabase
    .from("fitness_contents")
    .select("*", { count: "exact" })
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim();
    query = query.or(
      `title.ilike.%${term}%,description.ilike.%${term}%,content.ilike.%${term}%`,
    );
  }

  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }

  if (filters.level && filters.level !== "all") {
    query = query.eq("level", filters.level);
  }

  // مرتب‌سازی سمت سرور (Supabase order). برای title-asc/title-desc، Supabase
  // از ترتیب دیتابیس پیروی می‌کند که برای فارسی کافی است.
  if (filters.sort === "title-asc") {
    query = query.order("title", { ascending: true });
  } else if (filters.sort === "title-desc") {
    query = query.order("title", { ascending: false });
  } else if (filters.sort === "category") {
    query = query
      .order("category", { ascending: true })
      .order("title", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  query = query.range(start, start + perPage - 1);

  const { data, error, count } = await query;

  if (error) {
    return { items: [], total: 0, page, perPage, totalPages: 0 };
  }

  const items = (data as FitnessContentRow[] | null) ?? [];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return { items, total, page, perPage, totalPages };
}

/** یک مطلب منتشرشده بر اساس شناسه. */
export async function getFitnessContentById(
  id: string,
): Promise<FitnessContentRow | null> {
  const supabase = await db();
  const { data, error } = await supabase
    .from("fitness_contents")
    .select("*")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !data) return null;
  return data as FitnessContentRow;
}

/* ------------------------------------------------------------------ */
/* عکس پیشرفت                                                          */
/* ------------------------------------------------------------------ */

export async function getProgressPhotos(
  userId: string,
): Promise<ProgressPhotoRow[]> {
  const supabase = await db();
  const { data } = await supabase
    .from("progress_photos")
    .select("*")
    .eq("user_id", userId)
    .order("taken_on", { ascending: false })
    .limit(24);
  return (data as ProgressPhotoRow[] | null) ?? [];
}

/* ------------------------------------------------------------------ */
/* پنل مربی/ادمین                                                       */
/* ------------------------------------------------------------------ */

export type AdminUser = ProfileRow & { email: string | null };

/** داده‌های پنل مدیریت. */
export type AdminData = {
  users: AdminUser[];
  programs: ProgramRow[];
  orders: OrderRow[];
  userPrograms: UserProgramRow[];
};

/** کاربران، دوره‌ها و سفارش‌ها برای پنل ادمین (فقط staff). */
export async function getAdminData(): Promise<AdminData | null> {
  const viewer = await getViewer();
  if (
    !viewer ||
    !viewer.profile?.role ||
    !["admin", "coach"].includes(viewer.profile.role)
  ) {
    return null;
  }

  const supabase = await db();
  const [usersRes, programsRes, ordersRes, userProgramsRes] = await Promise.all(
    [
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("programs")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase
        .from("orders")
        .select("*")
        .order("placed_on", { ascending: false })
        .limit(50),
      supabase
        .from("user_programs")
        .select("*")
        .order("started_on", { ascending: false })
        .limit(200),
    ],
  );

  // ایمیل کاربران از auth.users قابل خواندن نیست؛ فقط پروفایل‌ها برمی‌گردند.
  const users = ((usersRes.data as ProfileRow[] | null) ?? []).map((p) => ({
    ...p,
    email: null,
  }));

  return {
    users,
    programs: (programsRes.data as ProgramRow[] | null) ?? [],
    orders: (ordersRes.data as OrderRow[] | null) ?? [],
    userPrograms: (userProgramsRes.data as UserProgramRow[] | null) ?? [],
  };
}

/** آیا کاربر جاری نقش admin یا coach دارد. */
export async function isAdmin(viewer: Viewer | null): Promise<boolean> {
  return Boolean(
    viewer?.profile?.role && ["admin", "coach"].includes(viewer.profile.role),
  );
}

/* ------------------------------------------------------------------ */
/* محتوای منتشرشده‌ی ادمین (برنامه‌های من)                              */
/* ------------------------------------------------------------------ */

export type AdminProgramDay = {
  day: ProgramDayRow;
  exercises: ProgramExerciseRow[];
};

/** دوره همراه روزها برای استودیوی محتوا. */
export type AdminProgramDetail = ProgramRow & { days: AdminProgramDay[] };

/** برنامه‌ها و مطالب برای استودیوی محتوا. */
export type AdminContentData = {
  viewer: Viewer;
  programs: AdminProgramDetail[];
  posts: FitnessContentRow[];
};

/** لیست کامل برنامه‌ها و مطالب برای استودیوی ادمین؛ فقط admin/coach. */
export async function getAdminContentData(): Promise<AdminContentData | null> {
  const viewer = await getViewer();
  if (
    !viewer ||
    !viewer.profile?.role ||
    !["admin", "coach"].includes(viewer.profile.role)
  ) {
    return null;
  }

  const supabase = await db();
  const [programsRes, postsRes] = await Promise.all([
    supabase.from("programs").select("*").order("title", { ascending: true }),
    supabase
      .from("fitness_contents")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const programRows = (programsRes.data as ProgramRow[] | null) ?? [];
  const posts = (postsRes.data as FitnessContentRow[] | null) ?? [];

  const programIds = programRows.map((program) => program.id);
  let dayRows: ProgramDayRow[] = [];
  if (programIds.length > 0) {
    const { data } = await supabase
      .from("program_days")
      .select("*")
      .in("program_id", programIds)
      .order("day_of_week", { ascending: true });
    dayRows = (data as ProgramDayRow[] | null) ?? [];
  }

  const dayIds = dayRows.map((day) => day.id);
  let exerciseRows: ProgramExerciseRow[] = [];
  if (dayIds.length > 0) {
    const { data } = await supabase
      .from("program_exercises")
      .select("*")
      .in("program_day_id", dayIds)
      .order("position", { ascending: true });
    exerciseRows = (data as ProgramExerciseRow[] | null) ?? [];
  }

  const programs: AdminProgramDetail[] = programRows.map((program) => ({
    ...program,
    days: dayRows
      .filter((day) => day.program_id === program.id)
      .map((day) => ({
        day,
        exercises: exerciseRows.filter(
          (exercise) => exercise.program_day_id === day.id,
        ),
      })),
  }));

  return { viewer, programs, posts };
}
