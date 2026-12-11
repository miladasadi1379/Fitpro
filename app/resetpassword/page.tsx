/** صفحه بازیابی رمز عبور. */
"use client";

import Link from "next/link";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { createClient } from "@/src/utils/supabase/client";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { passwordChecks, resetPasswordSchema } from "@/lib/validations/auth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { IconCheck, IconX } from "@tabler/icons-react";
import Image from "next/image";
import logoLight from "@/public/brand/fitpro-logo-white.svg";
import logoDark from "@/public/brand/fitpro-logo.svg";
import { ModeToggle } from "@/src/components/ui/toggle-theme";
import { OtpInput } from "@/components/ui/otp-input";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

// یک نمونه‌ی مشترک؛ بیرون از بدنه‌ی کامپوننت تا هر رندر کلاینت جدید نسازد
const supabase = createClient();

// تشخیص mount شدن بدون setState در effect (سازگار با React Compiler)
const subscribeNoop = () => () => {};
const readMounted = () => true;
const readServerMounted = () => false;

function useMounted() {
  return useSyncExternalStore(subscribeNoop, readMounted, readServerMounted);
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center auth-page p-4">
          <p className="auth-muted text-sm">در حال بارگذاری...</p>
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();

  // ایمیل اولیه از کوئری (?email=...) — مقدار اولیه‌ی state، بدون effect
  const [email, setEmail] = useState(() =>
    (searchParams.get("email") ?? "").trim().toLowerCase(),
  );
  const [stage, setStage] = useState<"otp" | "set-password">("otp");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
  });
  const passwordValue = useWatch({ control, name: "password" }) || "";

  // شمارش معکوس ارسال مجدد
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  // لینک بازیابی سوپابیس هم با #access_token و هم با ?code برمی‌گردد (سازگاری)
  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session) {
        setStage("set-password");
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        setStage("set-password");
      }
    });

    // لینک بازیابی سوپابیس ممکن است بهجای کد، token_hash + type بفرستد
    const tokenHash = searchParams.get("token_hash");
    const linkType = searchParams.get("type");
    if (tokenHash) {
      const allowed = ["signup", "magiclink", "recovery", "email", "invite"];
      const type = allowed.includes(linkType ?? "") ? linkType : "recovery";
      supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: type as "recovery" })
        .then(({ error }) => {
          if (!active || error) return;
          setStage("set-password");
        });
    }

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [searchParams]);

  async function verifyOtp(code: string) {
    if (verifying) return;
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setOtpError("ایمیل را وارد کن.");
      return;
    }
    setVerifying(true);
    setOtpError(null);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: trimmedEmail,
        token: code,
        type: "recovery",
      });
      if (error) {
        setOtpError(error.message || "کد نامعتبر است. دوباره تلاش کن.");
        setOtp("");
        return;
      }
      toast.success("کد تأیید شد.");
      setStage("set-password");
    } catch {
      setOtpError("تأیید کد انجام نشد. دوباره تلاش کن.");
      setOtp("");
    } finally {
      setVerifying(false);
    }
  }

  async function resendCode() {
    if (cooldown > 0 || resending) return;
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setOtpError("ایمیل را وارد کن.");
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: `${window.location.origin}/resetpassword`,
        },
      );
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

  // برای ثبت رمز عبور جدید
  async function onSubmitResetPassword(values: {
    password: string;
    confirmPassword: string;
  }) {
    const resetPromise = async () => {
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });
      if (error) {
        throw new Error(error.message || "مشکلی رخ داد");
      }
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    };
    toast.promise(resetPromise, {
      loading: "در حال بررسی",
      success: "رمز عبور جدید ثبت شد، دوباره وارد شوید",
      error: (err) => err?.message || "مشکلی رخ داد",
    });
  }

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="min-h-screen flex items-center justify-center auth-page p-4">
      <div className="w-full max-w-lg">
        <div className="auth-card rounded-3xl p-6 space-y-5 BYekan ">
          <div className="text-center mb-8">
            <div className="flex items-center justify-between ">
              <ModeToggle />
              <Link href="/">
                <Image
                  src={isDark ? logoLight : logoDark}
                  width={150}
                  height={150}
                  alt="logo"
                  className="m-1"
                />
              </Link>
            </div>
            <h1 className="auth-title text-2xl font-bold">
              تعیین رمز عبور جدید
            </h1>
            <p className="auth-muted text-sm mt-1">
              {stage === "otp"
                ? "کد ۶‌رقمی ارسال‌شده به ایمیلت را وارد کن."
                : "یک رمز عبور جدید برای حساب خود انتخاب کنید."}
            </p>
          </div>

          {stage === "otp" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="email"
                  className="auth-title text-sm font-medium"
                >
                  ایمیل
                </Label>
                <Input
                  id="email"
                  type="email"
                  dir="ltr"
                  placeholder="example@mail.com"
                  className="auth-input Inter"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label className="auth-title text-sm font-medium">
                  کد تأیید
                </Label>
                <OtpInput
                  length={OTP_LENGTH}
                  value={otp}
                  onChange={setOtp}
                  onComplete={(code) => verifyOtp(code)}
                  disabled={verifying}
                  error={Boolean(otpError)}
                />
                {otpError && (
                  <p className="auth-err text-xs text-center">{otpError}</p>
                )}
              </div>

              <Button
                type="button"
                className="btn-primary w-full rounded-xl p-5 my-1"
                disabled={verifying || otp.length < OTP_LENGTH}
                onClick={() => verifyOtp(otp)}
              >
                {verifying ? "در حال تأیید..." : "تأیید کد"}
              </Button>

              <div className="flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={resendCode}
                  disabled={cooldown > 0 || resending}
                  className="auth-muted hover:underline disabled:opacity-50"
                >
                  {resending
                    ? "در حال ارسال…"
                    : cooldown > 0
                      ? `ارسال مجدد (${cooldown.toLocaleString("fa-IR")})`
                      : "ارسال مجدد کد"}
                </button>
              </div>

              <div className="text-center">
                <Button
                  type="button"
                  variant="outline"
                  className="btn-soft w-full rounded-xl p-5"
                  asChild
                >
                  <Link href="/login">بازگشت به صفحه ورود</Link>
                </Button>
              </div>
            </div>
          )}

          {stage === "set-password" && (
            <form
              className="space-y-4"
              onSubmit={handleSubmit(onSubmitResetPassword)}
            >
              <div className="space-y-1.5">
                <Label
                  htmlFor="password"
                  className="auth-title text-sm font-medium"
                >
                  رمز عبور جدید
                </Label>
                <PasswordInput
                  id="password"
                  placeholder="••••••••"
                  className="auth-input"
                  {...register("password")}
                />
                <ul className="mt-2  text-sm flex  justify-items-center justify-between whitespace-nowrap  max-sm:grid max-sm:grid-cols-2 max-sm:gap-1">
                  {passwordChecks.map((rule) => {
                    const isPassed =
                      rule.schema.safeParse(passwordValue).success;
                    return (
                      <li
                        key={rule.id}
                        className={`flex items-center gap-1 transition-colors ${isPassed ? "auth-ok" : "auth-err"}`}
                      >
                        {isPassed ? (
                          <IconCheck className="h-4 w-4 shrink-0" />
                        ) : (
                          <IconX className="h-4 w-4 shrink-0" />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    );
                  })}
                </ul>
                {errors.password && (
                  <p className="auth-err text-xs mt-2">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="confirmPassword"
                  className="auth-title text-sm font-medium"
                >
                  تکرار رمز عبور
                </Label>
                <PasswordInput
                  id="confirmPassword"
                  placeholder="••••••••"
                  className="auth-input"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className="auth-err text-xs mt-2">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="btn-primary w-full rounded-xl p-5 my-2"
                disabled={isSubmitting}
              >
                {isSubmitting ? "درحال ثبت..." : "ثبت رمز عبور جدید"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
