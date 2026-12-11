"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/src/utils/supabase/server";
import type { Goal } from "@/src/lib/dashboard/types";
import {
  isAdminUnlocked,
  isStaffRole,
  lockAdminGate,
  saveGatePassword,
  unlockAdminGate,
  verifyGatePassword,
} from "./session";

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });
const done = (): Result => ({ ok: true });

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function todayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isoPlusDays(days: number) {
  const date = new Date(`${todayISO()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!isStaffRole(profile?.role)) return null;
  if (!(await isAdminUnlocked(user.id))) return null;

  return { supabase, user };
}

/* ------------------------------------------------------------------ */
/* قفل رمز ادمین                                                      */
/* ------------------------------------------------------------------ */

/** بررسی رمز ادمین و باز کردن پنل. */
export async function unlockAdmin(password: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (!isStaffRole(profile?.role)) {
    return fail("این بخش فقط برای ادمین و مربی باشگاه است.");
  }

  if (!(await verifyGatePassword(password ?? ""))) {
    return fail("رمز پنل اشتباه است.");
  }

  await unlockAdminGate(user.id);
  return done();
}

/** بستن قفل پنل ادمین. */
export async function lockAdmin(): Promise<Result> {
  await lockAdminGate();
  return done();
}

/* ------------------------------------------------------------------ */
/* انتساب برنامه‌ی تمرینی                                              */
/* ------------------------------------------------------------------ */

/** اختصاص یک دوره‌ی تمرینی موجود به دانشجو. */
export async function assignProgramToStudent(input: {
  studentId: string;
  programId: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.studentId) || !UUID_RE.test(input.programId)) {
    return fail("شناسه‌ی دانشجو یا برنامه معتبر نیست.");
  }
  const { supabase } = auth;

  const { data: program, error: programError } = await supabase
    .from("programs")
    .select("title, duration_weeks")
    .eq("id", input.programId)
    .maybeSingle();
  if (programError || !program) return fail("برنامه پیدا نشد.");

  const weeks = Number(program.duration_weeks ?? 4);
  const { error } = await supabase.from("user_programs").insert({
    user_id: input.studentId,
    program_id: input.programId,
    title: program.title,
    status: "active",
    started_on: todayISO(),
    ends_on: isoPlusDays(Math.max(1, weeks) * 7),
  });
  if (error) return fail("انتساب برنامه انجام نشد. " + error.message);

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/dashboard/students");
  revalidatePath("/admin/dashboard/programs");
  return done();
}

/* ------------------------------------------------------------------ */
/* ساخت برنامه از صفر + انتساب                                        */
/* ------------------------------------------------------------------ */

export type BuilderExercise = {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  note: string;
};

export type BuilderDay = {
  label: string;
  focus: string;
  durationMin: number;
  exercises: BuilderExercise[];
};

export type BuilderProgramInput = {
  studentId: string;
  title: string;
  goal: Goal;
  level: "beginner" | "intermediate" | "advanced";
  coachName: string;
  description: string;
  coverUrl?: string;
  days: BuilderDay[];
};

/** ساخت برنامه‌ی تمرینی با روزها/حرکات و انتساب آن به دانشجو. */
export async function createProgramForStudent(
  input: BuilderProgramInput,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان برنامه باید حداقل ۳ کاراکتر باشد.");
  if (!UUID_RE.test(input.studentId)) return fail("دانشجو معتبر نیست.");

  const days = input.days
    .map((day) => ({
      ...day,
      exercises: day.exercises.filter((row) => row.name.trim()),
    }))
    .filter((day) => day.exercises.length > 0);
  if (days.length === 0) return fail("حداقل یک روز با یک حرکت لازم است.");

  // coach_id به جدول coaches وصل است؛ نام مربی را به رکورد واقعی نگاشت می‌کنیم.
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

  const slug = `coach-plan-${Date.now().toString(36)}`;
  const { data: program, error: programError } = await supabase
    .from("programs")
    .insert({
      slug,
      title,
      description: input.description.trim() || null,
      coach_id: coachId,
      coach_name: coachName || null,
      goal: input.goal,
      level: input.level,
      duration_weeks: Math.max(1, Math.ceil(days.length / 3)),
      sessions_count: days.length,
      price_toman: 0,
      cover_url: cleanUrl(input.coverUrl),
      is_published: false,
    })
    .select("id")
    .single();
  if (programError || !program) {
    return fail("ساخت برنامه انجام نشد. " + (programError?.message ?? ""));
  }

  const programId = program.id as string;

  for (const [index, day] of days.entries()) {
    const { data: dayRow, error: dayError } = await supabase
      .from("program_days")
      .insert({
        program_id: programId,
        week_no: 1,
        day_of_week: index % 7,
        label: day.label.trim() || `روز ${index + 1}`,
        focus: day.focus.trim() || "تمرین ترکیبی",
        duration_min: Math.max(10, Math.round(day.durationMin)),
        est_calories: Math.round(day.durationMin * 7),
        is_rest: false,
      })
      .select("id")
      .single();

    if (dayError || !dayRow) {
      await supabase.from("programs").delete().eq("id", programId);
      return fail("ساخت روزهای برنامه انجام نشد.");
    }

    const rows = day.exercises.map((exercise, position) => ({
      program_day_id: dayRow.id,
      position: position + 1,
      name: exercise.name.trim(),
      sets: Math.max(1, Math.round(exercise.sets)),
      reps: exercise.reps.trim() || null,
      rest_seconds: Math.max(0, Math.round(exercise.restSeconds)),
      note: exercise.note.trim() || null,
    }));
    const { error: exercisesError } = await supabase
      .from("program_exercises")
      .insert(rows);
    if (exercisesError) {
      await supabase.from("programs").delete().eq("id", programId);
      return fail("ذخیره‌ی حرکت‌های برنامه انجام نشد.");
    }
  }

  const { error: assignError } = await supabase.from("user_programs").insert({
    user_id: input.studentId,
    program_id: programId,
    title,
    status: "active",
    started_on: todayISO(),
    ends_on: isoPlusDays(Math.max(1, Math.ceil(days.length / 3)) * 7),
  });
  if (assignError) return fail("برنامه ساخته شد ولی انتساب انجام نشد.");

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/dashboard/programs");
  revalidatePath("/admin/dashboard/students");
  return done();
}

/* ------------------------------------------------------------------ */
/* انتساب رژیم غذایی                                                  */
/* ------------------------------------------------------------------ */

export async function assignDietToStudent(input: {
  studentId: string;
  dietPlanId: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.studentId) || !UUID_RE.test(input.dietPlanId)) {
    return fail("شناسه‌ی دانشجو یا رژیم معتبر نیست.");
  }
  const { supabase } = auth;

  const { data: plan, error: planError } = await supabase
    .from("diet_plans")
    .select("title")
    .eq("id", input.dietPlanId)
    .maybeSingle();
  if (planError || !plan) return fail("رژیم پیدا نشد.");

  await supabase
    .from("user_diet_plans")
    .update({ is_active: false })
    .eq("user_id", input.studentId);

  const { error } = await supabase.from("user_diet_plans").upsert(
    {
      user_id: input.studentId,
      diet_plan_id: input.dietPlanId,
      title: plan.title,
      started_on: todayISO(),
      is_active: true,
    },
    { onConflict: "user_id,diet_plan_id" },
  );
  if (error) return fail("انتساب رژیم انجام نشد. " + error.message);

  revalidatePath("/admin/dashboard/nutrition");
  revalidatePath("/admin/dashboard/students");
  return done();
}

/** ویرایش هدف کالری و یادداشت یک روز از رژیم. */
export async function updateDietDay(input: {
  dayId: string;
  targetCalories: number;
  note: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.dayId)) return fail("روز رژیم معتبر نیست.");
  const calories = Math.round(Number(input.targetCalories));
  if (!Number.isFinite(calories) || calories < 800 || calories > 5000) {
    return fail("هدف کالری باید بین ۸۰۰ تا ۵۰۰۰ باشد.");
  }
  const { supabase } = auth;

  const { error } = await supabase
    .from("diet_days")
    .update({
      target_calories: calories,
      note: input.note.trim() || null,
    })
    .eq("id", input.dayId);
  if (error) return fail("ذخیره‌ی روز رژیم انجام نشد.");

  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/* ------------------------------------------------------------------ */
/* محتوا                                                              */
/* ------------------------------------------------------------------ */

/** ساخت مطلب کتابخانه از پنل ادمین. */
export async function createAdminContent(input: {
  title: string;
  slug: string;
  category: "movement" | "injury" | "tip" | "nutrition" | "equipment";
  level: "" | "beginner" | "intermediate" | "advanced";
  description: string;
  content: string;
  tags: string;
  published: boolean;
  coverUrl: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const { supabase } = auth;

  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان باید حداقل ۳ کاراکتر باشد.");

  const slug =
    input.slug.trim() ||
    `fitness-${Date.now().toString(36)}`;

  const { error } = await supabase.from("fitness_contents").insert({
    slug,
    title,
    category: input.category,
    level: input.level || null,
    description: input.description.trim() || null,
    content: input.content.trim() || null,
    cover_url: cleanUrl(input.coverUrl),
    tags: input.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    is_published: input.published,
  });
  if (error) return fail("ذخیره‌ی مطلب انجام نشد. " + error.message);

  revalidatePath("/admin/dashboard/content");
  revalidatePath("/fitness");
  return done();
}

/** ویرایش مطلب کتابخانه از پنل ادمین. */
export async function updateAdminContent(input: {
  id: string;
  title: string;
  category: "movement" | "injury" | "tip" | "nutrition" | "equipment";
  level: "" | "beginner" | "intermediate" | "advanced";
  description: string;
  content: string;
  tags: string;
  published: boolean;
  coverUrl: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.id)) return fail("شناسه‌ی مطلب معتبر نیست.");
  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان باید حداقل ۳ کاراکتر باشد.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("fitness_contents")
    .update({
      title,
      category: input.category,
      level: input.level || null,
      description: input.description.trim() || null,
      content: input.content.trim() || null,
      cover_url: cleanUrl(input.coverUrl),
      tags: input.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      is_published: input.published,
    })
    .eq("id", input.id);
  if (error) return fail("ویرایش مطلب انجام نشد.");

  revalidatePath("/admin/dashboard/content");
  revalidatePath("/fitness");
  return done();
}

/** انتشار یا پیش‌نویس کردن مطلب. */
export async function setContentPublished(
  contentId: string,
  published: boolean,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(contentId)) return fail("شناسه‌ی مطلب معتبر نیست.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("fitness_contents")
    .update({ is_published: published })
    .eq("id", contentId);
  if (error) return fail("تغییر وضعیت انتشار انجام نشد.");

  revalidatePath("/admin/dashboard/content");
  revalidatePath("/fitness");
  return done();
}

/** حذف مطلب کتابخانه. */
export async function deleteAdminContent(contentId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(contentId)) return fail("شناسه‌ی مطلب معتبر نیست.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("fitness_contents")
    .delete()
    .eq("id", contentId);
  if (error) return fail("حذف مطلب انجام نشد.");

  revalidatePath("/admin/dashboard/content");
  revalidatePath("/fitness");
  return done();
}

/* ------------------------------------------------------------------ */
/* گفتگوها                                                            */
/* ------------------------------------------------------------------ */

/** ارسال پیام مربی در یک گفتگو. */
export async function sendCoachMessage(
  conversationId: string,
  body: string,
  attachment?: { url: string; name: string; type: string },
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(conversationId)) return fail("گفتگو معتبر نیست.");
  const text = body.trim();
  const fileUrl = cleanUrl(attachment?.url);
  if (!text && !fileUrl) return fail("متن پیام خالی است.");
  if (text.length > 2000) return fail("پیام طولانی‌تر از حد مجاز است.");
  const { supabase, user } = auth;

  const { error } = await supabase.from("admin_messages").insert({
    conversation_id: conversationId,
    author_id: user.id,
    author_role: "coach",
    body: text,
    attachment_url: fileUrl,
    attachment_name: fileUrl ? (attachment?.name ?? "فایل").slice(0, 120) : null,
    attachment_type: fileUrl ? (attachment?.type ?? "").slice(0, 80) : null,
  });
  if (error) return fail("ارسال پیام انجام نشد.");

  await supabase
    .from("admin_conversations")
    .update({ last_message_at: new Date().toISOString(), unread_for_coach: 0 })
    .eq("id", conversationId);

  revalidatePath("/admin/dashboard/chats");
  return done();
}

/** علامت‌گذاری گفتگو به‌عنوان خوانده‌شده برای مربی. */
export async function markConversationRead(
  conversationId: string,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(conversationId)) return fail("گفتگو معتبر نیست.");
  const { supabase } = auth;

  const { error } = await supabase
    .from("admin_conversations")
    .update({ unread_for_coach: 0 })
    .eq("id", conversationId);
  if (error) return fail("به‌روزرسانی گفتگو انجام نشد.");

  revalidatePath("/admin/dashboard/chats");
  revalidatePath("/admin/dashboard");
  return done();
}

/** پاک‌کردن نشان سفارش‌های دیده‌شده در زنگ اعلان ادمین. */
export async function markAdminOrdersSeen(): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");

  const { error } = await auth.supabase
    .from("orders")
    .update({ admin_seen_at: new Date().toISOString() })
    .in("status", ["waiting", "active"])
    .is("admin_seen_at", null);
  if (error) return fail("به‌روزرسانی اعلان سفارش انجام نشد.");

  revalidatePath("/admin/dashboard");
  return done();
}

/* ------------------------------------------------------------------ */
/* یادداشت‌ها                                                          */
/* ------------------------------------------------------------------ */

/** ذخیره‌ی یادداشت ادمین (کارت داشبورد). */
export async function saveAdminNote(body: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const text = body.trim();
  if (text.length < 3) return fail("متن یادداشت خیلی کوتاه است.");
  const { supabase, user } = auth;

  const { error } = await supabase
    .from("admin_notes")
    .insert({ author_id: user.id, body: text, pinned: true });
  if (error) return fail("ذخیره‌ی یادداشت انجام نشد.");

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/dashboard/settings");
  return done();
}

/* ------------------------------------------------------------------ */
/* ویرایش و حذف برنامه‌ی تمرینی                                       */
/* ------------------------------------------------------------------ */

const GOALS = ["lose", "muscle", "fit", "health"] as const;
const LEVELS = ["beginner", "intermediate", "advanced"] as const;

function cleanUrl(value: unknown) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) return null;
  return text.slice(0, 900);
}

function clampInt(value: unknown, min: number, max: number, fallback: number) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

async function resolveCoachId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: string,
) {
  const coachName = name.trim();
  if (!coachName) return null;
  const { data } = await supabase
    .from("coaches")
    .select("id")
    .ilike("full_name", coachName)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/** ویرایش اطلاعات پایه و تصویر برنامه. */
export async function updateAdminProgram(input: {
  id: string;
  title: string;
  description: string;
  goal: string;
  level: string;
  durationWeeks: number;
  sessionsCount: number;
  coachName: string;
  coverUrl: string;
  published: boolean;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.id)) return fail("شناسه‌ی برنامه معتبر نیست.");
  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان برنامه باید حداقل ۳ کاراکتر باشد.");
  const { supabase } = auth;

  const coachName = input.coachName.trim();
  const { error } = await supabase
    .from("programs")
    .update({
      title,
      description: input.description.trim() || null,
      goal: GOALS.includes(input.goal as (typeof GOALS)[number]) ? input.goal : null,
      level: LEVELS.includes(input.level as (typeof LEVELS)[number]) ? input.level : null,
      duration_weeks: clampInt(input.durationWeeks, 1, 52, 4),
      sessions_count: clampInt(input.sessionsCount, 1, 30, 3),
      coach_name: coachName || null,
      coach_id: await resolveCoachId(supabase, coachName),
      cover_url: cleanUrl(input.coverUrl),
      is_published: Boolean(input.published),
    })
    .eq("id", input.id);
  if (error) return fail("ویرایش برنامه انجام نشد. " + error.message);

  revalidatePath("/admin/dashboard/programs");
  revalidatePath("/admin/dashboard");
  return done();
}

/** حذف کامل برنامه (روزها و حرکات هم پاک می‌شوند). */
export async function deleteAdminProgram(programId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(programId)) return fail("شناسه‌ی برنامه معتبر نیست.");
  const { error } = await auth.supabase.from("programs").delete().eq("id", programId);
  if (error) return fail("حذف برنامه انجام نشد. " + error.message);

  revalidatePath("/admin/dashboard/programs");
  revalidatePath("/admin/dashboard");
  return done();
}

/** افزودن روز تمرین به برنامه. */
export async function createAdminProgramDay(input: {
  programId: string;
  weekNo: number;
  dayOfWeek: number;
  label: string;
  focus: string;
  durationMin: number;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.programId)) return fail("برنامه معتبر نیست.");
  const label = input.label.trim();
  const focus = input.focus.trim();
  if (!label || !focus) return fail("نام روز و تمرکز روز را بنویس.");
  const { supabase } = auth;

  const { error } = await supabase.from("program_days").insert({
    program_id: input.programId,
    week_no: clampInt(input.weekNo, 1, 52, 1),
    day_of_week: clampInt(input.dayOfWeek, 0, 6, 0),
    label,
    focus,
    duration_min: clampInt(input.durationMin, 10, 240, 45),
    est_calories: clampInt(input.durationMin, 10, 240, 45) * 7,
    is_rest: false,
  });
  if (error) {
    return fail(
      error.code === "23505"
        ? "برای این هفته و این روز قبلاً روزی ثبت شده است."
        : "افزودن روز انجام نشد.",
    );
  }

  revalidatePath("/admin/dashboard/programs");
  return done();
}

/** حذف روز تمرین. */
export async function deleteAdminProgramDay(dayId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(dayId)) return fail("روز برنامه معتبر نیست.");
  const { error } = await auth.supabase.from("program_days").delete().eq("id", dayId);
  if (error) return fail("حذف روز انجام نشد.");
  revalidatePath("/admin/dashboard/programs");
  return done();
}

/** افزودن حرکت به یک روز. */
export async function createAdminExercise(input: {
  dayId: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  note: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.dayId)) return fail("روز برنامه معتبر نیست.");
  const name = input.name.trim();
  if (name.length < 2) return fail("نام حرکت را بنویس.");
  const { supabase } = auth;

  const { count } = await supabase
    .from("program_exercises")
    .select("id", { count: "exact", head: true })
    .eq("program_day_id", input.dayId);

  const { error } = await supabase.from("program_exercises").insert({
    program_day_id: input.dayId,
    position: (count ?? 0) + 1,
    name,
    sets: clampInt(input.sets, 1, 20, 3),
    reps: input.reps.trim() || null,
    rest_seconds: clampInt(input.restSeconds, 0, 600, 60),
    note: input.note.trim() || null,
  });
  if (error) return fail("افزودن حرکت انجام نشد.");
  revalidatePath("/admin/dashboard/programs");
  return done();
}

/** ویرایش حرکت. */
export async function updateAdminExercise(input: {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  note: string;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.id)) return fail("حرکت معتبر نیست.");
  const name = input.name.trim();
  if (name.length < 2) return fail("نام حرکت را بنویس.");

  const { error } = await auth.supabase
    .from("program_exercises")
    .update({
      name,
      sets: clampInt(input.sets, 1, 20, 3),
      reps: input.reps.trim() || null,
      rest_seconds: clampInt(input.restSeconds, 0, 600, 60),
      note: input.note.trim() || null,
    })
    .eq("id", input.id);
  if (error) return fail("ویرایش حرکت انجام نشد.");
  revalidatePath("/admin/dashboard/programs");
  return done();
}

/** حذف حرکت. */
export async function deleteAdminExercise(exerciseId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(exerciseId)) return fail("حرکت معتبر نیست.");
  const { error } = await auth.supabase
    .from("program_exercises")
    .delete()
    .eq("id", exerciseId);
  if (error) return fail("حذف حرکت انجام نشد.");
  revalidatePath("/admin/dashboard/programs");
  return done();
}

/* ------------------------------------------------------------------ */
/* ساخت، ویرایش و حذف برنامه‌ی غذایی                                  */
/* ------------------------------------------------------------------ */

export type IdResult = { ok: true; id: string } | { ok: false; error: string };

const PLAN_KINDS = ["cut", "bulk", "maintain"] as const;

/** ساخت رژیم تازه با هفت روز پیش‌فرض. */
export async function createAdminDietPlan(input: {
  title: string;
  kind: string;
  nutritionist: string;
  targetCalories: number;
  coverUrl: string;
}): Promise<IdResult> {
  const auth = await requireAdmin();
  if (!auth) return { ok: false, error: "دسترسی ادمین لازم است." };
  const title = input.title.trim();
  if (title.length < 3) return { ok: false, error: "عنوان رژیم باید حداقل ۳ کاراکتر باشد." };
  const calories = clampInt(input.targetCalories, 800, 5000, 2000);
  const { supabase } = auth;

  const { data: plan, error } = await supabase
    .from("diet_plans")
    .insert({
      slug: `diet-${Date.now().toString(36)}`,
      title,
      kind: PLAN_KINDS.includes(input.kind as (typeof PLAN_KINDS)[number])
        ? input.kind
        : "maintain",
      nutritionist_name: input.nutritionist.trim() || null,
      target_calories: calories,
      cover_url: cleanUrl(input.coverUrl),
      is_published: true,
    })
    .select("id")
    .single();
  if (error || !plan) return { ok: false, error: "ساخت رژیم انجام نشد." };

  const { error: daysError } = await supabase.from("diet_days").insert(
    Array.from({ length: 7 }, (_, index) => ({
      diet_plan_id: plan.id as string,
      day_of_week: index,
      target_calories: calories,
    })),
  );
  if (daysError) return { ok: false, error: "روزهای رژیم ساخته نشد." };

  revalidatePath("/admin/dashboard/nutrition");
  return { ok: true, id: plan.id as string };
}

/** ویرایش اطلاعات پایه و تصویر رژیم. */
export async function updateAdminDietPlan(input: {
  id: string;
  title: string;
  kind: string;
  nutritionist: string;
  targetCalories: number;
  coverUrl: string;
  published: boolean;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.id)) return fail("شناسه‌ی رژیم معتبر نیست.");
  const title = input.title.trim();
  if (title.length < 3) return fail("عنوان رژیم باید حداقل ۳ کاراکتر باشد.");

  const { error } = await auth.supabase
    .from("diet_plans")
    .update({
      title,
      kind: PLAN_KINDS.includes(input.kind as (typeof PLAN_KINDS)[number])
        ? input.kind
        : null,
      nutritionist_name: input.nutritionist.trim() || null,
      target_calories: clampInt(input.targetCalories, 800, 5000, 2000),
      cover_url: cleanUrl(input.coverUrl),
      is_published: Boolean(input.published),
    })
    .eq("id", input.id);
  if (error) return fail("ویرایش رژیم انجام نشد.");
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/** حذف کامل رژیم. */
export async function deleteAdminDietPlan(planId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(planId)) return fail("شناسه‌ی رژیم معتبر نیست.");
  const { error } = await auth.supabase.from("diet_plans").delete().eq("id", planId);
  if (error) return fail("حذف رژیم انجام نشد. " + error.message);
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/** افزودن وعده به یک روز. */
export async function createAdminMeal(input: {
  dayId: string;
  title: string;
  time: string;
  calories: number;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.dayId)) return fail("روز رژیم معتبر نیست.");
  const title = input.title.trim();
  if (!title) return fail("نام وعده را بنویس.");
  const { supabase } = auth;

  const { count } = await supabase
    .from("diet_meals")
    .select("id", { count: "exact", head: true })
    .eq("diet_day_id", input.dayId);

  const { error } = await supabase.from("diet_meals").insert({
    diet_day_id: input.dayId,
    position: (count ?? 0) + 1,
    title,
    meal_time: /^\d{2}:\d{2}/.test(input.time) ? input.time.slice(0, 5) : null,
    calories: clampInt(input.calories, 0, 3000, 0),
  });
  if (error) return fail("افزودن وعده انجام نشد.");
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/** ویرایش وعده. */
export async function updateAdminMeal(input: {
  id: string;
  title: string;
  time: string;
  calories: number;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.id)) return fail("وعده معتبر نیست.");
  const title = input.title.trim();
  if (!title) return fail("نام وعده را بنویس.");

  const { error } = await auth.supabase
    .from("diet_meals")
    .update({
      title,
      meal_time: /^\d{2}:\d{2}/.test(input.time) ? input.time.slice(0, 5) : null,
      calories: clampInt(input.calories, 0, 3000, 0),
    })
    .eq("id", input.id);
  if (error) return fail("ویرایش وعده انجام نشد.");
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/** حذف وعده. */
export async function deleteAdminMeal(mealId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(mealId)) return fail("وعده معتبر نیست.");
  const { error } = await auth.supabase.from("diet_meals").delete().eq("id", mealId);
  if (error) return fail("حذف وعده انجام نشد.");
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/** افزودن آیتم غذایی به وعده. */
export async function createAdminMealItem(input: {
  mealId: string;
  name: string;
  amount: string;
  calories: number;
  protein: number;
  carb: number;
  fat: number;
}): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(input.mealId)) return fail("وعده معتبر نیست.");
  const name = input.name.trim();
  if (!name) return fail("نام آیتم را بنویس.");
  const { supabase } = auth;

  const { count } = await supabase
    .from("diet_meal_items")
    .select("id", { count: "exact", head: true })
    .eq("meal_id", input.mealId);

  const { error } = await supabase.from("diet_meal_items").insert({
    meal_id: input.mealId,
    position: (count ?? 0) + 1,
    name,
    amount_text: input.amount.trim() || null,
    calories: clampInt(input.calories, 0, 3000, 0),
    protein_g: clampInt(input.protein, 0, 500, 0),
    carb_g: clampInt(input.carb, 0, 500, 0),
    fat_g: clampInt(input.fat, 0, 500, 0),
  });
  if (error) return fail("افزودن آیتم انجام نشد.");
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/** حذف آیتم غذایی. */
export async function deleteAdminMealItem(itemId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(itemId)) return fail("آیتم معتبر نیست.");
  const { error } = await auth.supabase
    .from("diet_meal_items")
    .delete()
    .eq("id", itemId);
  if (error) return fail("حذف آیتم انجام نشد.");
  revalidatePath("/admin/dashboard/nutrition");
  return done();
}

/* ------------------------------------------------------------------ */
/* حساب و امنیت                                                       */
/* ------------------------------------------------------------------ */

/** تغییر رمز پنل (همان رمزی که هنگام ورود به پنل زده می‌شود). */
export async function changeAdminGatePassword(
  current: string,
  next: string,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!(await verifyGatePassword(current))) return fail("رمز فعلی پنل درست نیست.");
  const value = next.trim();
  if (value.length < 4) return fail("رمز جدید باید حداقل ۴ کاراکتر باشد.");
  if (!(await saveGatePassword(value))) return fail("ذخیره‌ی رمز پنل انجام نشد.");
  await unlockAdminGate(auth.user.id);
  revalidatePath("/admin/dashboard/settings");
  return done();
}

/** تغییر ایمیل حساب مدیر. */
export async function updateAdminEmail(email: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const value = email.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return fail("ایمیل معتبر نیست.");
  const { error } = await auth.supabase.auth.updateUser({ email: value });
  if (error) return fail("تغییر ایمیل انجام نشد. " + error.message);
  revalidatePath("/admin/dashboard/settings");
  return done();
}

/** تغییر رمز عبور حساب (Supabase Auth). */
export async function updateAdminAuthPassword(password: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  const value = password.trim();
  if (value.length < 8) return fail("رمز عبور باید حداقل ۸ کاراکتر باشد.");
  const { error } = await auth.supabase.auth.updateUser({ password: value });
  if (error) return fail("تغییر رمز عبور انجام نشد. " + error.message);
  return done();
}

/* ------------------------------------------------------------------ */
/* پشتیبانی — پاسخ ادمین به تیکت                                       */
/* ------------------------------------------------------------------ */

/** پاسخ ادمین/مربی به تیکت پشتیبانی و تغییر وضعیت آن به «در حال بررسی». */
export async function replySupportTicket(
  ticketId: string,
  body: string,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");

  const text = body.trim();
  if (!text) return fail("متن پاسخ را وارد کنید.");
  if (!UUID_RE.test(ticketId)) return fail("شناسه‌ی تیکت درست نیست.");

  const { supabase, user } = auth;

  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("id, user_id, code, subject, status")
    .eq("id", ticketId)
    .maybeSingle();
  if (!ticket) return fail("تیکت پیدا نشد.");

  const { error } = await supabase.from("support_ticket_messages").insert({
    ticket_id: ticketId,
    author_id: user.id,
    author_role: "support",
    body: text,
  });
  if (error) return fail("ارسال پاسخ انجام نشد.");

  if (ticket.status !== "closed") {
    await supabase
      .from("support_tickets")
      .update({ status: "pending" })
      .eq("id", ticketId);
  }

  // اعلان برای کاربر تا پاسخ پشتیبانی را ببیند.
  await supabase.from("notifications").insert({
    user_id: ticket.user_id,
    kind: "support",
    title: "پاسخ پشتیبانی به تیکت تو",
    body: `${ticket.subject} · ${ticket.code}`,
    link: "/support",
  });

  revalidatePath("/admin/dashboard/support");
  revalidatePath("/support");
  return done();
}

/** تغییر وضعیت تیکت پشتیبانی در پنل مدیریت. */
export async function setAdminSupportStatus(
  ticketId: string,
  status: "open" | "pending" | "closed",
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail("دسترسی ادمین لازم است.");
  if (!UUID_RE.test(ticketId)) return fail("شناسه‌ی تیکت درست نیست.");

  const { supabase } = auth;
  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("id, user_id, code, subject")
    .eq("id", ticketId)
    .maybeSingle();
  if (!ticket) return fail("تیکت پیدا نشد.");

  const { error } = await supabase
    .from("support_tickets")
    .update({ status })
    .eq("id", ticketId);
  if (error) return fail("تغییر وضعیت تیکت انجام نشد.");

  const statusLabel =
    status === "closed" ? "بسته" : status === "pending" ? "در حال بررسی" : "باز";
  await supabase.from("notifications").insert({
    user_id: ticket.user_id,
    kind: "support",
    title: `تیکت تو «${statusLabel}» شد`,
    body: `${ticket.subject} · ${ticket.code}`,
    link: "/support",
  });

  revalidatePath("/admin/dashboard/support");
  revalidatePath("/support");
  return done();
}

/** خروج از حساب کاربری مدیر. */
export async function signOutStaff(): Promise<Result> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await lockAdminGate();
  return done();
}
