// انواع مشترک لایه‌ی داده‌ی داشبورد (مطابق اسکیمای supabase/migrations/0001_init.sql)

export type Goal = "lose" | "muscle" | "fit" | "health";
export type ActivityLevel = "low" | "medium" | "high" | "athlete";
export type Gender = "male" | "female";

export type ProfileRole = "user" | "coach" | "admin";

export type ProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  birth_date: string | null;
  city: string | null;
  gender: Gender | null;
  bio: string | null;
  avatar_url: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  target_weight_kg: number | null;
  goal: Goal | null;
  activity_level: ActivityLevel | null;
  weekly_days: number | null;
  onboarded: boolean;
  created_at: string;
  role?: ProfileRole;
};

export type InAppNotificationRow = {
  id: string;
  user_id: string;
  kind:
    | "info"
    | "workout"
    | "nutrition"
    | "progress"
    | "weekly_report"
    | "order"
    | "support"
    | "program";
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

export type SupportTicketCategory = "تمرین" | "تغذیه" | "پرداخت" | "حساب";
export type SupportTicketStatus = "open" | "pending" | "closed";

export type SupportTicketRow = {
  id: string;
  user_id: string;
  code: string;
  subject: string;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  created_at: string;
  updated_at: string;
};

export type SupportTicketMessageRow = {
  id: string;
  ticket_id: string;
  author_id: string | null;
  author_role: "user" | "support";
  body: string;
  created_at: string;
};

export type SavedPlanRow = {
  id: string;
  user_id: string;
  title: string;
  focus: string | null;
  items: { name: string; sets: number; reps: string; restSeconds: number }[];
  created_at: string;
  updated_at: string;
};

export type ProgressPhotoRow = {
  id: string;
  user_id: string;
  photo_url: string;
  storage_path: string;
  taken_on: string;
  note: string | null;
  created_at: string;
};

export type NotificationRow = {
  user_id: string;
  workout_reminder: boolean;
  nutrition_reminder: boolean;
  weekly_report: boolean;
  sms: boolean;
  reminder_hour: number;
};

export type Viewer = {
  id: string;
  email: string | null;
  profile: ProfileRow | null;
};

export type CoachRow = {
  id: string;
  full_name: string;
  age: number | null;
  specialty: string | null;
  field_of_study: string | null;
  bio: string | null;
  avatar_url: string | null;
  is_active: boolean;
};

export type ProgramRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coach_id: string | null;
  coach_name: string | null;
  goal: Goal | null;
  level: "beginner" | "intermediate" | "advanced" | null;
  duration_weeks: number | null;
  sessions_count: number | null;
  price_toman: number;
  cover_url: string | null;
  is_published: boolean;
};

export type UserProgramRow = {
  id: string;
  program_id: string | null;
  title: string;
  coach_name: string | null;
  goal: string | null;
  status: "active" | "completed" | "cancelled";
  started_on: string;
  ends_on: string | null;
  adherence_pct: number | null;
  result_note: string | null;
  coach_note: string | null;
  coach_note_at: string | null;
};

export type ProgramDayRow = {
  id: string;
  program_id: string;
  week_no: number;
  day_of_week: number;
  label: string;
  focus: string;
  duration_min: number | null;
  est_calories: number | null;
  is_rest: boolean;
};

export type ProgramExerciseRow = {
  id: string;
  program_day_id: string;
  position: number;
  name: string;
  sets: number | null;
  reps: string | null;
  rest_seconds: number | null;
  note: string | null;
  /** doctype ستون در migration 0014 اضافه می‌شود؛ برای ردیف‌های قدیمی خالی است */
  exercise_type?: string | null;
};

export type WorkoutSessionRow = {
  id: string;
  user_id: string;
  user_program_id: string | null;
  program_day_id: string | null;
  scheduled_on: string;
  started_at: string | null;
  finished_at: string | null;
  duration_min: number | null;
  calories_burned: number | null;
  status: "planned" | "in_progress" | "done" | "skipped";
  note: string | null;
};

export type ExerciseLogRow = {
  id: string;
  session_id: string;
  user_id: string;
  program_exercise_id: string | null;
  exercise_name: string;
  set_no: number;
  reps: number | null;
  weight_kg: number | null;
  is_done: boolean;
  done_at: string;
};

export type BodyMeasurementRow = {
  id: string;
  user_id: string;
  measured_on: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  hip_cm: number | null;
  note: string | null;
};

export type PersonalRecordRow = {
  id: string;
  user_id: string;
  exercise_name: string;
  value: number;
  unit: "kg" | "reps" | "sec";
  previous_value: number | null;
  achieved_on: string;
};

export type WeeklyReportRow = {
  id: string;
  user_id: string;
  user_program_id: string | null;
  week_no: number;
  week_started_on: string;
  weight_kg: number | null;
  adherence_pct: number | null;
  avg_calories: number | null;
  note: string | null;
  published_at: string | null;
};

export type DietPlanRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  nutritionist_name: string | null;
  kind: "cut" | "bulk" | "maintain" | null;
  target_calories: number | null;
  protein_pct: number | null;
  carb_pct: number | null;
  fat_pct: number | null;
};

export type UserDietPlanRow = {
  id: string;
  user_id: string;
  diet_plan_id: string;
  title: string;
  started_on: string;
  is_active: boolean;
  created_at: string;
};

export type DietMealItemRow = {
  id: string;
  meal_id: string;
  position: number;
  name: string;
  amount_text: string | null;
  calories: number;
};

export type DietMealRow = {
  id: string;
  diet_day_id: string;
  position: number;
  title: string;
  meal_time: string | null;
  calories: number;
  macro_primary: "protein" | "carb" | "fat" | null;
  items: DietMealItemRow[];
};

export type DietDayRow = {
  id: string;
  diet_plan_id: string;
  day_of_week: number;
  target_calories: number;
  note: string | null;
  meals: DietMealRow[];
};

export type MealLogRow = {
  id: string;
  user_id: string;
  logged_on: string;
  diet_meal_id: string | null;
  diet_item_id: string | null;
  item_name: string;
  calories: number;
  is_done: boolean;
  done_at: string;
};

export type WaterLogRow = {
  id: string;
  user_id: string;
  logged_on: string;
  glasses: number;
  target_glasses: number;
};

export type OrderRow = {
  id: string;
  user_id: string;
  code: string;
  kind: "course" | "supplement" | "service";
  title: string;
  payment_method: string | null;
  price_toman: number;
  status: "active" | "waiting" | "done" | "cancelled";
  note: string | null;
  tracking_code: string | null;
  placed_on: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  program_id: string | null;
  title: string;
  quantity: number;
  unit_price_toman: number;
};

export type DailyActivityRow = {
  user_id: string;
  day: string;
  burned_calories: number;
  workout_minutes: number;
  consumed_calories: number;
  water_glasses: number;
  water_target: number;
};

export type FitnessCategory = "movement" | "injury" | "tip" | "nutrition" | "equipment";

export type FitnessContentRow = {
  id: string;
  slug: string;
  title: string;
  category: FitnessCategory;
  description: string | null;
  cover_url: string | null;
  content: string | null;
  level: "beginner" | "intermediate" | "advanced" | null;
  tags: string[];
  is_published: boolean;
  created_at: string;
  updated_at: string;
};
