"use client";

/** فرم ثبت‌نام: اعتبارسنجی ورودی و ساخت حساب. */

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, CircleCheck, Eye, EyeOff, LoaderCircle, X } from "lucide-react";

import { createClient } from "@/src/utils/supabase/client";
import { passwordChecks, registerSchema } from "@/lib/validations/auth";
import { flushPendingOnboarding } from "@/app/quiz/onboarding-storage";
import { OtpInput } from "@/components/ui/otp-input";

const inputClass =
  "block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";

const OTP_LENGTH = 8;
const RESEND_SECONDS = 60;

type Errors = {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: string;
};

type Stage = "form" | "otp";

/** نگاشت نام فیلدهای اسکیما به کلیدهای خطای این فرم */
const SCHEMA_FIELDS: Record<string, keyof Errors> = {
  name: "name",
  email: "email",
  password: "password",
  confirmPassword: "confirm",
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

export function RegisterForm() {
  const router = useRouter();

  const [stage, setStage] = useState<Stage>("form");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [isCoach, setIsCoach] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // مرحله‌ی OTP
  const [otp, setOtp] = useState("");
  const [otpType, setOtpType] = useState<"signup" | "email">("signup");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const normalizedEmail = email.trim().toLowerCase();

  // شمارش معکوس «ارسال مجدد کد»
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  function validate() {
    const result = registerSchema.safeParse({
      name,
      email,
      password,
      confirmPassword: confirm,
    });

    const next: Errors = {};

    // خطاهای اسکیما را به فیلدهای فرم نگاشت می‌کنیم (اولین خطای هر فیلد)
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = SCHEMA_FIELDS[String(issue.path[0])];
        if (key && !next[key]) next[key] = issue.message;
      }
    }

    // پذیرش قوانین بخشی از اسکیما نیست و جدا بررسی می‌شود
    if (!terms) {
      next.terms = "برای ادامه باید قوانین را بپذیرید.";
    }

    return { errors: next, data: result.success ? result.data : null };
  }

  /** پس از تأیید موفق: ذخیره‌ی پرسشنامه + بررسی onboarded + ورود */
  async function completeAfterAuth(userId: string | undefined) {
    const supabase = createClient();
    const flushed = await flushPendingOnboarding();
    let onboarded = flushed;
    let role: string | null = null;
    if (userId && (!onboarded || !flushed)) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("onboarded, role")
        .eq("id", userId)
        .maybeSingle();
      onboarded = onboarded || Boolean(prof?.onboarded);
      role = (prof?.role as string | null) ?? null;
    }

    // ادمین/مربی بدون پرسشنامه مستقیم به پروفایل داشبورد می‌رود.
    const isStaff = role === "admin" || role === "coach";
    router.push(
      isStaff ? "/admin/dashboard" : onboarded ? "/dashboard" : "/quiz",
    );
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const { errors: nextErrors, data } = validate();
    setErrors(nextErrors);
    if (!data || Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.name,
            role: isCoach ? "coach" : "user",
          },
          emailRedirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/auth/callback?next=/dashboard`
              : undefined,
        },
      });

      if (error) {
        setErrors({ email: error.message });
        toast.error(error.message);
        return;
      }

      // اگر پروژه تأیید ایمیل غیرفعال باشد (session برمی‌گردد) و کدی نیامد،
      // برای رعایت OTP یک کد جداگانه درخواست می‌کنیم.
      if (authData.session) {
        try {
          await supabase.auth.signOut();
        } catch {
          // نادیده گرفتن
        }
        await supabase.auth.signInWithOtp({
          email: data.email,

          options: { shouldCreateUser: false },
        });
        setOtpType("email");
      } else {
        setOtpType("signup");
      }

      setOtp("");
      setOtpError(null);
      setStage("otp");
      setCooldown(RESEND_SECONDS);
      toast.success("کد ۶‌رقمی به ایمیل شما فرستاده شد.");
    } catch {
      toast.error("ساخت حساب انجام نشد. دوباره تلاش کنید.");
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyOtp(code: string) {
    if (verifying) return;
    setVerifying(true);
    setOtpError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: code,
        type: "signup",
      });

      if (error) {
        setOtpError(error.message || "کد نامعتبر است. دوباره تلاش کن.");
        setOtp("");
        return;
      }

      toast.success("ایمیل تأیید شد.");
      await completeAfterAuth(data.user?.id);
    } catch {
      setOtpError("تأیید کد انجام نشد. دوباره تلاش کن.");
      setOtp("");
    } finally {
      setVerifying(false);
    }
  }

  async function resendCode() {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const supabase = createClient();
      let error: { message?: string } | null = null;
      if (otpType === "email") {
        const res = await supabase.auth.signInWithOtp({
          email: normalizedEmail,
          options: { shouldCreateUser: false },
        });
        error = res.error;
      } else {
        const res = await supabase.auth.resend({
          type: "signup",
          email: normalizedEmail,
          options: {
            emailRedirectTo:
              typeof window !== "undefined"
                ? `${window.location.origin}/auth/callback?next=/dashboard`
                : undefined,
          },
        });
        error = res.error;
      }
      if (error) {
        toast.error(error.message || "ارسال مجدد کد انجام نشد.");
      } else {
        toast.success("کد دوباره ارسال شد.");
        setOtp("");
        setOtpError(null);
        setCooldown(RESEND_SECONDS);
      }
    } catch {
      toast.error("ارسال مجدد کد انجام نشد.");
    } finally {
      setResending(false);
    }
  }

  async function handleGoogleSignUp() {
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/auth/callback?next=/dashboard`
              : undefined,
        },
      });

      if (error) {
        toast.error("ثبت‌نام با گوگل انجام نشد.");
        setGoogleLoading(false);
      }
    } catch {
      toast.error("ثبت‌نام با گوگل انجام نشد.");
      setGoogleLoading(false);
    }
  }

  if (stage === "otp") {
    return (
      <div className="space-y-5 py-2 text-center">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[var(--dash-chip-bg)]">
          <CircleCheck className="size-7 text-[var(--hero-accent)]" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            کد تأیید را وارد کن
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed mt-1">
            کد ۶‌رقمی به{" "}
            <span dir="ltr" className="font-medium text-foreground Inter">
              {normalizedEmail}
            </span>{" "}
            ارسال شد.
          </p>
        </div>

        <OtpInput
          length={OTP_LENGTH}
          value={otp}
          onChange={setOtp}
          onComplete={(code) => verifyOtp(code)}
          disabled={verifying}
          error={Boolean(otpError)}
        />

        {otpError && <p className="text-xs text-destructive">{otpError}</p>}

        <button
          type="button"
          onClick={() => verifyOtp(otp)}
          disabled={verifying || otp.length < OTP_LENGTH}
          className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-60 disabled:pointer-events-none"
        >
          {verifying && <LoaderCircle className="size-4 animate-spin" />}
          {verifying ? "در حال تأیید…" : "تأیید کد"}
        </button>

        <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => {
              setStage("form");
              setOtp("");
              setOtpError(null);
            }}
            className="hover:underline"
          >
            ویرایش اطلاعات
          </button>
          <span className="h-3 w-px bg-[var(--line)]" />
          <button
            type="button"
            onClick={resendCode}
            disabled={cooldown > 0 || resending}
            className="hover:underline disabled:opacity-50 disabled:no-underline"
          >
            {resending
              ? "در حال ارسال…"
              : cooldown > 0
                ? `ارسال مجدد (${cooldown.toLocaleString("fa-IR")})`
                : "ارسال مجدد کد"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      <div className="space-y-1.5">
        <label htmlFor="name" className="text-sm font-medium text-foreground">
          نام و نام خانوادگی
        </label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="مثلاً میلاد اسدی"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
          aria-invalid={Boolean(errors.name)}
        />
        <FieldError message={errors.name} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          ایمیل
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder="example@mail.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={`${inputClass} text-left Inter`}
          aria-invalid={Boolean(errors.email)}
        />
        <FieldError message={errors.email} />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="text-sm font-medium text-foreground"
        >
          رمز عبور
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            dir="ltr"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`${inputClass} pl-10 text-left Inter`}
            aria-invalid={Boolean(errors.password)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            className="absolute inset-y-0 left-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs max-sm:grid max-sm:grid-cols-2">
          {passwordChecks.map((rule) => {
            const isPassed = rule.schema.safeParse(password).success;
            return (
              <li
                key={rule.id}
                className={`flex items-center gap-1 transition-colors ${
                  isPassed
                    ? "text-[var(--hero-accent)]"
                    : "text-muted-foreground"
                }`}
              >
                {isPassed ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <X className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{rule.label}</span>
              </li>
            );
          })}
        </ul>
        <FieldError message={errors.password} />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="confirm"
          className="text-sm font-medium text-foreground"
        >
          تکرار رمز عبور
        </label>
        <div className="relative">
          <input
            id="confirm"
            name="confirm"
            type={showConfirm ? "text" : "password"}
            dir="ltr"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className={`${inputClass} pl-10 text-left`}
            aria-invalid={Boolean(errors.confirm)}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((value) => !value)}
            aria-label={showConfirm ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            className="absolute inset-y-0 left-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            {showConfirm ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
        <FieldError message={errors.confirm} />
      </div>

      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            name="coach"
            checked={isCoach}
            onChange={(event) => setIsCoach(event.target.checked)}
            className="mt-0.5 size-4 accent-[var(--hero-accent)]"
          />
          <span>
            من مربی هستم
            <span className="block text-xs text-muted-foreground">
              با این حساب می‌توانی در بخش مربیان دوره منتشر کنی. با ثبت‌نام گوگل
              این نقش فعلاً اعمال نمی‌شود و باید از پنل ادمین تغییر کند.
            </span>
          </span>
        </label>
      </div>

      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            name="terms"
            checked={terms}
            onChange={(event) => setTerms(event.target.checked)}
            className="mt-0.5 size-4 accent-[var(--hero-accent)]"
            aria-invalid={Boolean(errors.terms)}
          />
          <span>
            <Link
              href="/terms"
              className="text-[var(--hero-accent)] hover:underline"
            >
              قوانین و مقررات
            </Link>{" "}
            فیت‌پرو را می‌پذیرم.
          </span>
        </label>
        <FieldError message={errors.terms} />
      </div>

      <button
        type="submit"
        disabled={submitting || googleLoading}
        className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-60 disabled:pointer-events-none"
      >
        {submitting && <LoaderCircle className="size-4 animate-spin" />}
        {submitting ? "در حال ساخت حساب…" : "ایجاد حساب"}
      </button>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-[var(--line)]" />
        یا
        <span className="h-px flex-1 bg-[var(--line)]" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignUp}
        disabled={submitting || googleLoading}
        className="btn-soft w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-60 disabled:pointer-events-none"
      >
        {googleLoading && <LoaderCircle className="size-4 animate-spin" />}
        {googleLoading ? "در حال انتقال…" : "ثبت‌نام با گوگل"}
      </button>
    </form>
  );
}
