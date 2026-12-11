import { cookies } from "next/headers";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@/src/utils/supabase/server";
import type { AdminRole } from "./queries";

/** ادمین و مربی هر دو به پنل مدیریت دسترسی دارند و فرقی بینشان نیست. */
export function isStaffRole(role: AdminRole | null | undefined) {
  return role === "admin" || role === "coach";
}

/** کوکی قفل پنل مدیریت؛ فقط با رمز درست پر می‌شود. */
const GATE_COOKIE = "fitpro_admin_gate";
const GATE_TTL_SECONDS = 60 * 60 * 8;

/** رمز پیش‌فرض پنل؛ با متغیر محیطی ADMIN_PASSWORD هم قابل تغییر است. */
export function adminGatePassword() {
  return process.env.ADMIN_PASSWORD ?? "1379";
}

/** هش رمز پنل؛ در جدول admin_gate ذخیره می‌شود. */
export function hashGatePassword(password: string) {
  return createHash("sha256").update(`fitpro-gate:${password}`).digest("hex");
}

/** هش فعلی: مقدار دیتابیس یا مقدار پیش‌فرض محیط. */
async function currentGateHash() {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("admin_gate")
      .select("password_hash")
      .eq("id", 1)
      .maybeSingle();
    if (data?.password_hash) return data.password_hash as string;
  } catch {
    // اگر جدول 0018 اجرا نشده باشد، رمز پیش‌فرض استفاده می‌شود.
  }
  return hashGatePassword(adminGatePassword());
}

async function gateToken(userId: string) {
  const secret = process.env.ADMIN_GATE_SECRET ?? "fitpro-admin-console";
  const gate = await currentGateHash();
  return createHmac("sha256", secret)
    .update(`${userId}:${gate}`)
    .digest("hex");
}

/** آیا رمز واردشده با رمز فعلی پنل یکی است؟ */
export async function verifyGatePassword(password: string) {
  const expected = await currentGateHash();
  const given = hashGatePassword((password ?? "").trim());
  if (given.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  } catch {
    return false;
  }
}

/** ذخیره‌ی رمز تازه‌ی پنل (فقط برای ادمین/مربی قفل‌بازشده). */
export async function saveGatePassword(password: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("admin_gate").upsert(
    {
      id: 1,
      password_hash: hashGatePassword(password),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  return !error;
}

/** آیا این کاربر رمز پنل را در این نشست وارد کرده است؟ */
export async function isAdminUnlocked(userId: string) {
  const jar = await cookies();
  const value = jar.get(GATE_COOKIE)?.value ?? "";
  const expected = await gateToken(userId);
  if (value.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
  } catch {
    return false;
  }
}

/** باز کردن قفل پنل برای این کاربر (۸ ساعت). */
export async function unlockAdminGate(userId: string) {
  const jar = await cookies();
  jar.set(GATE_COOKIE, await gateToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: GATE_TTL_SECONDS,
  });
}

/** بستن قفل پنل (خروج از پنل ادمین). */
export async function lockAdminGate() {
  const jar = await cookies();
  jar.delete({ name: GATE_COOKIE, path: "/admin" });
}
