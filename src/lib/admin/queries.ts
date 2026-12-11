/** خواندن داده‌های پنل ادمین/مربی از Supabase (فقط سرور). */
import { connection } from "next/server";
import { createClient } from "@/src/utils/supabase/server";
import type {
  FitnessCategory,
  Goal,
  ProfileRow,
  ProgramRow,
  UserDietPlanRow,
  UserProgramRow,
} from "@/src/lib/dashboard/types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type AdminRole = "admin" | "coach" | "user";

export type AdminViewer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: AdminRole;
  city: string | null;
};

export type AdminStudent = {
  id: string;
  name: string;
  phone: string | null;
  city: string | null;
  goal: Goal | null;
  avatarUrl: string | null;
  joinedAt: string;
  weeklyDays: number | null;
  activeProgramTitle: string | null;
  activeProgramStatus: "active" | "completed" | "cancelled" | null;
  adherence: number | null;
  endsOn: string | null;
  dietTitle: string | null;
  sessionsDone: number;
  sessionsPlanned: number;
  minutes: number;
  progress: number;
  lastActivityOn: string | null;
};

export type AdminOverview = {
  today: string;
  students: AdminStudent[];
  stats: {
    students: number;
    newStudents: number;
    activePrograms: number;
    sessionsToday: number;
    doneToday: number;
    dietPlans: number;
    contents: number;
    adherence: number;
  };
  activity: { iso: string; label: string; minutes: number; sessions: number }[];
  activityStart: string;
  recent: {
    id: string;
    kind: "message" | "workout" | "content" | "assignment";
    title: string;
    meta: string;
    at: string;
    studentId: string | null;
    href: string | null;
  }[];
  programs: ProgramRow[];
  dietPlans: { id: string; title: string; targetCalories: number | null }[];
  distribution: { label: string; pct: number }[];
  note: string | null;
};

export type AdminProgramCard = ProgramRow & {
  dayCount: number;
  exerciseCount: number;
  assignedCount: number;
  hasCover: boolean;
};

export type AdminProgramBuilder = {
  students: { id: string; name: string; goal: Goal | null; avatarUrl: string | null }[];
  programs: AdminProgramCard[];
  coaches: { id: string; name: string; specialty: string | null }[];
};

export type AdminNutritionPage = {
  plans: {
    id: string;
    title: string;
    kind: string | null;
    targetCalories: number | null;
    nutritionist: string | null;
    coverUrl: string | null;
    assignedCount: number;
    days: {
      id: string;
      dayOfWeek: number;
      targetCalories: number;
      note: string | null;
      meals: {
        id: string;
        title: string;
        time: string | null;
        calories: number;
        protein: number;
        carb: number;
        fat: number;
        items: {
          id: string;
          name: string;
          amount: string | null;
          calories: number;
          protein: number;
          carb: number;
          fat: number;
        }[];
      }[];
    }[];
  }[];
  students: { id: string; name: string; avatarUrl: string | null }[];
  assignments: UserDietPlanRow[];
};

export type AdminContentPage = {
  contents: (FitnessContentLike & { viewCount: number })[];
  counts: Record<FitnessCategory | "all", number>;
};

type FitnessContentLike = {
  id: string;
  slug: string;
  title: string;
  category: FitnessCategory;
  description: string | null;
  cover_url: string | null;
  level: "beginner" | "intermediate" | "advanced" | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  tags: string[];
  views: number;
  content: string | null;
};

export type AdminChatPage = {
  threads: {
    id: string;
    studentId: string;
    studentName: string;
    avatarUrl: string | null;
    goal: Goal | null;
    programTitle: string | null;
    adherence: number | null;
    subject: string | null;
    unread: number;
    lastMessageAt: string;
    messages: {
      id: string;
      body: string;
      role: "coach" | "student";
      authorName: string;
      at: string;
      attachmentUrl: string | null;
      attachmentName: string | null;
      attachmentType: string | null;
    }[];
  }[];
};

export type AdminSupportTicket = {
  id: string;
  code: string;
  subject: string;
  category: string;
  status: "open" | "pending" | "closed";
  userId: string;
  userName: string;
  userAvatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  unread: number;
  messageCount: number;
  messages: {
    id: string;
    body: string;
    role: "user" | "support";
    authorName: string;
    at: string;
  }[];
};

export type AdminSupportPage = {
  tickets: AdminSupportTicket[];
  stats: { total: number; open: number; pending: number; closed: number };
};

export type AdminProgramDetail = {
  program: ProgramRow;
  days: {
    id: string;
    weekNo: number;
    dayOfWeek: number;
    label: string;
    focus: string;
    durationMin: number | null;
    exercises: {
      id: string;
      name: string;
      sets: number | null;
      reps: string | null;
      restSeconds: number | null;
      note: string | null;
    }[];
  }[];
  assignedCount: number;
  students: { id: string; name: string }[];
};

export type AdminReportsPage = {
  reports: {
    id: string;
    studentName: string;
    weekNo: number;
    startedOn: string;
    weightKg: number | null;
    adherence: number | null;
    avgCalories: number | null;
    note: string | null;
    published: boolean;
  }[];
  studentActivity: {
    id: string;
    name: string;
    minutes: number;
    sessions: number;
    adherence: number | null;
  }[];
  doneSessions: number;
  skippedSessions: number;
  stats: { reports: number; avgAdherence: number; totalMinutes: number; published: number };
};

export type AdminNotificationItem = {
  id: string;
  kind: "message" | "order" | "support";
  title: string;
  meta: string;
  href: string;
  at: string;
  unread: boolean;
};

export type AdminSettingsPage = {
  viewer: AdminViewer;
  counts: { students: number; programs: number; diets: number; contents: number; orders: number };
  notes: { id: string; body: string; createdAt: string }[];
};

/* ------------------------------------------------------------------ */
/* ابزارهای کمکی                                                       */
/* ------------------------------------------------------------------ */

const DAY_LABELS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

export function weekdayLabel(iso: string) {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return DAY_LABELS[(day + 1) % 7];
}

function todayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isoDaysAgo(days: number) {
  const date = new Date(`${todayISO()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

async function db() {
  return createClient();
}

async function loadProfiles(supabase: Supabase) {
  let res = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "user")
    .order("created_at", { ascending: false })
    .limit(300);
  if (res.error) {
    res = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
  }
  return ((res.data as ProfileRow[] | null) ?? []).filter(
    (row) => (row.role ?? "user") === "user",
  );
}

function adherenceOf(program: UserProgramRow | undefined, done: number, planned: number) {
  if (program?.adherence_pct !== null && program?.adherence_pct !== undefined) {
    return Math.max(0, Math.min(100, program.adherence_pct));
  }
  if (planned > 0) return Math.min(100, Math.round((done / planned) * 100));
  return null;
}

/** ساخت ردیف دانشجو از پروفایل، برنامه، رژیم و جلسه‌ها. */
function buildStudent(
  profile: ProfileRow,
  programs: UserProgramRow[],
  diets: UserDietPlanRow[],
  sessions: { status: string; scheduled_on: string; duration_min: number | null }[],
): AdminStudent {
  const program = programs.find((row) => row.status === "active") ?? programs[0];
  const diet = diets.find((row) => row.is_active) ?? diets[0];
  const done = sessions.filter((row) => row.status === "done").length;
  const planned = sessions.length;
  const minutes = sessions.reduce((sum, row) => sum + (row.duration_min ?? 0), 0);
  const last = sessions
    .map((row) => row.scheduled_on)
    .sort()
    .at(-1) ?? null;
  const adherence = adherenceOf(program, done, planned);
  return {
    id: profile.id,
    name: profile.full_name?.trim() || "دانشجو بدون نام",
    phone: profile.phone,
    city: profile.city,
    goal: profile.goal,
    avatarUrl: profile.avatar_url,
    joinedAt: profile.created_at,
    weeklyDays: profile.weekly_days,
    activeProgramTitle: program?.title ?? null,
    activeProgramStatus: program?.status ?? null,
    adherence,
    endsOn: program?.ends_on ?? null,
    dietTitle: diet?.title ?? null,
    sessionsDone: done,
    sessionsPlanned: planned,
    minutes,
    progress: adherence ?? 0,
    lastActivityOn: last,
  };
}

/* ------------------------------------------------------------------ */
/* کاربر و دانشجویان                                                 */
/* ------------------------------------------------------------------ */

/** کاربر جاری پنل ادمین. */
export async function getAdminViewer(): Promise<AdminViewer | null> {
  const supabase = await db();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role, phone, city")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    name:
      profile?.full_name?.trim() ||
      user.email?.split("@")[0] ||
      "مربی",
    email: user.email ?? null,
    phone: profile?.phone ?? null,
    avatarUrl: profile?.avatar_url ?? null,
    role: (profile?.role as AdminRole | undefined) ?? "user",
    city: profile?.city ?? null,
  };
}

async function loadStudents(supabase: Supabase) {
  const [profiles, programsRes, dietsRes, sessionsRes] = await Promise.all([
    loadProfiles(supabase),
    supabase.from("user_programs").select("*").limit(1000),
    supabase.from("user_diet_plans").select("*").limit(1000),
    supabase
      .from("workout_sessions")
      .select("user_id, status, scheduled_on, duration_min")
      .limit(5000),
  ]);

  const programs =
    (programsRes.data as (UserProgramRow & { user_id: string })[] | null) ?? [];
  const diets = (dietsRes.data as UserDietPlanRow[] | null) ?? [];
  const sessions =
    (sessionsRes.data as
      | {
          user_id: string;
          status: string;
          scheduled_on: string;
          duration_min: number | null;
        }[]
      | null) ?? [];

  return profiles.map((profile) =>
    buildStudent(
      profile,
      programs.filter((row) => row.user_id === profile.id),
      diets.filter((row) => row.user_id === profile.id),
      sessions.filter((row) => row.user_id === profile.id),
    ),
  );
}

/* ------------------------------------------------------------------ */
/* داشبورد                                                            */
/* ------------------------------------------------------------------ */

/** همه‌ی داده‌های صفحه‌ی اصلی پنل ادمین. */
export async function getAdminOverview(): Promise<AdminOverview | null> {
  // تاریخ امروز (new Date) داده‌ی درخواستی است؛ بدون connection() پیش‌رندر
  // با خطای «unstable value new Date()» شکست می‌خورد.
  await connection();
  const supabase = await db();
  const today = todayISO();
  const weekAgo = isoDaysAgo(6);

  const [students, programsRes, dietsRes, contentCount, notesRes, messagesRes, assignmentsRes] =
    await Promise.all([
      loadStudents(supabase),
      supabase.from("programs").select("*").order("created_at", { ascending: true }),
      supabase.from("diet_plans").select("id, title, target_calories"),
      supabase
        .from("fitness_contents")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("admin_notes")
        .select("body")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("admin_messages")
        .select("id, body, created_at, conversation_id, author_role, admin_conversations ( student_id )")
        .eq("author_role", "student")
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("user_programs")
        .select("id, title, started_on, user_id")
        .order("started_on", { ascending: false })
        .limit(3),
    ]);

  const programs = (programsRes.data as ProgramRow[] | null) ?? [];
  const dietPlans =
    (dietsRes.data as { id: string; title: string; target_calories: number | null }[] | null) ??
    [];

  const sessionsRes = await supabase
    .from("workout_sessions")
    .select("status, scheduled_on, duration_min")
    .gte("scheduled_on", isoDaysAgo(27))
    .limit(4000);
  const sessions =
    (sessionsRes.data as
      | { status: string; scheduled_on: string; duration_min: number | null }[]
      | null) ?? [];

  const activity = Array.from({ length: 7 }, (_, index) => {
    const iso = isoDaysAgo(6 - index);
    const rows = sessions.filter((row) => row.scheduled_on === iso);
    return {
      iso,
      label: weekdayLabel(iso),
      minutes: rows.reduce((sum, row) => sum + (row.duration_min ?? 0), 0),
      sessions: rows.filter((row) => row.status === "done").length,
    };
  });

  const goalLabels: Record<string, string> = {
    lose: "کاهش وزن",
    muscle: "عضله‌سازی",
    fit: "تناسب اندام",
    health: "سلامت",
  };
  const goalCounts = new Map<string, number>();
  for (const student of students) {
    if (!student.goal) continue;
    goalCounts.set(student.goal, (goalCounts.get(student.goal) ?? 0) + 1);
  }
  const goalTotal = [...goalCounts.values()].reduce((sum, value) => sum + value, 0) || 1;
  const distribution = ["muscle", "lose", "fit", "health"]
    .filter((goal) => goalCounts.get(goal))
    .map((goal) => ({
      label: goalLabels[goal] ?? goal,
      pct: Math.round(((goalCounts.get(goal) ?? 0) / goalTotal) * 100),
    }));

  const adherenceValues = students
    .map((student) => student.adherence)
    .filter((value): value is number => typeof value === "number");
  const adherence = adherenceValues.length
    ? Math.round(adherenceValues.reduce((sum, value) => sum + value, 0) / adherenceValues.length)
    : 0;

  const messages =
    (messagesRes.data as
      | {
          id: string;
          body: string | null;
          created_at: string;
          conversation_id: string;
          admin_conversations: { student_id: string } | { student_id: string }[] | null;
        }[]
      | null) ?? [];
  const assignments =
    (assignmentsRes.data as
      | { id: string; title: string; started_on: string; user_id: string }[]
      | null) ?? [];

  const nameById = new Map(students.map((student) => [student.id, student.name]));
  const recent = [
    ...messages.map((row) => {
      const relation = Array.isArray(row.admin_conversations)
        ? row.admin_conversations[0]
        : row.admin_conversations;
      const studentId = relation?.student_id ?? null;
      return {
        id: row.id,
        kind: "message" as const,
        title: `پیام ${nameById.get(studentId ?? "") ?? "دانشجو"}`,
        meta: (row.body ?? "پیام پیوست").slice(0, 70),
        at: row.created_at,
        studentId,
        href: studentId ? `/admin/dashboard/chats?student=${studentId}` : null,
      };
    }),
    ...assignments.map((row) => ({
      id: row.id,
      kind: "assignment" as const,
      title: "انتساب برنامه‌ی جدید",
      meta: `${row.title} برای ${nameById.get(row.user_id) ?? "دانشجو"}`,
      at: `${row.started_on}T09:00:00Z`,
      studentId: row.user_id,
      href: `/admin/dashboard/students?q=${encodeURIComponent(
        nameById.get(row.user_id) ?? "",
      )}`,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  return {
    today,
    activityStart: weekAgo,
    students,
    stats: {
      students: students.length,
      newStudents: students.filter((student) => student.joinedAt >= weekAgo).length,
      activePrograms: students.filter((student) => student.activeProgramStatus === "active").length,
      sessionsToday: sessions.filter((row) => row.scheduled_on === today).length,
      doneToday: sessions.filter((row) => row.scheduled_on === today && row.status === "done")
        .length,
      dietPlans: dietPlans.length,
      contents: contentCount.count ?? 0,
      adherence,
    },
    activity,
    recent,
    programs,
    dietPlans: dietPlans.map((plan) => ({
      id: plan.id,
      title: plan.title,
      targetCalories: plan.target_calories,
    })),
    distribution,
    note: (notesRes.data as { body: string }[] | null)?.[0]?.body ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* دانشجویان                                                        */
/* ------------------------------------------------------------------ */

/** فهرست دانشجویان (برای جدول مدیریت). */
export async function getAdminStudents() {
  const supabase = await db();
  const [students, programsRes, dietsRes] = await Promise.all([
    loadStudents(supabase),
    supabase
      .from("programs")
      .select("id, title, level, goal, duration_weeks")
      .order("created_at", { ascending: true }),
    supabase.from("diet_plans").select("id, title, target_calories, kind"),
  ]);
  return {
    students,
    programs:
      (programsRes.data as
        | { id: string; title: string; level: string | null; goal: Goal | null }[]
        | null) ?? [],
    diets:
      (dietsRes.data as
        | { id: string; title: string; target_calories: number | null; kind: string | null }[]
        | null) ?? [],
  };
}

/* ------------------------------------------------------------------ */
/* برنامه‌های تمرینی                                                  */
/* ------------------------------------------------------------------ */

export async function getAdminPrograms(): Promise<AdminProgramCard[]> {
  const supabase = await db();
  const [programsRes, daysRes, exercisesRes, assignedRes] = await Promise.all([
    supabase.from("programs").select("*").order("created_at", { ascending: true }),
    supabase.from("program_days").select("id, program_id").limit(3000),
    supabase.from("program_exercises").select("id, program_day_id").limit(6000),
    supabase.from("user_programs").select("program_id").limit(3000),
  ]);

  const programs = (programsRes.data as ProgramRow[] | null) ?? [];
  const days =
    (daysRes.data as { id: string; program_id: string }[] | null) ?? [];
  const exercises =
    (exercisesRes.data as { id: string; program_day_id: string }[] | null) ?? [];
  const assigned =
    (assignedRes.data as { program_id: string | null }[] | null) ?? [];

  return programs.map((program) => {
    const dayIds = new Set(
      days.filter((day) => day.program_id === program.id).map((day) => day.id),
    );
    return {
      ...program,
      dayCount: dayIds.size,
      exerciseCount: exercises.filter((row) => dayIds.has(row.program_day_id)).length,
      assignedCount: assigned.filter((row) => row.program_id === program.id).length,
      hasCover: Boolean(program.cover_url),
    };
  });
}

/** داده‌ی صفحه‌ی «ساخت و انتساب برنامه». */
export async function getAdminProgramBuilder(): Promise<AdminProgramBuilder> {
  const supabase = await db();
  const [students, programs, coachesRes] = await Promise.all([
    loadStudents(supabase),
    getAdminPrograms(),
    supabase.from("coaches").select("id, full_name, specialty").limit(100),
  ]);

  return {
    students: students.map((student) => ({
      id: student.id,
      name: student.name,
      goal: student.goal,
      avatarUrl: student.avatarUrl,
    })),
    programs,
    coaches:
      (coachesRes.data as { id: string; full_name: string; specialty: string | null }[] | null)?.map(
        (coach) => ({ id: coach.id, name: coach.full_name, specialty: coach.specialty }),
      ) ?? [],
  };
}

/* ------------------------------------------------------------------ */
/* برنامه‌های غذایی                                                   */
/* ------------------------------------------------------------------ */

export async function getAdminNutritionPage(): Promise<AdminNutritionPage> {
  const supabase = await db();
  const [plansRes, students, assignmentsRes] = await Promise.all([
    supabase
      .from("diet_plans")
      .select(
        `id, title, kind, target_calories, nutritionist_name, cover_url,
         diet_days (
           id, day_of_week, target_calories, note,
           diet_meals (
             id, title, meal_time, calories,
             diet_meal_items ( id, name, amount_text, calories, protein_g, carb_g, fat_g )
           )
         )`,
      )
      .order("created_at", { ascending: true }),
    loadStudents(supabase),
    supabase.from("user_diet_plans").select("*").limit(1000),
  ]);

  type RawPlan = {
    id: string;
    title: string;
    kind: string | null;
    target_calories: number | null;
    nutritionist_name: string | null;
    cover_url: string | null;
    diet_days:
      | {
          id: string;
          day_of_week: number;
          target_calories: number;
          note: string | null;
          diet_meals:
            | {
                id: string;
                title: string;
                meal_time: string | null;
                calories: number;
                diet_meal_items:
                  | {
                      id: string;
                      name: string;
                      amount_text: string | null;
                      calories: number;
                      protein_g: number | null;
                      carb_g: number | null;
                      fat_g: number | null;
                    }[]
                  | null;
              }[]
            | null;
        }[]
      | null;
  };

  const assignments = (assignmentsRes.data as UserDietPlanRow[] | null) ?? [];

  const plans = ((plansRes.data as RawPlan[] | null) ?? []).map((plan) => ({
    id: plan.id,
    title: plan.title,
    kind: plan.kind,
    targetCalories: plan.target_calories,
    nutritionist: plan.nutritionist_name,
    coverUrl: plan.cover_url,
    assignedCount: assignments.filter((row) => row.diet_plan_id === plan.id).length,
    days: [...(plan.diet_days ?? [])]
      .sort((a, b) => a.day_of_week - b.day_of_week)
      .map((day) => ({
        id: day.id,
        dayOfWeek: day.day_of_week,
        targetCalories: day.target_calories,
        note: day.note,
        meals: [...(day.diet_meals ?? [])].map((meal) => {
          const items = [...(meal.diet_meal_items ?? [])];
          return {
            id: meal.id,
            title: meal.title,
            time: meal.meal_time,
            calories: meal.calories,
            protein: items.reduce((sum, item) => sum + (item.protein_g ?? 0), 0),
            carb: items.reduce((sum, item) => sum + (item.carb_g ?? 0), 0),
            fat: items.reduce((sum, item) => sum + (item.fat_g ?? 0), 0),
            items: items.map((item) => ({
              id: item.id,
              name: item.name,
              amount: item.amount_text,
              calories: item.calories,
              protein: item.protein_g ?? 0,
              carb: item.carb_g ?? 0,
              fat: item.fat_g ?? 0,
            })),
          };
        }),
      })),
  }));

  return {
    plans,
    students: students.map((student) => ({
      id: student.id,
      name: student.name,
      avatarUrl: student.avatarUrl,
    })),
    assignments: (assignmentsRes.data as UserDietPlanRow[] | null) ?? [],
  };
}

/* ------------------------------------------------------------------ */
/* محتوا                                                              */
/* ------------------------------------------------------------------ */

export async function getAdminContentPage(): Promise<AdminContentPage> {
  const supabase = await db();
  const res = await supabase
    .from("fitness_contents")
    .select(
      "id, slug, title, category, description, content, cover_url, level, is_published, created_at, updated_at, tags, views",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const contents = ((res.data as FitnessContentLike[] | null) ?? []).map((row) => ({
    ...row,
    viewCount: row.views ?? 0,
  }));

  const counts: Record<FitnessCategory | "all", number> = {
    all: contents.length,
    movement: 0,
    injury: 0,
    tip: 0,
    nutrition: 0,
    equipment: 0,
  };
  for (const row of contents) counts[row.category] += 1;

  return { contents, counts };
}

/* ------------------------------------------------------------------ */
/* گفتگوها                                                            */
/* ------------------------------------------------------------------ */

export async function getAdminChatPage(): Promise<AdminChatPage> {
  const supabase = await db();
  const [convRes, students] = await Promise.all([
    supabase
      .from("admin_conversations")
      .select("id, student_id, subject, last_message_at, unread_for_coach")
      .order("last_message_at", { ascending: false })
      .limit(50),
    loadStudents(supabase),
  ]);

  const conversations =
    (convRes.data as
      | {
          id: string;
          student_id: string;
          subject: string | null;
          last_message_at: string;
          unread_for_coach: number;
        }[]
      | null) ?? [];

  if (conversations.length === 0) return { threads: [] };

  const ids = conversations.map((row) => row.id);
  const messagesRes = await supabase
    .from("admin_messages")
    .select(
      "id, conversation_id, body, author_role, created_at, attachment_url, attachment_name, attachment_type",
    )
    .in("conversation_id", ids)
    .order("created_at", { ascending: true })
    .limit(500);
  const messages =
    (messagesRes.data as
      | {
          id: string;
          conversation_id: string;
          body: string | null;
          author_role: string;
          created_at: string;
          attachment_url: string | null;
          attachment_name: string | null;
          attachment_type: string | null;
        }[]
      | null) ?? [];

  const byId = new Map(students.map((student) => [student.id, student]));

  return {
    threads: conversations.map((conversation) => {
      const student = byId.get(conversation.student_id);
      return {
        id: conversation.id,
        studentId: conversation.student_id,
        studentName: student?.name ?? "دانشجو",
        avatarUrl: student?.avatarUrl ?? null,
        goal: student?.goal ?? null,
        programTitle: student?.activeProgramTitle ?? null,
        adherence: student?.adherence ?? null,
        subject: conversation.subject,
        unread: conversation.unread_for_coach,
        lastMessageAt: conversation.last_message_at,
        messages: messages
          .filter((message) => message.conversation_id === conversation.id)
          .map((message) => ({
            id: message.id,
            body: message.body ?? "",
            role: message.author_role === "student" ? ("student" as const) : ("coach" as const),
            authorName:
              message.author_role === "student" ? student?.name ?? "دانشجو" : "شما",
            at: message.created_at,
            attachmentUrl: message.attachment_url,
            attachmentName: message.attachment_name,
            attachmentType: message.attachment_type,
          })),
      };
    }),
  };
}

/* ------------------------------------------------------------------ */
/* گزارش‌ها                                                           */
/* ------------------------------------------------------------------ */

export async function getAdminReportsPage(): Promise<AdminReportsPage> {
  await connection();
  const supabase = await db();
  const [reportsRes, students, sessionsRes] = await Promise.all([
    supabase
      .from("weekly_reports")
      .select("*")
      .order("week_started_on", { ascending: false })
      .limit(60),
    loadStudents(supabase),
    supabase
      .from("workout_sessions")
              .select("user_id, status, scheduled_on, duration_min")
        .gte("scheduled_on", isoDaysAgo(55))
        .limit(6000),
  ]);

  const nameById = new Map(students.map((student) => [student.id, student.name]));
  const reports =
    (reportsRes.data as
      | {
          id: string;
          user_id: string;
          week_no: number;
          week_started_on: string;
          weight_kg: number | null;
          adherence_pct: number | null;
          avg_calories: number | null;
          note: string | null;
          published_at: string | null;
        }[]
      | null) ?? [];
  const sessions =
    (sessionsRes.data as
      | {
          user_id: string;
          status: string;
          scheduled_on: string;
          duration_min: number | null;
        }[]
      | null) ?? [];

  // فعالیت هر دانشجو در ۸ هفته‌ی گذشته — خوانا‌تر از نمودار هفتگی قبلی
  const studentActivity = students
    .map((student) => {
      const rows = sessions.filter((row) => row.user_id === student.id);
      return {
        id: student.id,
        name: student.name,
        minutes: rows.reduce((sum, row) => sum + (row.duration_min ?? 0), 0),
        sessions: rows.filter((row) => row.status === "done").length,
        adherence: student.adherence,
      };
    })
    .filter((row) => row.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 8);

  const adherenceValues = students
    .map((student) => student.adherence)
    .filter((value): value is number => typeof value === "number");

  return {
    reports: reports.map((report) => ({
      id: report.id,
      studentName: nameById.get(report.user_id) ?? "دانشجو",
      weekNo: report.week_no,
      startedOn: report.week_started_on,
      weightKg: report.weight_kg,
      adherence: report.adherence_pct,
      avgCalories: report.avg_calories,
      note: report.note,
      published: Boolean(report.published_at),
    })),
    studentActivity,
    doneSessions: sessions.filter((row) => row.status === "done").length,
    skippedSessions: sessions.filter((row) => row.status === "skipped").length,
    stats: {
      reports: reports.length,
      avgAdherence: adherenceValues.length
        ? Math.round(adherenceValues.reduce((sum, value) => sum + value, 0) / adherenceValues.length)
        : 0,
      totalMinutes: sessions.reduce((sum, row) => sum + (row.duration_min ?? 0), 0),
      published: reports.filter((report) => report.published_at).length,
    },
  };
}

/* ------------------------------------------------------------------ */
/* تنظیمات                                                            */
/* ------------------------------------------------------------------ */

/** جزئیات یک برنامه‌ی تمرینی با روزها و حرکات (صفحه‌ی ویرایش). */
export async function getAdminProgramDetail(
  programId: string,
): Promise<AdminProgramDetail | null> {
  const supabase = await db();
  const { data: program } = await supabase
    .from("programs")
    .select("*")
    .eq("id", programId)
    .maybeSingle();
  if (!program) return null;

  const [daysRes, assignedRes, students] = await Promise.all([
    supabase
      .from("program_days")
      .select("*")
      .eq("program_id", programId)
      .order("week_no", { ascending: true })
      .order("day_of_week", { ascending: true }),
    supabase
      .from("user_programs")
      .select("id", { count: "exact", head: true })
      .eq("program_id", programId),
    loadStudents(supabase),
  ]);

  const rawDays =
    (daysRes.data as
      | {
          id: string;
          week_no: number;
          day_of_week: number;
          label: string;
          focus: string;
          duration_min: number | null;
        }[]
      | null) ?? [];

  const dayIds = rawDays.map((day) => day.id);
  const exercisesRes = dayIds.length
    ? await supabase
        .from("program_exercises")
        .select("id, program_day_id, name, sets, reps, rest_seconds, note")
        .in("program_day_id", dayIds)
        .order("position", { ascending: true })
        .limit(1000)
    : { data: [] };
  const exercises =
    (exercisesRes.data as
      | {
          id: string;
          program_day_id: string;
          name: string;
          sets: number | null;
          reps: string | null;
          rest_seconds: number | null;
          note: string | null;
        }[]
      | null) ?? [];

  return {
    program: program as ProgramRow,
    days: rawDays.map((day) => ({
      id: day.id,
      weekNo: day.week_no,
      dayOfWeek: day.day_of_week,
      label: day.label,
      focus: day.focus,
      durationMin: day.duration_min,
      exercises: exercises
        .filter((row) => row.program_day_id === day.id)
        .map((row) => ({
          id: row.id,
          name: row.name,
          sets: row.sets,
          reps: row.reps,
          restSeconds: row.rest_seconds,
          note: row.note,
        })),
    })),
    assignedCount: assignedRes.count ?? 0,
    students: students.map((student) => ({ id: student.id, name: student.name })),
  };
}

/** اعلان‌های واقعی نوار بالا: پیام‌های خوانده‌نشده و سفارش‌های در انتظار. */
export async function getAdminNotifications(): Promise<{
  items: AdminNotificationItem[];
  unread: number;
}> {
  const supabase = await db();
  const [convRes, firstOrdersRes] = await Promise.all([
    supabase
      .from("admin_conversations")
      .select("id, unread_for_coach")
      .gt("unread_for_coach", 0)
      .order("last_message_at", { ascending: false })
      .limit(50),
    supabase
      .from("orders")
      .select("id, title, code, status, created_at, admin_seen_at")
      .in("status", ["waiting", "active"])
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  // اگر migration 0020 اجرا نشده باشد، بدون ستون admin_seen_at می‌خوانیم.
  const ordersRes = firstOrdersRes.error
    ? await supabase
        .from("orders")
        .select("id, title, code, status, created_at")
        .in("status", ["waiting", "active"])
        .order("created_at", { ascending: false })
        .limit(3)
    : firstOrdersRes;

  const conversations =
    (convRes.data as { id: string; unread_for_coach: number }[] | null) ?? [];
  const unreadIds = conversations.map((row) => row.id);
  const messagesRes = unreadIds.length
    ? await supabase
        .from("admin_messages")
        .select(
          "id, body, created_at, conversation_id, admin_conversations ( student_id )",
        )
        .eq("author_role", "student")
        .in("conversation_id", unreadIds)
        .order("created_at", { ascending: false })
        .limit(5)
    : { data: [] as unknown[] };

  const messages =
    (messagesRes.data as
      | {
          id: string;
          body: string | null;
          created_at: string;
          admin_conversations: { student_id: string } | { student_id: string }[] | null;
        }[]
      | null) ?? [];
  const orders =
    (ordersRes.data as
      | {
          id: string;
          title: string;
          code: string;
          status: string;
          created_at: string;
          admin_seen_at?: string | null;
        }[]
      | null) ?? [];

  // تیکت‌های پشتیبانی باز: اگر جدول‌ها/سیاست‌ها هنوز نباشند، این بخش خالی می‌ماند.
  const supportRes = await supabase
    .from("support_tickets")
    .select("id, code, subject, status, updated_at")
    .in("status", ["open", "pending"])
    .order("updated_at", { ascending: false })
    .limit(3);
  const supportTickets =
    (supportRes.data as
      | {
          id: string;
          code: string;
          subject: string;
          status: string;
          updated_at: string;
        }[]
      | null) ?? [];

  const items: AdminNotificationItem[] = [
    ...messages.map((row) => {
      const relation = Array.isArray(row.admin_conversations)
        ? row.admin_conversations[0]
        : row.admin_conversations;
      return {
        id: `m-${row.id}`,
        kind: "message" as const,
        title: "پیام جدید دانشجو",
        meta: (row.body ?? "فایل پیوست").slice(0, 60),
        href: relation?.student_id
          ? `/admin/dashboard/chats?student=${relation.student_id}`
          : "/admin/dashboard/chats",
        at: row.created_at,
        unread: true,
      };
    }),
    ...orders.map((row) => ({
      id: `o-${row.id}`,
      kind: "order" as const,
      title: row.status === "waiting" ? "سفارش در انتظار تأیید" : "سفارش جدید",
      meta: `${row.title} · ${row.code}`,
      href: "/admin/dashboard/students",
      at: row.created_at,
      unread: row.status === "waiting" && !row.admin_seen_at,
    })),
    ...supportTickets.map((row) => ({
      id: `t-${row.id}`,
      kind: "support" as const,
      title: "تیکت پشتیبانی باز",
      meta: `${row.subject} · ${row.code}`,
      href: `/admin/dashboard/support?ticket=${row.id}`,
      at: row.updated_at,
      unread: true,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return {
    items,
    unread:
      conversations.length +
      orders.filter((row) => row.status === "waiting" && !row.admin_seen_at)
        .length +
      supportTickets.length,
  };
}

/** شمارش و داده‌های صفحه‌ی تنظیمات. */
export async function getAdminSettingsPage(): Promise<AdminSettingsPage | null> {
  const viewer = await getAdminViewer();
  if (!viewer) return null;
  const supabase = await db();

  const [studentsRes, programsRes, dietsRes, contentsRes, ordersRes, notesRes] =
    await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("programs").select("id", { count: "exact", head: true }),
      supabase.from("diet_plans").select("id", { count: "exact", head: true }),
      supabase.from("fitness_contents").select("id", { count: "exact", head: true }),
      supabase.from("orders").select("id", { count: "exact", head: true }),
      supabase
        .from("admin_notes")
        .select("id, body, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  return {
    viewer,
    counts: {
      students: studentsRes.count ?? 0,
      programs: programsRes.count ?? 0,
      diets: dietsRes.count ?? 0,
      contents: contentsRes.count ?? 0,
      orders: ordersRes.count ?? 0,
    },
    notes:
      (notesRes.data as { id: string; body: string; created_at: string }[] | null)?.map(
        (row) => ({ id: row.id, body: row.body, createdAt: row.created_at }),
      ) ?? [],
  };
}

/* ------------------------------------------------------------------ */
/* پشتیبانی — تیکت‌های کاربران                                         */
/* ------------------------------------------------------------------ */

type SupportTicketRowLike = {
  id: string;
  user_id: string;
  code: string;
  subject: string;
  category: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type SupportTicketMessageLike = {
  id: string;
  ticket_id: string;
  author_id: string | null;
  author_role: string;
  body: string;
  created_at: string;
};

/**
 * همه‌ی تیکت‌های پشتیبانی کاربران با پیام‌ها و نام کاربر.
 * اگر جدول‌ها هنوز ساخته نشده باشند، فهرست خالی برمی‌گردد تا پنل خطا ندهد.
 */
export async function getAdminSupportPage(): Promise<AdminSupportPage> {
  // مثل getAdminOverview: مسیر request-time است و بدون این خط خطای prerender می‌دهد.
  await connection();
  const supabase = await db();

  const ticketsRes = await supabase
    .from("support_tickets")
    .select("id, user_id, code, subject, category, status, created_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (ticketsRes.error) return { tickets: [], stats: { total: 0, open: 0, pending: 0, closed: 0 } };

  const tickets = (ticketsRes.data as SupportTicketRowLike[] | null) ?? [];
  if (tickets.length === 0) {
    return { tickets: [], stats: { total: 0, open: 0, pending: 0, closed: 0 } };
  }

  const ticketIds = tickets.map((t) => t.id);
  const userIds = [...new Set(tickets.map((t) => t.user_id))];

  const [messagesRes, profilesRes] = await Promise.all([
    supabase
      .from("support_ticket_messages")
      .select("id, ticket_id, author_id, author_role, body, created_at")
      .in("ticket_id", ticketIds)
      .order("created_at", { ascending: true })
      .limit(2000),
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", userIds),
  ]);

  const messages = (messagesRes.data as SupportTicketMessageLike[] | null) ?? [];
  const profiles = new Map(
    ((profilesRes.data as { id: string; full_name: string | null; avatar_url: string | null }[] | null) ?? []).map(
      (p) => [p.id, p],
    ),
  );

  const byTicket = new Map<string, SupportTicketMessageLike[]>();
  for (const message of messages) {
    const list = byTicket.get(message.ticket_id) ?? [];
    list.push(message);
    byTicket.set(message.ticket_id, list);
  }

  const mapped: AdminSupportTicket[] = tickets.map((ticket) => {
    const profile = profiles.get(ticket.user_id);
    const list = byTicket.get(ticket.id) ?? [];
    const last = list[list.length - 1];
    // خوانده‌نشده برای پشتیبانی: پیام‌های کاربر بعد از آخرین پاسخ پشتیبانی.
    let unread = 0;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].author_role === "support") break;
      unread += 1;
    }
    return {
      id: ticket.id,
      code: ticket.code,
      subject: ticket.subject,
      category: ticket.category,
      status: (ticket.status === "pending" || ticket.status === "closed"
        ? ticket.status
        : "open") as AdminSupportTicket["status"],
      userId: ticket.user_id,
      userName: profile?.full_name?.trim() || "کاربر",
      userAvatarUrl: profile?.avatar_url ?? null,
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
      lastMessageAt: last?.created_at ?? null,
      unread,
      messageCount: list.length,
      messages: list.map((message) => ({
        id: message.id,
        body: message.body,
        role: message.author_role === "support" ? ("support" as const) : ("user" as const),
        authorName:
          message.author_role === "support"
            ? "پشتیبانی"
            : profile?.full_name?.trim() || "کاربر",
        at: message.created_at,
      })),
    };
  });

  return {
    tickets: mapped,
    stats: {
      total: mapped.length,
      open: mapped.filter((t) => t.status === "open").length,
      pending: mapped.filter((t) => t.status === "pending").length,
      closed: mapped.filter((t) => t.status === "closed").length,
    },
  };
}

