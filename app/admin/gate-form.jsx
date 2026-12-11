"use client";

/** قفل رمز ادمین؛ بعد از ورود حساب ادمین نمایش داده می‌شود. */

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { IconArrowLeft, IconEye, IconEyeOff, IconLock, IconShieldCheck } from "@tabler/icons-react";
import { unlockAdmin } from "@/src/lib/admin/actions";
import logoLight from "@/public/brand/fitpro-logo.svg";
import coachMan from "@/src/assets/coaches/mancoache.webp";

/** قفل رمز ادمین؛ بعد از ورود حساب ادمین نمایش داده می‌شود. */
export function AdminGate({ name, email }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event) {
    event.preventDefault();
    startTransition(async () => {
      const result = await unlockAdmin(password);
      if (result.ok) {
        toast.success("پنل ادمین باز شد.");
        setPassword("");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="admin-page BYekan admin-gate-page">
      <div aria-hidden="true" className="admin-mist">
        <span className="admin-blob admin-blob-1" />
        <span className="admin-blob admin-blob-2" />
        <span className="admin-blob admin-blob-3" />
      </div>

      <div className="admin-gate-card admin-card">
        <Image src={logoLight} alt="FitPro" width={132} height={132} priority />

        <span className="admin-gate-avatar">
          <Image src={coachMan} alt={name} fill sizes="64px" className="object-cover" />
        </span>

        <h1 className="admin-gate-title">ورود امن به پنل ادمین</h1>
        <p className="admin-gate-text">
          {name} عزیز، برای ورود به داشبورد مدیریت رمز ادمین را وارد کن.
        </p>
        {email && <p className="admin-gate-email Inter">{email}</p>}

        <form onSubmit={submit} className="admin-gate-form">
          <label htmlFor="admin-password" className="admin-gate-label">
            رمز ادمین
          </label>
          <div className="admin-gate-input">
            <IconLock size={18} stroke={1.8} />
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              inputMode="numeric"
              autoComplete="off"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
              aria-pressed={showPassword}
              className="admin-gate-eye"
            >
              {showPassword ? <IconEyeOff size={17} stroke={1.8} /> : <IconEye size={17} stroke={1.8} />}
            </button>
          </div>

          <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
            <IconShieldCheck size={18} stroke={1.9} />
            {pending ? "در حال بررسی…" : "باز کردن پنل"}
          </button>
        </form>

        <a href="/dashboard" className="admin-gate-back">
          <IconArrowLeft size={15} stroke={2} />
          بازگشت به داشبورد کاربری
        </a>
      </div>
    </div>
  );
}
