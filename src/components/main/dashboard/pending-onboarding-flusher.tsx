"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { flushPendingOnboarding } from "@/app/quiz/onboarding-storage";

/** ذخیره‌ی پاسخ‌های پرسشنامه‌ی ذخیره‌شده پس از ورود/ثبت‌نام */
export function PendingOnboardingFlusher() {
  const router = useRouter();

  useEffect(() => {
    void flushPendingOnboarding().then((flushed) => {
      if (flushed) router.refresh();
    });
  }, [router]);

  return null;
}
