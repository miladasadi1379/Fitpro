"use client";

/** ذخیره و بازیابی موقت پاسخ‌های پرسشنامه تا تکمیل ورود. */

import { createClient } from "@/src/utils/supabase/client";
import {
  completeOnboarding,
  type OnboardingInput,
} from "@/src/lib/dashboard/actions";

export const QUIZ_STORAGE_KEY = "fitpro-quiz-answers";

/** ذخیره‌ی پاسخ‌ها پیش از ورود/ثبت‌نام. */
export function stashOnboarding(input: OnboardingInput) {
  try {
    window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(input));
  } catch {
    // localStorage ممکن است در دسترس نباشد
  }
}

/** خواندن پاسخ‌های ذخیره‌شده. */
export function readStashedOnboarding(): OnboardingInput | null {
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingInput;
  } catch {
    return null;
  }
}

/** پاک‌کردن پاسخ‌های موقت. */
export function clearStashedOnboarding() {
  try {
    window.localStorage.removeItem(QUIZ_STORAGE_KEY);
  } catch {
    // نادیده گرفتن
  }
}

/**
 * اگر پاسخ‌های پرسشنامه در انتظار باشند و کاربر وارد شده باشد، ذخیره می‌شوند.
 */
export async function flushPendingOnboarding(): Promise<boolean> {
  const pending = readStashedOnboarding();
  if (!pending) return false;

  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    const result = await completeOnboarding(pending);
    if (result.ok) {
      clearStashedOnboarding();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
