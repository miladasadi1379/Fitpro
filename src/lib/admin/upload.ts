/** آپلود واقعی تصویر/فایل از مرورگر به Supabase Storage. */
import { createClient } from "@/src/utils/supabase/client";

const MEDIA_BUCKET = "admin-media";
const CHAT_BUCKET = "chat-files";

function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const ext =
    dot > -1 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
  const random = Math.random().toString(36).slice(2, 9);
  return `${Date.now().toString(36)}-${random}.${ext || "bin"}`;
}

export type UploadResult =
  | { ok: true; url: string; name: string; type: string }
  | { ok: false; error: string };

/** آپلود تصویر پنل (برنامه، رژیم، مطلب). */
export async function uploadAdminImage(file: File, folder = "covers"): Promise<UploadResult> {
  if (!file) return { ok: false, error: "فایلی انتخاب نشده است." };
  if (!file.type.startsWith("image/")) return { ok: false, error: "فقط تصویر مجاز است." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "حجم تصویر باید کمتر از ۵ مگابایت باشد." };

  const supabase = createClient();
  const path = `${folder}/${safeName(file.name)}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) return { ok: false, error: `آپلود تصویر انجام نشد: ${error.message}` };

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl, name: file.name, type: file.type };
}

/** آپلود فایل یا عکس گفتگو؛ فایل داخل پوشه‌ی خود کاربر ذخیره می‌شود. */
export async function uploadChatFile(
  file: File,
  userId: string,
  folder = "chat",
): Promise<UploadResult> {
  if (!file) return { ok: false, error: "فایلی انتخاب نشده است." };
  if (file.size > 10 * 1024 * 1024) return { ok: false, error: "حجم فایل باید کمتر از ۱۰ مگابایت باشد." };

  const supabase = createClient();
  const path = `${userId}/${folder}/${safeName(file.name)}`;
  const { error } = await supabase.storage.from(CHAT_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || "application/octet-stream",
  });
  if (error) return { ok: false, error: `آپلود فایل انجام نشد: ${error.message}` };

  const { data } = supabase.storage.from(CHAT_BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl, name: file.name, type: file.type };
}
