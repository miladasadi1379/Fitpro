"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/src/utils/supabase/server";
import { jalaliToISO } from "./date";
import { buildBriefPlan } from "./brief-plans";
import {
  isoDaysAgoFrom,
  isValidISODate,
  todayISO,
  weekStartISO,
} from "./queries";
import type { Goal, ProgramRow, SupportTicketCategory } from "./types";

type Result = { ok: true } | { ok: false; error: string };

const fail = (error: string): Result => ({ ok: false, error });
const done = (): Result => ({ ok: true });

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;
  return { supabase, user };
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/* ------------------------------------------------------------------ */
/* پروفایل                                                            */
/* ------------------------------------------------------------------ */

export type ProfileInfoInput = {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  city: string;
  gender: "male" | "female";
  bio: string;
};

/** ذخیره‌ی نام، ایمیل و اطلاعات پروفایل. */
export async function saveProfileInfo(
  input: ProfileInfoInput,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  let birthDate: string | null = null;
  if (input.birthDate.trim()) {
    birthDate = jalaliToISO(input.birthDate);
    if (!birthDate) {
      return fail("تاریخ تولد را به شکل ۱۳۷۸/۰۵/۱۲ وارد کنید.");
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName.trim() || null,
      phone: input.phone.trim() || null,
      city: input.city.trim() || null,
      gender: input.gender,
      bio: input.bio.trim() || null,
      birth_date: birthDate,
    })
    .eq("id", user.id);

  if (error) return fail("ذخیره‌ی اطلاعات شخصی انجام نشد.");

  const nextEmail = input.email.trim().toLowerCase();
  if (nextEmail && nextEmail !== (user.email ?? "").toLowerCase()) {
    const { error: emailError } = await supabase.auth.updateUser({
      email: nextEmail,
    });
    if (emailError) {
      return fail(
        "اطلاعات ذخیره شد، اما تغییر ایمیل انجام نشد: " + emailError.message,
      );
    }
  }

  revalidatePath("/dashboard/profile");
  return done();
}

/** ورودی فرم اهداف و مشخصات بدن. */
export type BodyGoalsInput = {
  height: string;
  weight: string;
  targetWeight: string;
  goal: "lose" | "muscle" | "fit" | "health";
  activity: "low" | "medium" | "high" | "athlete";
  days: number;
};

/** ذخیره‌ی اهداف و مشخصات بدنی کاربر. */
export async function saveBodyGoals(input: BodyGoalsInput): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const height = toNumberOrNull(input.height);
  const weight = toNumberOrNull(input.weight);
  const targetWeight = toNumberOrNull(input.targetWeight);

  const { error } = await supabase
    .from("profiles")
    .update({
      height_cm: height,
      weight_kg: weight,
      target_weight_kg: targetWeight,
      goal: input.goal,
      activity_level: input.activity,
      weekly_days: input.days,
      onboarded: true,
    })
    .eq("id", user.id);

  if (error) return fail("ذخیره‌ی اهداف انجام نشد.");

  if (weight !== null) {
    const { error: measurementError } = await supabase
      .from("body_measurements")
      .upsert(
        {
          user_id: user.id,
          measured_on: todayISO(),
          weight_kg: weight,
        },
        { onConflict: "user_id,measured_on" },
      );

    if (measurementError) {
      return fail("اهداف ذخیره شد، اما ثبت وزن امروز انجام نشد.");
    }
  }

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/progress");
  return done();
}

/** ورودی فرم تنظیمات اعلان‌ها. */
export type NotificationsInput = {
  workout: boolean;
  nutrition: boolean;
  weekly: boolean;
  sms: boolean;
  time: string;
};

/** ذخیره‌ی تنظیمات اعلان و ساعت یادآور. */
export async function saveNotifications(
  input: NotificationsInput,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const hour = Number(input.time);
  const { error } = await supabase.from("notification_settings").upsert(
    {
      user_id: user.id,
      workout_reminder: input.workout,
      nutrition_reminder: input.nutrition,
      weekly_report: input.weekly,
      sms: input.sms,
      reminder_hour:
        Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 19,
    },
    { onConflict: "user_id" },
  );

  if (error) return fail("ذخیره‌ی تنظیمات اعلان انجام نشد.");

  revalidatePath("/dashboard/profile");
  return done();
}

/** تغییر رمز عبور با بررسی رمز فعلی. */
export async function changePassword(input: {
  current: string;
  next: string;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  if (!user.email) return fail("ایمیل حساب در دسترس نیست.");

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.current,
  });
  if (signInError) return fail("رمز فعلی درست نیست.");

  const { error } = await supabase.auth.updateUser({ password: input.next });
  if (error) return fail("تغییر رمز انجام نشد: " + error.message);

  return done();
}

/** خروج از حساب و پاک‌کردن نشست. */
export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** نتیجه‌ی آپلود تصویر پروفایل. */
export type AvatarResult =
  { ok: true; url: string } | { ok: false; error: string };

const AVATAR_BUCKET = "avatars";
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** آپلود تصویر پروفایل در فضای ذخیره‌سازی. */
export async function uploadAvatar(formData: FormData): Promise<AvatarResult> {
  const auth = await requireUser();
  if (!auth) return { ok: false, error: "ابتدا وارد حساب کاربری شوید." };
  const { supabase, user } = auth;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "تصویری انتخاب نشده است." };
  }

  const extension = AVATAR_EXTENSIONS[file.type];
  if (!extension) {
    return {
      ok: false,
      error: "فقط تصویر با فرمت JPG، PNG، WEBP یا GIF مجاز است.",
    };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return { ok: false, error: "حجم تصویر باید کمتر از ۲ مگابایت باشد." };
  }

  const path = `${user.id}/avatar-${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error:
        "آپلود تصویر انجام نشد. مطمئن شوید Bucket «avatars» در Supabase Storage ساخته شده است.",
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ avatar_url: publicUrl })
    .eq("id", user.id);

  if (profileError) {
    // اگر ذخیره در پروفایل شکست خورد، فایل آپلودشده را پاک کن تا زباله نماند.
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);

    return {
      ok: false,
      error: "ذخیره‌ی تصویر در پروفایل انجام نشد. " + profileError.message,
    };
  }

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  return { ok: true, url: publicUrl };
}

/* ------------------------------------------------------------------ */
/* بدن و پیشرفت                                                       */
/* ------------------------------------------------------------------ */

export type MeasurementInput = {
  weight: string;
  waist: string;
  chest: string;
  arm: string;
  thigh: string;
  hip: string;
  note?: string;
};

/** ثبت اندازه‌گیری جدید بدن. */
export async function saveMeasurement(
  input: MeasurementInput,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const weight = toNumberOrNull(input.weight);
  const measurements = {
    weight_kg: weight,
    waist_cm: toNumberOrNull(input.waist),
    chest_cm: toNumberOrNull(input.chest),
    arm_cm: toNumberOrNull(input.arm),
    thigh_cm: toNumberOrNull(input.thigh),
    hip_cm: toNumberOrNull(input.hip),
  };

  // حداقل یکی از اندازه‌ها باید وارد شده باشد؛ وزن اجباری نیست.
  if (Object.values(measurements).every((value) => value === null)) {
    return fail("حداقل یکی از اندازه‌های بدن را وارد کنید.");
  }

  const { error } = await supabase.from("body_measurements").upsert(
    {
      user_id: user.id,
      measured_on: todayISO(),
      ...measurements,
      note: input.note?.trim() || null,
    },
    { onConflict: "user_id,measured_on" },
  );

  if (error) return fail("ثبت اندازه‌گیری انجام نشد.");

  if (weight !== null) {
    await supabase
      .from("profiles")
      .update({ weight_kg: weight })
      .eq("id", user.id);
  }

  revalidatePath("/dashboard/progress");
  revalidatePath("/dashboard/nutrition");
  revalidatePath("/dashboard");
  return done();
}

/** ثبت رکورد شخصی جدید. */
export async function addPersonalRecord(input: {
  exerciseName: string;
  value: string;
  unit: "kg" | "reps" | "sec";
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const value = toNumberOrNull(input.value);
  if (!input.exerciseName.trim() || value === null) {
    return fail("نام حرکت و مقدار رکورد را وارد کنید.");
  }

  const { error } = await supabase.from("personal_records").insert({
    user_id: user.id,
    exercise_name: input.exerciseName.trim(),
    value,
    unit: input.unit,
  });

  if (error) return fail("ثبت رکورد انجام نشد.");

  revalidatePath("/dashboard/progress");
  return done();
}

/* ------------------------------------------------------------------ */
/* تمرین                                                              */
/* ------------------------------------------------------------------ */

type WorkoutSessionRef = {
  id: string;
  started_at: string | null;
  status: string;
};

/**
 * جلسه‌ی تمرین یک روز را برمی‌گرداند و اگر نبود می‌سازد.
 * زمان شروع فقط بار اول ثبت می‌شود؛ تیک حرکت یا ثبت ست بعدی آن را بازنویسی
 * نمی‌کند تا «مدت تمرین» زمان واقعی جلسه بماند.
 */
async function ensureWorkoutSession(
  supabase: ServerSupabase,
  userId: string,
  programDayId: string,
  scheduledOn: string,
): Promise<WorkoutSessionRef | null> {
  const findSession = () =>
    supabase
      .from("workout_sessions")
      .select("id, started_at, status")
      .eq("user_id", userId)
      .eq("scheduled_on", scheduledOn)
      .eq("program_day_id", programDayId)
      .limit(1)
      .maybeSingle();

  const now = new Date().toISOString();
  const { data: existing } = await findSession();

  if (!existing) {
    const { data: created, error } = await supabase
      .from("workout_sessions")
      .insert({
        user_id: userId,
        program_day_id: programDayId,
        scheduled_on: scheduledOn,
        status: "in_progress",
        started_at: now,
      })
      .select("id, started_at, status")
      .maybeSingle();

    if (!error && created) {
      return {
        id: created.id as string,
        started_at: (created.started_at as string | null) ?? now,
        status: "in_progress",
      };
    }

    // دو درخواست هم‌زمان برای ساخت اولین ردیف: همان ردیف را دوباره بخوان.
    const { data: raced } = await findSession();
    if (!raced) return null;
    return {
      id: raced.id as string,
      started_at: (raced.started_at as string | null) ?? now,
      status: (raced.status as string) ?? "in_progress",
    };
  }

  const startedAt = (existing.started_at as string | null) ?? now;
  // جلسه‌ی تمام‌شده با تیک یا ست جدید دوباره «در حال انجام» نمی‌شود.
  const status = existing.status === "done" ? "done" : "in_progress";

  if (startedAt !== existing.started_at || status !== existing.status) {
    const { error } = await supabase
      .from("workout_sessions")
      .update({ started_at: startedAt, status })
      .eq("id", existing.id)
      .eq("user_id", userId);
    if (error) return null;
  }

  return { id: existing.id as string, started_at: startedAt, status };
}

/**
 * شروع جلسه‌ی تمرین؛ زمان شروع از همین لحظه ثبت می‌شود تا حتی اگر کاربر
 * هیچ حرکتی را تیک نزند، «پایان جلسه» مدت واقعی را بنویسد.
 */
export async function startWorkoutSession(input: {
  programDayId: string;
  scheduledOn: string;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");

  const session = await ensureWorkoutSession(
    auth.supabase,
    auth.user.id,
    input.programDayId,
    input.scheduledOn,
  );
  if (!session) return fail("شروع جلسه‌ی تمرین انجام نشد.");

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard");
  return done();
}

export async function setExerciseDone(input: {
  programDayId: string;
  scheduledOn: string;
  exerciseName: string;
  setNo: number;
  done: boolean;
  weightKg?: number;
  reps?: number;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const session = await ensureWorkoutSession(
    supabase,
    user.id,
    input.programDayId,
    input.scheduledOn,
  );

  if (!session) {
    return fail("ساخت جلسه‌ی تمرین انجام نشد.");
  }

  if (input.done) {
    const payload: Record<string, unknown> = {
      session_id: session.id,
      user_id: user.id,
      exercise_name: input.exerciseName,
      set_no: input.setNo,
      is_done: true,
      done_at: new Date().toISOString(),
    };
    const weightKg = toNumberOrNull(input.weightKg);
    const reps = toNumberOrNull(input.reps);
    if (weightKg !== null) payload.weight_kg = weightKg;
    if (reps !== null) payload.reps = Math.max(0, Math.round(reps));

    const { error } = await supabase
      .from("exercise_logs")
      .upsert(payload, { onConflict: "session_id,exercise_name,set_no" });
    if (error) return fail("ثبت حرکت انجام نشد.");

    // رکورد شخصی خودکار
    if (weightKg !== null) {
      await maybeCreatePersonalRecord(
        supabase,
        user.id,
        input.exerciseName,
        weightKg,
        session.id,
      );
    }
  } else {
    const { error } = await supabase
      .from("exercise_logs")
      .delete()
      .eq("session_id", session.id)
      .eq("exercise_name", input.exerciseName)
      .eq("set_no", input.setNo);
    if (error) return fail("برداشتن تیک حرکت انجام نشد.");
  }

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard");
  return done();
}

/**
 * پایان جلسه‌ی تمرین و ثبت مدت و کالری.
 * مدت از اختلاف زمان شروعِ ثبت‌شده در پایگاه‌داده تا همین لحظه حساب می‌شود
 * (زمان واقعی تمرین)؛ اگر جلسه هیچ‌وقت شروع نشده بود، مدت پیشنهادی برنامه
 * به‌عنوان جایگزین ثبت می‌شود تا ردیف بدون مدت نماند.
 */
export async function finishWorkoutSession(input: {
  programDayId: string;
  scheduledOn: string;
  durationMin: number;
  caloriesBurned: number;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const { data: existing } = await supabase
    .from("workout_sessions")
    .select("started_at")
    .eq("user_id", user.id)
    .eq("scheduled_on", input.scheduledOn)
    .eq("program_day_id", input.programDayId)
    .limit(1)
    .maybeSingle();

  const finishedAt = new Date();
  const startedAt = (existing?.started_at as string | null) ?? null;
  const startedMs = startedAt ? Date.parse(startedAt) : Number.NaN;

  // مدت واقعی از زمان شروع تا همین لحظه (حداقل ۱ و حداکثر ۶۰۰ دقیقه)؛
  // اگر جلسه هیچ‌وقت شروع نشده باشد، مدت پیشنهادی برنامه ثبت می‌شود.
  const durationMin = Number.isFinite(startedMs)
    ? Math.min(
        600,
        Math.max(1, Math.floor((finishedAt.getTime() - startedMs) / 60_000)),
      )
    : Math.max(0, Math.round(input.durationMin || 0));

  // اگر روز برنامه کالری تخمینی نداشته باشد، از مدت جلسه تخمین زده می‌شود
  // تا «کالری سوزانده‌شده» به‌جای صفر با عددی معقول ثبت شود.
  const caloriesBurned =
    input.caloriesBurned > 0
      ? Math.round(input.caloriesBurned)
      : Math.round(durationMin * 7);

  const { error } = await supabase.from("workout_sessions").upsert(
    {
      user_id: user.id,
      program_day_id: input.programDayId,
      scheduled_on: input.scheduledOn,
      status: "done",
      started_at: startedAt ?? finishedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
      duration_min: durationMin,
      calories_burned: caloriesBurned,
    },
    { onConflict: "user_id,scheduled_on,program_day_id" },
  );

  if (error) return fail("پایان جلسه ثبت نشد.");

  // محاسبه و ذخیره‌ی درصد پایبندی
  await recomputeAdherence(supabase, user.id);

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/progress");
  return done();
}

/**
 * ثبت دستی جلسه‌ی تمرین (بدون نیاز به روز برنامه)؛ برای کاربری که دوره‌اش
 * روزبندی ندارد یا تمرینش را خارج از برنامه انجام داده است.
 */
export async function logWorkoutSession(input: {
  scheduledOn?: string;
  durationMin: number;
  caloriesBurned?: number;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const today = todayISO();
  const date =
    input.scheduledOn && isValidISODate(input.scheduledOn) && input.scheduledOn <= today
      ? input.scheduledOn
      : today;

  const rawDuration = Number(input.durationMin);
  if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
    return fail("مدت جلسه را به دقیقه وارد کنید.");
  }
  const durationMin = Math.min(600, Math.round(rawDuration));

  const rawCalories = Number(input.caloriesBurned ?? 0);
  const caloriesBurned =
    Number.isFinite(rawCalories) && rawCalories > 0
      ? Math.round(Math.min(rawCalories, 5000))
      : Math.round(durationMin * 7);

  // هر کاربر در هر روز حداکثر یک جلسه‌ی دستی دارد؛ دوباره ثبت شود، همان به‌روز می‌شود.
  const { data: existing } = await supabase
    .from("workout_sessions")
    .select("id")
    .eq("user_id", user.id)
    .eq("scheduled_on", date)
    .is("program_day_id", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const payload = {
    user_id: user.id,
    program_day_id: null,
    scheduled_on: date,
    status: "done",
    finished_at: new Date().toISOString(),
    duration_min: durationMin,
    calories_burned: caloriesBurned,
  };

  const { error } = existing?.id
    ? await supabase
        .from("workout_sessions")
        .update(payload)
        .eq("id", existing.id)
        .eq("user_id", user.id)
    : await supabase.from("workout_sessions").insert(payload);

  if (error) return fail("ثبت جلسه انجام نشد.");

  await recomputeAdherence(supabase, user.id);

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/progress");
  return done();
}

/* ------------------------------------------------------------------ */
/* تغذیه                                                              */
/* ------------------------------------------------------------------ */

export async function saveMealLogs(input: {
  entries: { itemId: string; itemName: string; calories: number }[];
  done: boolean;
  loggedOn?: string;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  if (input.entries.length === 0) return done();

  // ثبت وعده برای امروز یا روزهای قبلی (فقط تاریخ‌های معتبر، نه آینده)
  const requested = input.loggedOn;
  const today = todayISO();
  const date =
    requested && isValidISODate(requested) && requested <= today
      ? requested
      : today;
  const ids = input.entries.map((entry) => entry.itemId);

  if (input.done) {
    const { error } = await supabase.from("meal_logs").upsert(
      input.entries.map((entry) => ({
        user_id: user.id,
        logged_on: date,
        diet_item_id: entry.itemId,
        item_name: entry.itemName,
        calories: entry.calories,
        is_done: true,
        done_at: new Date().toISOString(),
      })),
      { onConflict: "user_id,logged_on,diet_item_id" },
    );
    if (error) return fail("ثبت وعده انجام نشد.");
  } else {
    const { error } = await supabase
      .from("meal_logs")
      .delete()
      .eq("logged_on", date)
      .in("diet_item_id", ids);
    if (error) return fail("برداشتن تیک وعده انجام نشد.");
  }

  revalidatePath("/dashboard/nutrition");
  revalidatePath("/dashboard");
  return done();
}

/** ثبت تعداد لیوان آب مصرفی. */
export async function setWaterGlasses(
  glasses: number,
  loggedOn?: string,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const value = Math.max(0, Math.min(30, Math.round(glasses)));
  const today = todayISO();
  const date =
    loggedOn && isValidISODate(loggedOn) && loggedOn <= today
      ? loggedOn
      : today;

  const { error } = await supabase.from("water_logs").upsert(
    {
      user_id: user.id,
      logged_on: date,
      glasses: value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,logged_on" },
  );

  if (error) return fail("ثبت مصرف آب انجام نشد.");

  revalidatePath("/dashboard/nutrition");
  revalidatePath("/dashboard");
  return done();
}

/* ================================================================== */
/* کمکی‌ها                                                             */
/* ================================================================== */

type Supabase = Awaited<ReturnType<typeof createClient>>;

function addDaysISO(baseISO: string, days: number) {
  return isoDaysAgoFrom(baseISO, -days);
}

function diffDaysISO(aISO: string, bISO: string) {
  const a = new Date(`${aISO}T00:00:00Z`).getTime();
  const b = new Date(`${bISO}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

async function notify(
  supabase: Supabase,
  userId: string,
  kind: string,
  title: string,
  body?: string | null,
  link?: string | null,
) {
  try {
    await supabase.from("notifications").insert({
      user_id: userId,
      kind,
      title,
      body: body ?? null,
      link: link ?? null,
    });
  } catch {
    // اعلان‌ها نباید عملیات اصلی را خراب کنند
  }
}

async function maybeCreatePersonalRecord(
  supabase: Supabase,
  userId: string,
  exerciseName: string,
  weightKg: number,
  sessionId: string,
) {
  try {
    const { data: prevRows } = await supabase
      .from("exercise_logs")
      .select("weight_kg")
      .eq("user_id", userId)
      .eq("exercise_name", exerciseName)
      .eq("is_done", true)
      .not("weight_kg", "is", null)
      .neq("session_id", sessionId)
      .order("weight_kg", { ascending: false })
      .limit(1);
    const prevLog = (prevRows?.[0]?.weight_kg as number | undefined) ?? 0;

    const { data: prRows } = await supabase
      .from("personal_records")
      .select("value")
      .eq("user_id", userId)
      .eq("exercise_name", exerciseName)
      .eq("unit", "kg")
      .order("value", { ascending: false })
      .limit(1);
    const prevPr = (prRows?.[0]?.value as number | undefined) ?? 0;

    const prevBest = Math.max(prevLog, prevPr);
    if (weightKg <= prevBest + 1e-9) return;

    await supabase.from("personal_records").insert({
      user_id: userId,
      exercise_name: exerciseName,
      value: weightKg,
      unit: "kg",
      previous_value: prevBest > 0 ? prevBest : null,
      achieved_on: todayISO(),
    });

    await notify(
      supabase,
      userId,
      "progress",
      "رکورد شخصی جدید! 🏆",
      `${exerciseName}: ${weightKg} کیلوگرم`,
      "/dashboard/progress",
    );

    revalidatePath("/dashboard/progress");
  } catch {
    // شکست ثبت رکورد نباید ثبت ست را خراب کند
  }
}

/** محاسبه و ذخیره‌ی درصد پایبندی برنامه‌ی فعال */
async function recomputeAdherence(supabase: Supabase, userId: string) {
  try {
    const { data: up } = await supabase
      .from("user_programs")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("started_on", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!up?.id || !up.program_id) return;

    const { data: days } = await supabase
      .from("program_days")
      .select("id, is_rest")
      .eq("program_id", up.program_id)
      .eq("week_no", 1);
    const dayIds = (days ?? []).filter((d) => !d.is_rest).map((d) => d.id);
    const scheduledPerWeek = dayIds.length;
    if (scheduledPerWeek === 0) return;

    let totalWeeks = 1;
    const { data: program } = await supabase
      .from("programs")
      .select("duration_weeks")
      .eq("id", up.program_id)
      .maybeSingle();
    const durationWeeks = (program?.duration_weeks as number | null) ?? null;

    const started = up.started_on as string;
    const weeksElapsed = Math.max(
      1,
      Math.floor(diffDaysISO(started, todayISO()) / 7) + 1,
    );
    totalWeeks = durationWeeks
      ? Math.min(weeksElapsed, durationWeeks)
      : weeksElapsed;

    const { data: sess } = await supabase
      .from("workout_sessions")
      .select("program_day_id")
      .eq("user_id", userId)
      .eq("status", "done")
      .gte("scheduled_on", started);
    const done = (sess ?? []).filter(
      (s) => s.program_day_id && dayIds.includes(s.program_day_id),
    ).length;

    const totalScheduled = scheduledPerWeek * totalWeeks;
    const adherence = Math.max(
      0,
      Math.min(100, Math.round((done / totalScheduled) * 100)),
    );

    await supabase
      .from("user_programs")
      .update({ adherence_pct: adherence })
      .eq("id", up.id);
  } catch {
    // نادیده گرفتن
  }
}

/** اختصاص برنامه‌ی منتشرشده به کاربر */
async function assignProgram(
  supabase: Supabase,
  userId: string,
  program: ProgramRow,
): Promise<string | null> {
  const { data: existing } = await supabase
    .from("user_programs")
    .select("id")
    .eq("user_id", userId)
    .eq("program_id", program.id)
    .eq("status", "active")
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  const startedOn = todayISO();
  const endsOn = program.duration_weeks
    ? addDaysISO(startedOn, program.duration_weeks * 7)
    : null;

  const { data } = await supabase
    .from("user_programs")
    .insert({
      user_id: userId,
      program_id: program.id,
      title: program.title,
      coach_name: program.coach_name,
      goal: program.goal,
      status: "active",
      started_on: startedOn,
      ends_on: endsOn,
    })
    .select("id")
    .maybeSingle();

  await notify(
    supabase,
    userId,
    "program",
    "برنامه‌ی جدید اختصاص یافت",
    program.title,
    "/dashboard/workouts",
  );

  return (data?.id as string | undefined) ?? null;
}

/* ================================================================== */
/* پرسشنامه‌ی ورودی → پروفایل + برنامه                                 */
/* ================================================================== */

export type OnboardingInput = {
  goal: Goal;
  gender: "male" | "female";
  age?: number | null;
  heightCm?: number | null;
  weightKg?: number | null;
  activityLevel?: "low" | "medium" | "high" | "athlete" | null;
  place?: "home" | "gym" | "both" | null;
  weeklyDays?: number | null;
  sessionMinutes?: number | null;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** ساخت یا به‌روزرسانی پروفایل و برنامه پس از پرسشنامه. */
export async function completeOnboarding(
  input: OnboardingInput,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const heightCm =
    input.heightCm != null && Number.isFinite(input.heightCm)
      ? clamp(Math.round(input.heightCm * 10) / 10, 80, 250)
      : null;
  const weightKg =
    input.weightKg != null && Number.isFinite(input.weightKg)
      ? clamp(Math.round(input.weightKg * 10) / 10, 25, 400)
      : null;
  const weeklyDays =
    input.weeklyDays != null && Number.isFinite(input.weeklyDays)
      ? clamp(Math.round(input.weeklyDays), 0, 7)
      : null;

  const profileUpdate: Record<string, unknown> = {
    goal: input.goal,
    gender: input.gender,
    onboarded: true,
  };
  if (heightCm !== null) profileUpdate.height_cm = heightCm;
  if (weightKg !== null) profileUpdate.weight_kg = weightKg;
  if (input.activityLevel) profileUpdate.activity_level = input.activityLevel;
  if (weeklyDays !== null) profileUpdate.weekly_days = weeklyDays;

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, ...profileUpdate }, { onConflict: "id" });
  if (error) return fail("ذخیره‌ی پاسخ‌های پرسشنامه انجام نشد.");

  if (weightKg !== null) {
    await supabase
      .from("body_measurements")
      .upsert(
        { user_id: user.id, measured_on: todayISO(), weight_kg: weightKg },
        { onConflict: "user_id,measured_on" },
      );
  }

  // انتخاب برنامه‌ی منتشرشده‌ی منطبق + اختصاص
  try {
    const { data: programRows } = await supabase
      .from("programs")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: true });
    const programs = (programRows as ProgramRow[] | null) ?? [];

    if (programs.length > 0) {
      // اگر کاربر قبلاً برنامه‌ی فعالی دارد، بازنویسی نکن
      const { data: hasActive } = await supabase
        .from("user_programs")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      if (!hasActive) {
        const matching =
          programs.find((p) => p.goal === input.goal) ?? programs[0];
        await assignProgram(supabase, user.id, matching);
      }
    }
  } catch {
    // اختصاص برنامه شکست خورد اما پروفایل ذخیره شد
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/workouts");
  return done();
}

/* ================================================================== */
/* ثبت ست (وزن/تکرار) + رکورد شخصی خودکار                              */
/* ================================================================== */

export async function logSet(input: {
  programDayId: string;
  scheduledOn: string;
  exerciseName: string;
  setNo: number;
  weightKg?: number;
  reps?: number;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const setNo = Math.max(1, Math.round(input.setNo || 1));
  const weightKg = toNumberOrNull(input.weightKg);
  const reps = toNumberOrNull(input.reps);

  const session = await ensureWorkoutSession(
    supabase,
    user.id,
    input.programDayId,
    input.scheduledOn,
  );

  if (!session) return fail("ساخت جلسه‌ی تمرین انجام نشد.");

  const payload: Record<string, unknown> = {
    session_id: session.id,
    user_id: user.id,
    exercise_name: input.exerciseName,
    set_no: setNo,
    is_done: true,
    done_at: new Date().toISOString(),
  };
  if (weightKg !== null) payload.weight_kg = weightKg;
  if (reps !== null) payload.reps = Math.max(0, Math.round(reps));

  const { error } = await supabase
    .from("exercise_logs")
    .upsert(payload, { onConflict: "session_id,exercise_name,set_no" });
  if (error) return fail("ثبت ست انجام نشد.");

  if (weightKg !== null) {
    await maybeCreatePersonalRecord(
      supabase,
      user.id,
      input.exerciseName,
      weightKg,
      session.id,
    );
  }

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard/progress");
  return done();
}

/* ================================================================== */
/* گزارش هفتگی خودکار                                                  */
/* ================================================================== */

export async function generateWeeklyReport(
  weekStartedOn?: string,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const weekStart =
    weekStartedOn && isValidISODate(weekStartedOn)
      ? weekStartedOn
      : weekStartISO(isoDaysAgoFrom(todayISO(), 7));

  const { error } = await supabase.rpc("generate_weekly_report", {
    p_user_id: user.id,
    p_week_started_on: weekStart,
  });
  if (error) return fail("ساخت گزارش هفتگی انجام نشد.");

  revalidatePath("/dashboard/progress");
  return done();
}

/* ================================================================== */
/* اعلان‌ها                                                            */
/* ================================================================== */

export async function markNotificationRead(id: string): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail("به‌روزرسانی اعلان انجام نشد.");

  revalidatePath("/dashboard");
  return done();
}

/** خوانده‌شدن همه‌ی اعلان‌ها. */
export async function markAllNotificationsRead(): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) return fail("به‌روزرسانی اعلان‌ها انجام نشد.");

  revalidatePath("/dashboard");
  return done();
}

/* ================================================================== */
/* فروشگاه برنامه‌ها و رژیم‌ها (بدون درگاه پرداخت)                      */
/* ================================================================== */

export async function createOrder(input: {
  kind: "course" | "supplement" | "service";
  title: string;
  priceToman: number;
  programId?: string | null;
  dietId?: string | null;
  note?: string | null;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  if (!input.title.trim()) return fail("عنوان سفارش نامعتبر است.");
  const price = Math.max(0, Math.round(toNumberOrNull(input.priceToman) ?? 0));

  // خرید تکراری: اگر برنامه/رژیم از قبل برای این کاربر ثبت شده، سفارش دوم ساخته نشود
  if (input.programId) {
    const { data: owned } = await supabase
      .from("user_programs")
      .select("id")
      .eq("user_id", user.id)
      .eq("program_id", input.programId)
      .in("status", ["active", "completed"])
      .limit(1);

    let alreadyOrdered = (owned?.length ?? 0) > 0;

    if (!alreadyOrdered) {
      const { data: prevOrders } = await supabase
        .from("orders")
        .select("id")
        .eq("user_id", user.id)
        .eq("kind", "course")
        .neq("status", "cancelled");
      const prevIds = ((prevOrders as { id: string }[] | null) ?? []).map(
        (o) => o.id,
      );

      if (prevIds.length > 0) {
        const { data: prevItems } = await supabase
          .from("order_items")
          .select("id")
          .eq("program_id", input.programId)
          .in("order_id", prevIds)
          .limit(1);
        alreadyOrdered = (prevItems?.length ?? 0) > 0;
      }
    }

    if (alreadyOrdered) {
      return fail(
        "این برنامه قبلاً خریداری شده و در «برنامه‌های من» موجود است.",
      );
    }
  }

  if (input.dietId) {
    const { data: ownedDiet } = await supabase
      .from("user_diet_plans")
      .select("id")
      .eq("user_id", user.id)
      .eq("diet_plan_id", input.dietId)
      .eq("is_active", true)
      .limit(1);

    if ((ownedDiet?.length ?? 0) > 0) {
      return fail("این رژیم قبلاً خریداری شده و برای شما فعال است.");
    }
  }

  const code = `FP-${String(Math.floor(100000 + Math.random() * 899999))}`;

  // کلید یکتای خرید؛ ایندکس یکتای orders_user_purchase_key_uidx در دیتابیس
  // جلوی سفارش دوم (حتی با کلیک سریع/هم‌زمان) را می‌گیرد.
  const purchaseKey = input.programId
    ? `program:${input.programId}`
    : input.dietId
      ? `diet:${input.dietId}`
      : null;

  const orderPayload: Record<string, unknown> = {
    user_id: user.id,
    code,
    kind: input.kind,
    title: input.title.trim(),
    price_toman: price,
    status: "waiting",
    payment_method: "offline",
    note: input.note?.trim() || null,
    placed_on: todayISO(),
  };
  if (purchaseKey) orderPayload.purchase_key = purchaseKey;

  const insertOrder = (payload: Record<string, unknown>) =>
    supabase.from("orders").insert(payload).select("id").maybeSingle();

  let { data: order, error: orderError } = await insertOrder(orderPayload);

  // اگر migration «0008» هنوز اجرا نشده باشد (ستون موجود نیست) بدون کلید ثبت می‌کنیم
  if (
    orderError &&
    (orderError.code === "42703" || orderError.code === "PGRST204")
  ) {
    const fallbackPayload = { ...orderPayload };
    delete fallbackPayload.purchase_key;
    ({ data: order, error: orderError } = await insertOrder(fallbackPayload));
  }

  // نقض ایندکس یکتا → خرید تکراری
  if (
    orderError?.code === "23505" &&
    (orderError.message ?? "").includes("purchase_key")
  ) {
    return fail(
      input.programId
        ? "این برنامه قبلاً خریداری شده و در «برنامه‌های من» موجود است."
        : "این رژیم قبلاً خریداری شده و برای شما فعال است.",
    );
  }

  if (orderError || !order) return fail("ثبت سفارش انجام نشد.");

  const { error: itemError } = await supabase.from("order_items").insert({
    order_id: order.id,
    program_id: input.programId ?? null,
    title: input.title.trim(),
    quantity: 1,
    unit_price_toman: price,
  });
  if (itemError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return fail("ثبت آیتم سفارش انجام نشد.");
  }

  // خرید دوره → اختصاص برنامه
  if (input.programId) {
    try {
      const { data: program } = await supabase
        .from("programs")
        .select("*")
        .eq("id", input.programId)
        .maybeSingle();
      if (program)
        await assignProgram(supabase, user.id, program as ProgramRow);
    } catch {
      // سفارش ثبت شد
    }
  }

  // خرید رژیم → تخصیص رژیم به کاربر
  if (input.dietId) {
    try {
      const { data: diet } = await supabase
        .from("diet_plans")
        .select("*")
        .eq("id", input.dietId)
        .maybeSingle();
      if (diet) {
        await supabase.from("user_diet_plans").upsert(
          {
            user_id: user.id,
            diet_plan_id: input.dietId,
            title: diet.title,
            started_on: todayISO(),
            is_active: true,
          },
          { onConflict: "user_id,diet_plan_id" },
        );
      }
    } catch {
      // سفارش ثبت شد
    }
  }

  await notify(
    supabase,
    user.id,
    "order",
    "سفارش جدید ثبت شد",
    `${input.title.trim()} — کد ${code}`,
    "/dashboard/mycart",
  );

  revalidatePath("/dashboard/mycart");
  revalidatePath("/dashboard/workouts");
  revalidatePath("/shop");
  return done();
}

/* ================================================================== */
/* عکس پیشرفت                                                          */
/* ================================================================== */

const PROGRESS_PHOTO_BUCKET = "progress-photos";
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** آپلود عکس پیشرفت با بررسی نوع و حجم. */
export async function uploadProgressPhoto(
  formData: FormData,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const auth = await requireUser();
  if (!auth) return { ok: false, error: "ابتدا وارد حساب کاربری شوید." };
  const { supabase, user } = auth;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "تصویری انتخاب نشده است." };
  }
  const extension = PHOTO_EXTENSIONS[file.type];
  if (!extension) return { ok: false, error: "فقط JPG، PNG یا WEBP مجاز است." };
  if (file.size > MAX_PHOTO_BYTES)
    return { ok: false, error: "حجم تصویر باید کمتر از ۵ مگابایت باشد." };

  const path = `${user.id}/photo-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(PROGRESS_PHOTO_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });
  if (uploadError) return { ok: false, error: "آپلود تصویر انجام نشد." };

  const { data: pub } = supabase.storage
    .from(PROGRESS_PHOTO_BUCKET)
    .getPublicUrl(path);

  const { error } = await supabase.from("progress_photos").insert({
    user_id: user.id,
    photo_url: pub.publicUrl,
    storage_path: path,
    taken_on: todayISO(),
  });
  if (error) {
    await supabase.storage.from(PROGRESS_PHOTO_BUCKET).remove([path]);
    return { ok: false, error: "ذخیره‌ی تصویر انجام نشد. " + error.message };
  }

  revalidatePath("/dashboard/progress");
  return { ok: true, url: pub.publicUrl };
}

/** حذف عکس پیشرفت از فضای ذخیره‌سازی و دیتابیس. */
export async function deleteProgressPhoto(id: string): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const { data: photo } = await supabase
    .from("progress_photos")
    .select("storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("progress_photos")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return fail("حذف تصویر انجام نشد.");

  if (photo?.storage_path) {
    await supabase.storage
      .from(PROGRESS_PHOTO_BUCKET)
      .remove([photo.storage_path as string]);
  }

  revalidatePath("/dashboard/progress");
  return done();
}

/* ================================================================== */
/* برنامه‌ی مختصر ساخته‌شده از دوره‌های خریداری‌شده                        */
/* ================================================================== */

export type BriefPlanInput = {
  title: string;
  focus: string;
  items: { name: string; sets: number; reps: string; restSeconds: number }[];
};

/** ذخیره‌ی برنامه‌ی مختصر کاربر. */
export async function saveBriefPlan(input: BriefPlanInput): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const title = input.title.trim();
  if (!title) return fail("عنوان برنامه نامعتبر است.");
  if (input.items.length === 0)
    return fail("برنامه‌ای برای ذخیره ساخته نشده است.");

  const items = input.items.map((item) => ({
    name: item.name,
    sets: Math.max(1, Math.round(item.sets)),
    reps: item.reps,
    restSeconds: Math.max(0, Math.round(item.restSeconds)),
  }));

  const { error } = await supabase.from("saved_plans").upsert(
    {
      user_id: user.id,
      title,
      focus: input.focus,
      items,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,title" },
  );

  if (error) {
    return fail(
      "ذخیره‌ی برنامه انجام نشد. مطمئن شو جدول saved_plans در Supabase ساخته شده است.",
    );
  }

  revalidatePath("/dashboard/workouts");
  return done();
}

/** حذف یک برنامه‌ی ذخیره‌شده (با آیکون ذخیره در کارت برنامه). */
export async function deleteSavedPlan(planId: string): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  if (!UUID_RE.test(planId)) return fail("شناسه‌ی برنامه نامعتبر است.");

  const { error } = await supabase
    .from("saved_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", user.id);

  if (error) return fail("حذف برنامه انجام نشد.");

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard");
  return done();
}

export type CourseReactionInput = {
  courseKey: string;
  courseTitle: string;
  orderId: string;
  field: "liked" | "saved";
  value: boolean;
};

/**
 * قلب و ذخیره‌ی یک دوره‌ی خریداری‌شده (آیکون‌های اینستاگرامی).
 * هر کاربر برای هر دوره یک ردیف دارد؛ upsert همان ردیف را به‌روز می‌کند.
 */
export async function toggleCourseReaction(
  input: CourseReactionInput,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const courseKey = input.courseKey.trim();
  if (!courseKey) return fail("شناسه‌ی دوره نامعتبر است.");
  if (!UUID_RE.test(input.orderId.trim())) {
    return fail("شناسه‌ی سفارش نامعتبر است.");
  }

  const { error } = await supabase.from("course_reactions").upsert(
    {
      user_id: user.id,
      order_id: input.orderId.trim(),
      course_key: courseKey,
      course_title: input.courseTitle.trim() || "دوره",
      ...(input.field === "liked"
        ? { liked: input.value }
        : { saved: input.value }),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,course_key" },
  );

  if (error) {
    return fail(
      "ثبت واکنش انجام نشد. مطمئن شو جدول course_reactions در Supabase ساخته شده است.",
    );
  }

  // ذخیره‌ی دوره، همان برنامه‌ی مختصر را در «برنامه‌های ذخیره‌شده» می‌سازد؛
  // برداشتن ذخیره هم همان ردیف را حذف می‌کند.
  if (input.field === "saved") {
    const title = input.courseTitle.trim() || "دوره";
    if (input.value) {
      const plan = buildBriefPlan(title);
      await supabase.from("saved_plans").upsert(
        {
          user_id: user.id,
          title: plan.title,
          focus: plan.focus,
          items: plan.exercises,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,title" },
      );
    } else {
      await supabase
        .from("saved_plans")
        .delete()
        .eq("user_id", user.id)
        .eq("title", title);
    }
  }

  revalidatePath("/dashboard/workouts");
  revalidatePath("/dashboard");
  return done();
}

/* ================================================================== */
/* پشتیبانی — تیکت                                                     */
/* ================================================================== */

const SUPPORT_CATEGORIES: SupportTicketCategory[] = [
  "تمرین",
  "تغذیه",
  "پرداخت",
  "حساب",
];

/** ایجاد تیکت پشتیبانی جدید. */
export async function createSupportTicket(input: {
  subject: string;
  category: string;
  body: string;
}): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const subject = input.subject.trim();
  const body = input.body.trim();
  if (subject.length < 3) return fail("موضوع تیکت را وارد کنید.");
  if (body.length < 5) return fail("متن تیکت را کامل‌تر بنویسید.");
  const category = (SUPPORT_CATEGORIES as string[]).includes(input.category)
    ? (input.category as SupportTicketCategory)
    : "حساب";

  const code = `TK-${String(Math.floor(1000 + Math.random() * 8999))}`;

  const { data: ticket, error } = await supabase
    .from("support_tickets")
    .insert({ user_id: user.id, code, subject, category, status: "open" })
    .select("id")
    .maybeSingle();
  if (error || !ticket) return fail("ثبت تیکت انجام نشد.");

  const { error: msgError } = await supabase
    .from("support_ticket_messages")
    .insert({
      ticket_id: ticket.id,
      author_id: user.id,
      author_role: "user",
      body,
    });
  if (msgError) {
    await supabase.from("support_tickets").delete().eq("id", ticket.id);
    return fail("ثبت پیام تیکت انجام نشد.");
  }

  // اعلان برای ادمین/مربی تا تیکت تازه در پنل مدیریت دیده شود.
  const { data: staff } = await supabase
    .from("profiles")
    .select("id")
    .in("role", ["admin", "coach"])
    .limit(20);
  const staffIds = ((staff as { id: string }[] | null) ?? []).map((s) => s.id);
  if (staffIds.length > 0) {
    await supabase.from("notifications").insert(
      staffIds.map((id) => ({
        user_id: id,
        kind: "support",
        title: "تیکت پشتیبانی جدید",
        body: `${subject} · ${code}`,
        link: "/admin/dashboard/support",
      })),
    );
  }

  revalidatePath("/support");
  revalidatePath("/admin/dashboard/support");
  return done();
}

/** افزودن پیام به تیکت پشتیبانی. */
export async function addSupportMessage(
  ticketId: string,
  body: string,
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase, user } = auth;

  const text = body.trim();
  if (!text) return fail("متن پیام را وارد کنید.");

  const { error } = await supabase.from("support_ticket_messages").insert({
    ticket_id: ticketId,
    author_id: user.id,
    author_role: "user",
    body: text,
  });
  if (error) return fail("ارسال پیام انجام نشد.");

  // پاسخ کاربر روی تیکت بسته → در حال بررسی
  await supabase
    .from("support_tickets")
    .update({ status: "pending" })
    .eq("id", ticketId)
    .eq("status", "closed");

  revalidatePath("/support");
  revalidatePath("/admin/dashboard/support");
  return done();
}

/** تغییر وضعیت تیکت (فقط staff). */
export async function setSupportTicketStatus(
  ticketId: string,
  status: "open" | "pending" | "closed",
): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("support_tickets")
    .update({ status })
    .eq("id", ticketId);
  if (error) return fail("تغییر وضعیت تیکت انجام نشد.");

  revalidatePath("/support");
  revalidatePath("/admin/dashboard/support");
  return done();
}

/* ================================================================== */
/* پنل مربی/ادمین                                                       */
/* ================================================================== */

async function requireAdmin() {
  const auth = await requireUser();
  if (!auth) return null;
  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .maybeSingle();
  const role = profile?.role as string | undefined;
  if (role !== "admin" && role !== "coach") return null;
  return auth;
}

/** اختصاص دوره به کاربر توسط ادمین/مربی. */
export async function adminAssignProgram(input: {
  userId: string;
  programId: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const { data: program } = await supabase
    .from("programs")
    .select("*")
    .eq("id", input.programId)
    .maybeSingle();
  if (!program) return fail("برنامه پیدا نشد.");

  // لغو برنامه‌ی فعال قبلی همان کاربر
  await supabase
    .from("user_programs")
    .update({ status: "cancelled" })
    .eq("user_id", input.userId)
    .eq("status", "active");

  const id = await assignProgram(supabase, input.userId, program as ProgramRow);
  if (!id) return fail("اختصاص برنامه انجام نشد.");

  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/workouts");
  return done();
}

/** ثبت یادداشت مربی برای کاربر یا دوره. */
export async function adminSetCoachNote(input: {
  userProgramId: string;
  note: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const note = input.note.trim() || null;
  const { data: up } = await supabase
    .from("user_programs")
    .select("user_id")
    .eq("id", input.userProgramId)
    .maybeSingle();

  const { error } = await supabase
    .from("user_programs")
    .update({ coach_note: note, coach_note_at: new Date().toISOString() })
    .eq("id", input.userProgramId);
  if (error) return fail("ذخیره‌ی یادداشت مربی انجام نشد.");

  if (up?.user_id) {
    await notify(
      supabase,
      up.user_id as string,
      "program",
      "یادداشت جدید از مربی",
      note ?? undefined,
      "/dashboard/workouts",
    );
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/workouts");
  return done();
}

/** تغییر وضعیت سفارش. */
export async function adminSetOrderStatus(input: {
  orderId: string;
  status: "active" | "waiting" | "done" | "cancelled";
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("orders")
    .update({ status: input.status })
    .eq("id", input.orderId);
  if (error) return fail("تغییر وضعیت سفارش انجام نشد.");

  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/mycart");
  return done();
}

/** تغییر نقش کاربر. */
export async function adminSetUserRole(input: {
  userId: string;
  role: "user" | "coach" | "admin";
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("profiles")
    .update({ role: input.role })
    .eq("id", input.userId);
  if (error) return fail("تغییر نقش انجام نشد.");

  revalidatePath("/admin/dashboard");
  return done();
}

/** انتشار یا توقف نمایش یک دوره. */
export async function adminSetProgramPublished(input: {
  programId: string;
  published: boolean;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("programs")
    .update({ is_published: input.published })
    .eq("id", input.programId);
  if (error) return fail("تغییر وضعیت انتشار انجام نشد.");

  revalidatePath("/admin/dashboard");
  revalidatePath("/shop");
  return done();
}

/** پاسخ staff به تیکت پشتیبانی. */
export async function adminSupportTicketReply(input: {
  ticketId: string;
  body: string;
  status?: "open" | "pending" | "closed";
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase, user } = auth;

  const text = input.body.trim();
  if (!text) return fail("متن پاسخ را وارد کنید.");

  const { error } = await supabase.from("support_ticket_messages").insert({
    ticket_id: input.ticketId,
    author_id: user.id,
    author_role: "support",
    body: text,
  });
  if (error) return fail("ارسال پاسخ انجام نشد.");

  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("user_id")
    .eq("id", input.ticketId)
    .maybeSingle();

  await supabase
    .from("support_tickets")
    .update({ status: input.status ?? "pending" })
    .eq("id", input.ticketId);

  if (ticket?.user_id) {
    await notify(
      supabase,
      ticket.user_id as string,
      "support",
      "پاسخ جدید از تیم پشتیبانی",
      text.slice(0, 120),
      "/support",
    );
  }

  revalidatePath("/support");
  return done();
}

/** ساخت گزارش هفتگی برای یک کاربر. */
export async function adminGenerateWeeklyReport(
  userId: string,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const weekStart = weekStartISO(isoDaysAgoFrom(todayISO(), 7));
  const { error } = await supabase.rpc("generate_weekly_report", {
    p_user_id: userId,
    p_week_started_on: weekStart,
  });
  if (error) return fail("ساخت گزارش هفتگی انجام نشد.");

  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/progress");
  return done();
}

/* ================================================================== */
/* انتشار محتوا (ادمین/مربی)                                             */
/* ================================================================== */

const FITNESS_CATEGORIES = [
  "movement",
  "injury",
  "tip",
  "nutrition",
  "equipment",
] as const;

const PROGRAM_GOALS = ["lose", "muscle", "fit", "health"] as const;
const PROGRAM_LEVELS = ["beginner", "intermediate", "advanced"] as const;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** اسلاگ فقط از حروف انگلیسی/عدد/خط تیره ساخته می‌شود؛ نویسه‌های فارسی حذف می‌شوند */
function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function autoSlug(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

function resolveSlug(raw: string, prefix: string): string {
  return normalizeSlug(raw) || autoSlug(prefix);
}

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

/**
 * حرکت‌های یک روز را ذخیره می‌کند. اگر ستون exercise_type هنوز ساخته نشده
 * باشد (اجرا نشدن 0014)، بدون آن ستون دوباره تلاش می‌کند.
 */
async function insertExercises(
  supabase: ServerSupabase,
  rows: Record<string, unknown>[],
): Promise<{ message: string } | null> {
  if (rows.length === 0) return null;

  const { error } = await supabase.from("program_exercises").insert(rows);
  if (!error) return null;

  const missingColumn = error.code === "42703" || error.code === "PGRST204";
  if (!missingColumn) return { message: error.message };

  const fallback = rows.map((row) => {
    const copy = { ...row };
    delete copy.exercise_type;
    return copy;
  });
  const retry = await supabase.from("program_exercises").insert(fallback);
  return retry.error ? { message: retry.error.message } : null;
}

/** اعتبارسنجی مشترک ورودی برنامه (هم برای ساخت و هم ویرایش) */
function validateProgramInput(
  input: AdminProgramInput,
): { days: AdminProgramDayInput[]; slug: string } | string {
  const title = input.title.trim();
  if (title.length < 3) return "عنوان باید حداقل ۳ کاراکتر باشد.";
  if (!PROGRAM_GOALS.includes(input.goal)) return "هدف برنامه معتبر نیست.";
  if (!PROGRAM_LEVELS.includes(input.level)) return "سطح برنامه معتبر نیست.";
  if (
    !Number.isInteger(input.durationWeeks) ||
    input.durationWeeks < 1 ||
    input.durationWeeks > 104
  )
    return "مدت برنامه باید بین ۱ تا ۱۰۴ هفته باشد.";
  if (
    !Number.isInteger(input.sessionsCount) ||
    input.sessionsCount < 1 ||
    input.sessionsCount > 300
  )
    return "تعداد جلسه باید بین ۱ تا ۳۰۰ باشد.";
  if (!Number.isInteger(input.priceToman) || input.priceToman < 0)
    return "قیمت نمی‌تواند منفی باشد.";

  const days = input.days.filter((day) => day.label.trim());
  const usedDays = new Set<string>();
  for (const day of days) {
    if (!(WEEKDAYS as readonly string[]).includes(day.label))
      return "روز هفته معتبر نیست.";
    if (usedDays.has(day.label))
      return "هر روز هفته فقط یک بار قابل افزودن است.";
    if (
      day.estCalories !== null &&
      (!Number.isInteger(day.estCalories) || day.estCalories < 0)
    )
      return `کالری تخمینی روز ${day.label} باید عددی صفر یا بیشتر باشد.`;
    usedDays.add(day.label);
  }

  const slug = resolveSlug(input.slug, "program");
  if (!SLUG_RE.test(slug))
    return "اسلاگ فقط با حروف انگلیسی کوچک، عدد و خط تیره ساخته شود.";

  return { days, slug };
}

/** ورودی ساخت مطلب کتابخانه‌ی فیتنس. */
export type AdminFitnessInput = {
  title: string;
  slug: string;
  category: (typeof FITNESS_CATEGORIES)[number];
  level: "" | (typeof PROGRAM_LEVELS)[number];
  description: string;
  coverUrl: string;
  content: string;
  tags: string;
  published: boolean;
};

/** انتشار مطلب جدید در کتابخانه‌ی فیتنس. */
export async function adminCreateFitnessContent(
  input: AdminFitnessInput,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان باید حداقل ۳ کاراکتر باشد.");
  if (!FITNESS_CATEGORIES.includes(input.category))
    return fail("دسته‌ی مطلب معتبر نیست.");

  const slug = resolveSlug(input.slug, "fitness");
  if (!SLUG_RE.test(slug))
    return fail("اسلاگ فقط با حروف انگلیسی کوچک، عدد و خط تیره ساخته شود.");

  const tags = input.tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const { error } = await supabase.from("fitness_contents").insert({
    slug,
    title,
    category: input.category,
    level: input.level || null,
    description: input.description.trim() || null,
    cover_url: input.coverUrl.trim() || null,
    content: input.content.trim() || null,
    tags,
    is_published: input.published,
  });

  if (error) {
    if (error.code === "23505") return fail("این اسلاگ قبلاً استفاده شده است.");
    return fail("انتشار مطلب انجام نشد.");
  }

  revalidatePath("/fitness");
  revalidatePath("/admin/dashboard");
  return done();
}

const WEEKDAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
] as const;

/** ورودی حرکت در ساخت دوره. */
export type AdminProgramExerciseInput = {
  name: string;
  exerciseType: string;
  sets: number | null;
  reps: string;
  restSeconds: number | null;
};

/** ورودی روز برنامه در ساخت دوره. */
export type AdminProgramDayInput = {
  label: string;
  focus: string;
  durationMin: number | null;
  /** کالری تخمینی جلسه؛ مبنای «کالری سوزانده‌شده» در داشبورد */
  estCalories: number | null;
  isRest: boolean;
  exercises: AdminProgramExerciseInput[];
};

/** ورودی ساخت یا ویرایش دوره. */
export type AdminProgramInput = {
  title: string;
  slug: string;
  coachName: string;
  description: string;
  goal: (typeof PROGRAM_GOALS)[number];
  level: (typeof PROGRAM_LEVELS)[number];
  durationWeeks: number;
  sessionsCount: number;
  priceToman: number;
  coverUrl: string;
  published: boolean;
  days: AdminProgramDayInput[];
};

/** ساخت دوره‌ی جدید با روزها و حرکات. */
export async function adminCreateProgram(
  input: AdminProgramInput,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان باید حداقل ۳ کاراکتر باشد.");
  if (!PROGRAM_GOALS.includes(input.goal))
    return fail("هدف برنامه معتبر نیست.");
  if (!PROGRAM_LEVELS.includes(input.level))
    return fail("سطح برنامه معتبر نیست.");
  if (
    !Number.isInteger(input.durationWeeks) ||
    input.durationWeeks < 1 ||
    input.durationWeeks > 104
  )
    return fail("مدت برنامه باید بین ۱ تا ۱۰۴ هفته باشد.");
  if (
    !Number.isInteger(input.sessionsCount) ||
    input.sessionsCount < 1 ||
    input.sessionsCount > 300
  )
    return fail("تعداد جلسه باید بین ۱ تا ۳۰۰ باشد.");
  if (!Number.isInteger(input.priceToman) || input.priceToman < 0)
    return fail("قیمت نمی‌تواند منفی باشد.");

  const days = input.days.filter((day) => day.label.trim());
  const usedDays = new Set<string>();
  for (const day of days) {
    if (!(WEEKDAYS as readonly string[]).includes(day.label))
      return fail("روز هفته معتبر نیست.");
    if (usedDays.has(day.label))
      return fail("هر روز هفته فقط یک بار قابل افزودن است.");
    usedDays.add(day.label);
  }

  const slug = resolveSlug(input.slug, "program");
  if (!SLUG_RE.test(slug))
    return fail("اسلاگ فقط با حروف انگلیسی کوچک، عدد و خط تیره ساخته شود.");

  // اگر جدول مربیان (0010) وجود داشته باشد، coach_id را هم وصل می‌کنیم
  const coachName = input.coachName.trim();
  let coachId: string | null = null;
  if (coachName) {
    const { data: coach } = await supabase
      .from("coaches")
      .select("id")
      .ilike("full_name", coachName)
      .maybeSingle();
    coachId = (coach?.id as string | undefined) ?? null;
  }

  const row: Record<string, unknown> = {
    slug,
    title,
    description: input.description.trim() || null,
    coach_name: coachName || null,
    goal: input.goal,
    level: input.level,
    duration_weeks: input.durationWeeks,
    sessions_count: input.sessionsCount,
    price_toman: input.priceToman,
    cover_url: input.coverUrl.trim() || null,
    is_published: input.published,
  };
  if (coachId) row.coach_id = coachId;

  const { data: created, error } = await supabase
    .from("programs")
    .insert(row)
    .select("id")
    .single();

  if (error || !created) {
    if (error?.code === "23505") return fail("این اسلاگ قبلاً استفاده شده است.");
    return fail("انتشار برنامه انجام نشد.");
  }

  const programId = created.id as string;

  // روزهای هفته و حرکت‌های هر روز
  if (days.length > 0) {
    const dayRows = days.map((day) => ({
      program_id: programId,
      week_no: 1,
      day_of_week: (WEEKDAYS as readonly string[]).indexOf(day.label),
      label: day.label,
      focus: day.focus.trim() || (day.isRest ? "استراحت" : "تمرین"),
      duration_min: day.isRest ? null : day.durationMin,
      est_calories: day.isRest ? null : day.estCalories,
      is_rest: day.isRest,
    }));

    const { data: insertedDays, error: daysError } = await supabase
      .from("program_days")
      .insert(dayRows)
      .select("id, day_of_week");

    if (daysError || !insertedDays) {
      // برنامه‌ی بدون روز فایده‌ای ندارد؛ برمی‌گردانیم تا رکورد ناقص نماند.
      await supabase.from("programs").delete().eq("id", programId);
      return fail("ذخیره‌ی روزهای هفته انجام نشد؛ برنامه ساخته نشد.");
    }

    const idByWeekday = new Map(
      (insertedDays as { id: string; day_of_week: number }[]).map((day) => [
        day.day_of_week,
        day.id,
      ]),
    );

    const exerciseRows = days.flatMap((day) => {
      const dayId = idByWeekday.get(
        (WEEKDAYS as readonly string[]).indexOf(day.label),
      );
      if (!dayId) return [];
      return day.exercises
        .filter((exercise) => exercise.name.trim())
        .map((exercise, index) => ({
          program_day_id: dayId,
          position: index + 1,
          name: exercise.name.trim(),
          sets: exercise.sets,
          reps: exercise.reps.trim() || null,
          rest_seconds: exercise.restSeconds,
          exercise_type: exercise.exerciseType || null,
        }));
    });

    if (exerciseRows.length > 0) {
      const exercisesError = await insertExercises(supabase, exerciseRows);
      if (exercisesError)
        return fail(
          "برنامه و روزها ذخیره شدند، اما حرکت‌ها ذخیره نشدند: " +
            exercisesError.message,
        );
    }
  }

  revalidatePath("/shop");
  revalidatePath("/admin/dashboard");
  return done();
}

/* ================================================================== */
/* حذف حساب کاربری                                                     */
/* ================================================================== */

/* ================================================================== */
/* ویرایش و حذف محتوای منتشرشده (ادمین/مربی)                            */
/* ================================================================== */

export async function adminUpdateProgram(
  input: AdminProgramInput & { id: string },
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const checked = validateProgramInput(input);
  if (typeof checked === "string") return fail(checked);
  const { days, slug } = checked;

  const coachName = input.coachName.trim();
  let coachId: string | null = null;
  if (coachName) {
    const { data: coach } = await supabase
      .from("coaches")
      .select("id")
      .ilike("full_name", coachName)
      .maybeSingle();
    coachId = (coach?.id as string | undefined) ?? null;
  }

  const row: Record<string, unknown> = {
    slug,
    title: input.title.trim(),
    description: input.description.trim() || null,
    coach_name: coachName || null,
    goal: input.goal,
    level: input.level,
    duration_weeks: input.durationWeeks,
    sessions_count: input.sessionsCount,
    price_toman: input.priceToman,
    cover_url: input.coverUrl.trim() || null,
    is_published: input.published,
  };
  if (coachId) row.coach_id = coachId;

  const { error: updateError } = await supabase
    .from("programs")
    .update(row)
    .eq("id", input.id);

  if (updateError) {
    if (updateError.code === "23505")
      return fail("این اسلاگ قبلاً استفاده شده است.");
    return fail("ویرایش برنامه انجام نشد.");
  }

  // روزها و حرکت‌های قبلی جایگزین می‌شوند
  const { error: clearError } = await supabase
    .from("program_days")
    .delete()
    .eq("program_id", input.id);
  if (clearError)
    return fail(
      "برنامه ویرایش شد، اما روزهای قبلی حذف نشدند: " + clearError.message,
    );

  if (days.length > 0) {
    const dayRows = days.map((day) => ({
      program_id: input.id,
      week_no: 1,
      day_of_week: (WEEKDAYS as readonly string[]).indexOf(day.label),
      label: day.label,
      focus: day.focus.trim() || (day.isRest ? "استراحت" : "تمرین"),
      duration_min: day.isRest ? null : day.durationMin,
      est_calories: day.isRest ? null : day.estCalories,
      is_rest: day.isRest,
    }));

    const { data: insertedDays, error: daysError } = await supabase
      .from("program_days")
      .insert(dayRows)
      .select("id, day_of_week");

    if (daysError || !insertedDays)
      return fail("برنامه ویرایش شد، اما روزهای هفته ذخیره نشدند.");

    const idByWeekday = new Map(
      (insertedDays as { id: string; day_of_week: number }[]).map((day) => [
        day.day_of_week,
        day.id,
      ]),
    );

    const exerciseRows = days.flatMap((day) => {
      const dayId = idByWeekday.get(
        (WEEKDAYS as readonly string[]).indexOf(day.label),
      );
      if (!dayId) return [];
      return day.exercises
        .filter((exercise) => exercise.name.trim())
        .map((exercise, index) => ({
          program_day_id: dayId,
          position: index + 1,
          name: exercise.name.trim(),
          sets: exercise.sets,
          reps: exercise.reps.trim() || null,
          rest_seconds: exercise.restSeconds,
          exercise_type: exercise.exerciseType || null,
        }));
    });

    const exercisesError = await insertExercises(supabase, exerciseRows);
    if (exercisesError)
      return fail(
        "روزهای هفته ذخیره شدند، اما حرکت‌ها ذخیره نشدند: " +
          exercisesError.message,
      );
  }

  revalidatePath("/shop");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/workouts");
  revalidatePath(`/dashboard/workouts/program/${input.id}`);
  return done();
}

/** حذف دوره. */
export async function adminDeleteProgram(programId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const { error: daysError } = await supabase
    .from("program_days")
    .delete()
    .eq("program_id", programId);
  if (daysError) return fail("حذف برنامه انجام نشد (روزهای برنامه حذف نشدند).");

  const { error } = await supabase
    .from("programs")
    .delete()
    .eq("id", programId);
  if (error) return fail("حذف برنامه انجام نشد.");

  revalidatePath("/shop");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/workouts");
  return done();
}

/** ویرایش مطلب کتابخانه‌ی فیتنس. */
export async function adminUpdateFitnessContent(
  input: AdminFitnessInput & { id: string },
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان باید حداقل ۳ کاراکتر باشد.");
  if (!FITNESS_CATEGORIES.includes(input.category))
    return fail("دسته‌ی مطلب معتبر نیست.");

  const slug = resolveSlug(input.slug, "fitness");
  if (!SLUG_RE.test(slug))
    return fail("اسلاگ فقط با حروف انگلیسی کوچک، عدد و خط تیره ساخته شود.");

  const tags = input.tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const { error } = await supabase
    .from("fitness_contents")
    .update({
      slug,
      title,
      category: input.category,
      level: input.level || null,
      description: input.description.trim() || null,
      cover_url: input.coverUrl.trim() || null,
      content: input.content.trim() || null,
      tags,
      is_published: input.published,
    })
    .eq("id", input.id);

  if (error) {
    if (error.code === "23505") return fail("این اسلاگ قبلاً استفاده شده است.");
    return fail("ویرایش مطلب انجام نشد.");
  }

  revalidatePath("/fitness");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/workouts");
  revalidatePath(`/dashboard/workouts/post/${input.id}`);
  return done();
}

/** حذف مطلب کتابخانه‌ی فیتنس. */
export async function adminDeleteFitnessContent(
  contentId: string,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("fitness_contents")
    .delete()
    .eq("id", contentId);
  if (error) return fail("حذف مطلب انجام نشد.");

  revalidatePath("/fitness");
  revalidatePath("/admin/dashboard");
  revalidatePath("/dashboard/workouts");
  return done();
}

/** حذف حساب کاربر و داده‌های وابسته. */
export async function deleteAccount(): Promise<Result> {
  const auth = await requireUser();
  if (!auth) return fail("ابتدا وارد حساب کاربری شوید.");
  const { supabase } = auth;

  const { error } = await supabase.rpc("delete_own_account");
  if (error) return fail("حذف حساب انجام نشد. " + error.message);

  await supabase.auth.signOut();
  redirect("/");
}
