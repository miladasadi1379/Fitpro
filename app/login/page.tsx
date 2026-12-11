/** صفحه ورود؛ بعد از ورود کاربر را بر اساس نقش هدایت می‌کند. */
"use client";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useSyncExternalStore, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/src/utils/supabase/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema } from "@/lib/validations/auth";
import { toast } from "sonner";
import SignUpSec from "../login/SignUp";
import ForgotPassSec from "../login/ForgotPass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Marker, MarkerContent } from "@/components/ui/marker";
import { IconBrandGoogle, IconBrandGithub } from "@tabler/icons-react";
import { ModeToggle } from "@/src/components/ui/toggle-theme";

import LightBg from "@/src/assets/home/fitpro-equipment-illustration-light.svg";
import DarktBg from "@/src/assets/home/fitpro-equipment-illustration.svg";
import logoDark from "@/public/brand/fitpro-logo-white.svg";
import logoLight from "@/public/brand/fitpro-logo.svg";

// یک نمونه‌ی مشترک؛ بیرون از بدنه‌ی کامپوننت تا هر رندر کلاینت جدید نسازد
const supabase = createClient();

// تشخیص mount شدن بدون setState در effect (سازگار با قوانین React Compiler)
const subscribeNoop = () => () => {};
const readMounted = () => true;
const readServerMounted = () => false;

function useMounted() {
  return useSyncExternalStore(subscribeNoop, readMounted, readServerMounted);
}

// مسیر بازگشت بعد از ورود؛ فقط مسیر داخلی همین سایت پذیرفته می‌شود
function getNextPath() {
  if (typeof window === "undefined") return "/";
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/";
}

export default function LoginPage() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // برای لاگین
  async function onSubmitLogin(values: z.infer<typeof loginSchema>) {
    const loginPromise = async () => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        throw new Error(error.message || "ایمیل یا رمز عبور اشتباه است");
      }

      // ادمین/مربی بعد از ورود مستقیم به پنل مدیریت می‌رود و وارد پرسشنامه نمی‌شود.
      let target = getNextPath();
      if (target === "/") {
        const userId = data.user?.id;
        if (userId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", userId)
            .maybeSingle();
          // ادمین و مربی هر دو به پنل مدیریت می‌روند و همان‌جا رمز را می‌زنند.
          if (profile?.role === "admin" || profile?.role === "coach") {
            target = "/admin/dashboard";
          }
        }
      }

      router.push(target);
      router.refresh();
    };
    toast.promise(loginPromise, {
      loading: "در حال بررسی",
      success: "ورود موفقیت آمیز",
      error: (err) => err?.message || "ایمیل یا رمز عبور اشتباه است",
    });
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getNextPath())}`,
      },
    });
    if (error) {
      toast.error("خطا در اتصال به گوگل");
      setGoogleLoading(false);
    }
  }

  async function handleGithubLogin() {
    setGithubLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getNextPath())}`,
      },
    });
    if (error) {
      toast.error("خطا در اتصال به گیت‌هاب");
      setGithubLoading(false);
    }
  }

  const isDark = mounted && resolvedTheme === "dark";
  return (
    <div className="min-h-screen flex items-center justify-center md:auth-page p-4 relative overflow-hidden ">
      <Image
        src={isDark ? DarktBg : LightBg}
        alt="a"
        className=" z-0 w-full absolute max-sm:rotate-90 "
      />
      <div className="w-full max-w-md z-50 ">
        <div className=" rounded-3xl p-6 space-y-5 BYekan  shadow-2xl bg-transparent backdrop-blur-3xl border-x-2 ">
          <div className="text-center mb-8">
            <div className="flex items-center justify-between ">
              <ModeToggle />
              <Link href="/" className=" ">
                <Image
                  src={isDark ? logoDark : logoLight}
                  width={150}
                  height={150}
                  alt="logo"
                  className="m-1"
                />
              </Link>
            </div>
            <h1 className="auth-title text-2xl font-bold">ورود به حساب</h1>
            <p className="auth-muted text-sm mt-1">
              برای ادامه به حساب خود وارد شوید.
            </p>
          </div>
          <form className="space-y-4" onSubmit={handleSubmit(onSubmitLogin)}>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="auth-title text-sm font-medium">
                ایمیل
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="example@mail.com"
                className="auth-input Inter"
                {...register("email")}
              />
              {errors.email && (
                <p className="auth-err text-xs mt-2">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="auth-title text-sm font-medium"
              >
                رمز عبور
              </Label>
              <PasswordInput
                id="password"
                placeholder="••••••••"
                className="auth-input"
                {...register("password")}
              />
              {errors.password && (
                <p className="auth-err text-xs mt-2">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="btn-primary w-full rounded-xl p-5 my-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? "درحال ورود..." : "ورود"}
            </Button>
          </form>

          <div className="flex items-center justify-between text-sm">
            {/* برای نمایش بازیابی رمز عبور */}
            <ForgotPassSec />

            {/* برای نمایش ثبت نام */}
            <SignUpSec />
          </div>

          <Marker variant="separator" className="text-forest dark:text-forest">
            <MarkerContent>یا</MarkerContent>
          </Marker>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleLogin}
              className="btn-soft text-sm rounded p-5"
              disabled={googleLoading}
            >
              {googleLoading ? (
                "درحال انتقال..."
              ) : (
                <IconBrandGoogle className=" size-6" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleGithubLogin}
              className="btn-soft text-sm rounded p-5 mb-2"
              disabled={githubLoading}
            >
              {githubLoading ? (
                "درحال انتقال..."
              ) : (
                <IconBrandGithub className=" size-6" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
