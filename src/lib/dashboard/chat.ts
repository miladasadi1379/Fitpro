"use server";

/** گفتگوی دانشجو با مربی/ادمین از داشبورد کاربر. */
import { revalidatePath } from "next/cache";
import { createClient } from "@/src/utils/supabase/server";

export type StudentChatMessage = {
  id: string;
  body: string;
  role: "coach" | "student";
  at: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
};

export type StudentChat = {
  conversationId: string | null;
  subject: string | null;
  coachName: string;
  messages: StudentChatMessage[];
  /** آخرین زمانی که دانشجو پیام‌های مربی را دیده است (ذخیره در دیتابیس). */
  studentReadAt: string | null;
};

type Result = { ok: true } | { ok: false; error: string };

/** اعلان تازه‌ی پیام مربی برای زنگ اعلان داشبورد دانشجو. */
export type ChatNotificationItem = {
  id: string;
  kind: "message";
  title: string;
  body: string | null;
  link: string;
  created_at: string;
  read_at: string | null;
};

/** پیام‌های تازه‌ی مربی برای دانشجو (برای اعلان‌ها). */
export async function getStudentChatNotifications(
  limit = 5,
): Promise<ChatNotificationItem[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: conversation, error: conversationError } = await supabase
    .from("admin_conversations")
    .select("id, student_read_at")
    .eq("student_id", user.id)
    .maybeSingle();

  let conversationId = (conversation?.id as string | undefined) ?? null;
  let studentReadAt =
    (conversation?.student_read_at as string | null | undefined) ?? null;

  // اگر migration 0020 اجرا نشده باشد، بدون این ستون ادامه می‌دهیم.
  if (conversationError) {
    const { data: fallback } = await supabase
      .from("admin_conversations")
      .select("id")
      .eq("student_id", user.id)
      .maybeSingle();
    conversationId = (fallback?.id as string | undefined) ?? null;
    studentReadAt = null;
  }
  if (!conversationId) return [];

  const { data: messages } = await supabase
    .from("admin_messages")
    .select("id, body, created_at, attachment_url")
    .eq("conversation_id", conversationId)
    .eq("author_role", "coach")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (
    (messages as
      | { id: string; body: string | null; created_at: string; attachment_url: string | null }[]
      | null) ?? []
  )
    .filter((row) => !studentReadAt || row.created_at > studentReadAt)
    .map((row) => ({
      id: `chat-${row.id}`,
      kind: "message" as const,
      title: "پیام جدید از مربی",
      body: (row.body ?? (row.attachment_url ? "فایل پیوست" : "")).slice(0, 60) || null,
      link: "/dashboard/messages",
      created_at: row.created_at,
      read_at: null,
    }));
}

function cleanUrl(value: unknown) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) return null;
  return text.slice(0, 900);
}

/** خواندن گفتگوی دانشجو با مربی. */
export async function getStudentChat(): Promise<StudentChat | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: conversation, error: conversationError } = await supabase
    .from("admin_conversations")
    .select("id, subject, student_read_at")
    .eq("student_id", user.id)
    .maybeSingle();

  // اگر migration 0020 اجرا نشده باشد، بدون ستون student_read_at می‌خوانیم.
  const conversationRow = conversationError
    ? (
        await supabase
          .from("admin_conversations")
          .select("id, subject")
          .eq("student_id", user.id)
          .maybeSingle()
      ).data
    : conversation;

  if (!conversationRow) {
    return {
      conversationId: null,
      subject: null,
      coachName: "مربی باشگاه",
      messages: [],
      studentReadAt: null,
    };
  }
  const studentReadAt =
    ((conversationRow as { student_read_at?: string | null }).student_read_at) ??
    null;

  const { data: messages } = await supabase
    .from("admin_messages")
    .select("id, body, author_role, created_at, attachment_url, attachment_name, attachment_type")
    .eq("conversation_id", conversationRow.id)
    .order("created_at", { ascending: true })
    .limit(300);

  const { data: coach } = await supabase
    .from("coaches")
    .select("full_name")
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return {
    conversationId: conversationRow.id as string,
    subject: (conversationRow.subject as string | null) ?? null,
    coachName: (coach?.full_name as string | undefined) ?? "مربی باشگاه",
    studentReadAt,
    messages:
      (messages as
        | {
            id: string;
            body: string | null;
            author_role: string;
            created_at: string;
            attachment_url: string | null;
            attachment_name: string | null;
            attachment_type: string | null;
          }[]
        | null)?.map((row) => ({
        id: row.id,
        body: row.body ?? "",
        role: row.author_role === "coach" ? ("coach" as const) : ("student" as const),
        at: row.created_at,
        attachmentUrl: row.attachment_url,
        attachmentName: row.attachment_name,
        attachmentType: row.attachment_type,
      })) ?? [],
  };
}

/** ثبت خوانده‌شدن پیام‌های مربی در دیتابیس تا اعلان آن‌ها پنهان شود. */
export async function markStudentChatRead(): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ابتدا وارد حساب کاربری شوید." };

  const { error } = await supabase
    .from("admin_conversations")
    .update({ student_read_at: new Date().toISOString() })
    .eq("student_id", user.id);
  if (error) return { ok: false, error: "ثبت خوانده‌شدن پیام انجام نشد." };

  revalidatePath("/dashboard/messages");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** ارسال پیام (و اختیاری فایل) از دانشجو به مربی. */
export async function sendStudentMessage(
  body: string,
  attachment?: { url: string; name: string; type: string },
): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ابتدا وارد حساب شوید." };

  const text = body.trim();
  const fileUrl = cleanUrl(attachment?.url);
  if (!text && !fileUrl) return { ok: false, error: "متن پیام خالی است." };
  if (text.length > 2000) return { ok: false, error: "پیام طولانی‌تر از حد مجاز است." };

  let conversationId: string;
  const { data: existing } = await supabase
    .from("admin_conversations")
    .select("id")
    .eq("student_id", user.id)
    .maybeSingle();

  if (existing?.id) {
    conversationId = existing.id as string;
  } else {
    const { data: created, error } = await supabase
      .from("admin_conversations")
      .insert({ student_id: user.id, subject: "گفتگو با مربی" })
      .select("id")
      .single();
    if (error || !created) return { ok: false, error: "ساخت گفتگو انجام نشد." };
    conversationId = created.id as string;
  }

  const { error } = await supabase.from("admin_messages").insert({
    conversation_id: conversationId,
    author_id: user.id,
    author_role: "student",
    body: text,
    attachment_url: fileUrl,
    attachment_name: fileUrl ? (attachment?.name ?? "فایل").slice(0, 120) : null,
    attachment_type: fileUrl ? (attachment?.type ?? "").slice(0, 80) : null,
  });
  if (error) return { ok: false, error: "ارسال پیام انجام نشد." };

  const { data: current } = await supabase
    .from("admin_conversations")
    .select("unread_for_coach")
    .eq("id", conversationId)
    .maybeSingle();

  await supabase
    .from("admin_conversations")
    .update({
      last_message_at: new Date().toISOString(),
      unread_for_coach: ((current?.unread_for_coach as number | undefined) ?? 0) + 1,
    })
    .eq("id", conversationId);

  revalidatePath("/dashboard/messages");
  revalidatePath("/admin/dashboard/chats");
  return { ok: true };
}
