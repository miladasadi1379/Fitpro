/** صفحه ثبت‌نام. */
import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "ساخت حساب کاربری",
  description: "ساخت حساب کاربری در فیت‌پرو و شروع برنامه‌ی تمرینی و تغذیه.",
  // صفحه‌ی ثبت‌نام ارزش جستجو ندارد.
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link
            href="/"
            className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[var(--dash-chip-bg)] mb-4 ring-1 ring-[var(--line)]"
          >
            <span className="text-2xl font-extrabold tracking-tight text-[var(--dash-chip-ink)]">
              FitPro
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">
            ساخت حساب کاربری
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            چند قدم تا شروع برنامه‌ی اختصاصی شما.
          </p>
        </div>

        <div className="bg-background border shadow-sm rounded-xl p-6">
          <RegisterForm />
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          قبلاً حساب ساخته‌اید؟{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--hero-accent)] hover:underline"
          >
            وارد شوید
          </Link>
        </p>
      </div>
    </div>
  );
}
