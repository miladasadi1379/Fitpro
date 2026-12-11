"use client";

/** کلاینت تنظیمات: پروفایل، تغییر رمز و ولیدیشن فیلدها. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconApple,
  IconBarbell,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconKey,
  IconLock,
  IconMail,
  IconShieldLock,
  IconShoppingBagCheck,
  IconUsers,
} from "@tabler/icons-react";
import {
  AdminAvatar,
  AdminPageHead,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import {
  changeAdminGatePassword,
  lockAdmin,
  saveAdminNote,
  updateAdminAuthPassword,
  updateAdminEmail,
} from "@/src/lib/admin/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** اعتبارسنجی ایمیل؛ پیام خطا یا رشته‌ی خالی برمی‌گرداند. */
function emailError(value, currentEmail) {
  const email = value.trim();
  if (!email) return "ایمیل را وارد کن.";
  if (!EMAIL_PATTERN.test(email)) return "ایمیل معتبر نیست. نمونه: name@site.com";
  if (currentEmail && email.toLowerCase() === currentEmail.toLowerCase()) {
    return "ایمیل جدید با ایمیل فعلی حساب یکی است.";
  }
  return "";
}

/** اعتبارسنجی رمز عبور حساب: حداقل ۸ کاراکتر با حرف و رقم. */
function passwordError(value) {
  if (!value) return "رمز عبور جدید را وارد کن.";
  if (value.length < 8) return "رمز عبور باید حداقل ۸ کاراکتر باشد.";
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return "رمز عبور باید هم حرف و هم رقم داشته باشد.";
  }
  return "";
}

/** اعتبارسنجی رمز پنل. */
function gateError(current, next, hasStoredGate) {
  if (!current) return "رمز فعلی پنل را وارد کن.";
  if (hasStoredGate && current.length < 4) return "رمز فعلی پنل حداقل ۴ کاراکتر است.";
  if (!next) return "رمز جدید پنل را وارد کن.";
  if (next.length < 4) return "رمز جدید پنل باید حداقل ۴ کاراکتر باشد.";
  if (next !== next.trim()) return "رمز جدید پنل نباید فاصله داشته باشد.";
  if (current === next) return "رمز جدید با رمز فعلی یکی است.";
  return "";
}

export function SettingsClient({ data }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [email, setEmail] = useState(data.viewer.email ?? "");
  const [password, setPassword] = useState("");
  const [gateCurrent, setGateCurrent] = useState("");
  const [gateNext, setGateNext] = useState("");
  const [visible, setVisible] = useState({ password: false, gateCurrent: false, gateNext: false });
  const [errors, setErrors] = useState({});
  const [pending, startTransition] = useTransition();
  const { viewer, counts, notes } = data;

  function toggleVisible(key) {
    setVisible((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function setError(key, message) {
    setErrors((prev) => ({ ...prev, [key]: message }));
  }

  function clearError(key) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  }

  function lock() {
    startTransition(async () => {
      const result = await lockAdmin();
      if (result.ok) {
        toast.success("پنل قفل شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function submitNote(event) {
    event.preventDefault();
    const body = note.trim();
    if (!body) {
      setError("note", "متن یادداشت را بنویس.");
      return;
    }
    if (body.length < 3) {
      setError("note", "یادداشت باید حداقل ۳ کاراکتر باشد.");
      return;
    }
    if (body.length > 600) {
      setError("note", "یادداشت نباید بیشتر از ۶۰۰ کاراکتر باشد.");
      return;
    }
    clearError("note");
    startTransition(async () => {
      const result = await saveAdminNote(body);
      if (result.ok) {
        toast.success("یادداشت ذخیره شد.");
        setNote("");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function submitEmail(event) {
    event.preventDefault();
    const message = emailError(email, data.viewer.email);
    if (message) {
      setError("email", message);
      return;
    }
    clearError("email");
    startTransition(async () => {
      const result = await updateAdminEmail(email.trim());
      if (result.ok) {
        toast.success("ایمیل تغییر کرد؛ اگر تأیید لازم باشد به صندوقت ایمیل می‌آید.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function submitPassword(event) {
    event.preventDefault();
    const message = passwordError(password);
    if (message) {
      setError("password", message);
      return;
    }
    clearError("password");
    startTransition(async () => {
      const result = await updateAdminAuthPassword(password);
      if (result.ok) {
        toast.success("رمز عبور حساب تغییر کرد.");
        setPassword("");
      } else {
        toast.error(result.error);
      }
    });
  }

  function submitGatePassword(event) {
    event.preventDefault();
    const message = gateError(gateCurrent, gateNext, data.hasGatePassword !== false);
    if (message) {
      setError("gate", message);
      return;
    }
    clearError("gate");
    startTransition(async () => {
      const result = await changeAdminGatePassword(gateCurrent.trim(), gateNext.trim());
      if (result.ok) {
        toast.success("رمز پنل تغییر کرد.");
        setGateCurrent("");
        setGateNext("");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="حساب مدیریت"
        title="تنظیمات"
        subtitle="حساب مدیر، رمز پنل، داده‌های باشگاه و یادداشت‌های هفتگی."
        actions={
          <button type="button" onClick={lock} className="admin-btn admin-btn-ghost w-full" disabled={pending}>
            <IconLock size={16} stroke={1.9} />
            قفل کردن پنل
          </button>
        }
      />

      <section className="admin-settings-grid">
        <div className="admin-card admin-settings-profile">
          <AdminAvatar name={viewer.name} src={viewer.avatarUrl} size={84} ring />
          <p className="admin-detail-name">{viewer.name}</p>
          <p className="admin-detail-goal Inter">{viewer.email ?? "ایمیل ثبت نشده"}</p>
          <div className="admin-chat-profile-meta">
            <StatusBadge tone="on">
              {viewer.role === "admin" ? "ادمین باشگاه" : "مربی باشگاه"}
            </StatusBadge>
            {viewer.city && <span className="admin-chip">{viewer.city}</span>}
            {viewer.phone && <span className="admin-chip Inter">{viewer.phone}</span>}
          </div>
        </div>

        <div className="admin-settings-counts">
          <StatCard icon={IconUsers} label="کاربران" value={faNum(counts.students)} tone="green" />
          <StatCard icon={IconBarbell} label="برنامه‌ها" value={faNum(counts.programs)} tone="mint" />
          <StatCard icon={IconApple} label="رژیم‌ها" value={faNum(counts.diets)} tone="amber" />
          <StatCard icon={IconFileText} label="مطالب" value={faNum(counts.contents)} tone="sky" />
          <StatCard
            icon={IconShoppingBagCheck}
            label="سفارش‌ها"
            value={faNum(counts.orders)}
            tone="green"
          />
        </div>
      </section>

      <section className="admin-settings-forms">
        <form onSubmit={submitEmail} noValidate className="admin-card admin-settings-form">
          <div className="admin-card-head">
            <h2 className="admin-card-title">
              <IconMail size={17} stroke={1.9} />
              تغییر ایمیل حساب
            </h2>
          </div>
          <label className="admin-field">
            <span>ایمیل جدید</span>
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError("email");
              }}
              onBlur={() => {
                if (email.trim()) setError("email", emailError(email, data.viewer.email));
              }}
              aria-invalid={errors.email ? "true" : "false"}
              data-invalid={errors.email ? "true" : "false"}
              required
              dir="ltr"
              className="Inter"
            />
            {errors.email && <span className="admin-field-error">{errors.email}</span>}
          </label>
          <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
            {pending ? "در حال ذخیره…" : "ذخیره‌ی ایمیل"}
          </button>
          <p className="admin-table-meta">
            ممکن است Supabase برای تأیید ایمیل جدید لینکی به صندوقت بفرستد.
          </p>
        </form>

        <form onSubmit={submitPassword} noValidate className="admin-card admin-settings-form">
          <div className="admin-card-head">
            <h2 className="admin-card-title">
              <IconKey size={17} stroke={1.9} />
              تغییر رمز عبور حساب
            </h2>
          </div>
          <label className="admin-field">
            <span>رمز عبور جدید</span>
            <div className="admin-password-wrap">
              <input
                type={visible.password ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearError("password");
                }}
                aria-invalid={errors.password ? "true" : "false"}
                data-invalid={errors.password ? "true" : "false"}
                required
                minLength={8}
                dir="ltr"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => toggleVisible("password")}
                aria-label={visible.password ? "پنهان کردن رمز" : "نمایش رمز"}
                aria-pressed={visible.password}
                className="admin-password-eye"
              >
                {visible.password ? <IconEyeOff size={15} stroke={1.8} /> : <IconEye size={15} stroke={1.8} />}
              </button>
            </div>
            {errors.password && <span className="admin-field-error">{errors.password}</span>}
          </label>
          <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
            {pending ? "در حال ذخیره…" : "تغییر رمز عبور"}
          </button>
          <p className="admin-table-meta">
            حداقل ۸ کاراکتر، شامل حرف و رقم؛ همان رمزی که در صفحه‌ی ورود می‌زنی.
          </p>
        </form>

        <form onSubmit={submitGatePassword} noValidate className="admin-card admin-settings-form">
          <div className="admin-card-head">
            <h2 className="admin-card-title">
              <IconShieldLock size={17} stroke={1.9} />
              تغییر رمز پنل مدیریت
            </h2>
          </div>
          <label className="admin-field">
            <span>رمز فعلی پنل</span>
            <div className="admin-password-wrap">
              <input
                type={visible.gateCurrent ? "text" : "password"}
                value={gateCurrent}
                onChange={(event) => {
                  setGateCurrent(event.target.value);
                  clearError("gate");
                }}
                aria-invalid={errors.gate ? "true" : "false"}
                data-invalid={errors.gate ? "true" : "false"}
                required
                dir="ltr"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => toggleVisible("gateCurrent")}
                aria-label={visible.gateCurrent ? "پنهان کردن رمز" : "نمایش رمز"}
                aria-pressed={visible.gateCurrent}
                className="admin-password-eye"
              >
                {visible.gateCurrent ? <IconEyeOff size={15} stroke={1.8} /> : <IconEye size={15} stroke={1.8} />}
              </button>
            </div>
          </label>
          <label className="admin-field">
            <span>رمز جدید پنل</span>
            <div className="admin-password-wrap">
              <input
                type={visible.gateNext ? "text" : "password"}
                value={gateNext}
                onChange={(event) => {
                  setGateNext(event.target.value);
                  clearError("gate");
                }}
                aria-invalid={errors.gate ? "true" : "false"}
                data-invalid={errors.gate ? "true" : "false"}
                required
                minLength={4}
                dir="ltr"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => toggleVisible("gateNext")}
                aria-label={visible.gateNext ? "پنهان کردن رمز" : "نمایش رمز"}
                aria-pressed={visible.gateNext}
                className="admin-password-eye"
              >
                {visible.gateNext ? <IconEyeOff size={15} stroke={1.8} /> : <IconEye size={15} stroke={1.8} />}
              </button>
            </div>
            {errors.gate && <span className="admin-field-error">{errors.gate}</span>}
          </label>
          <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
            {pending ? "در حال ذخیره…" : "تغییر رمز پنل"}
          </button>
          <p className="admin-table-meta">
            این همان رمزی است که هنگام ورود به پنل مدیریت از تو پرسیده می‌شود.
          </p>
        </form>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2 className="admin-card-title">یادداشت‌های اخیر</h2>
          <Link href="/admin/dashboard" className="admin-link-mini">
            داشبورد
          </Link>
        </div>

        <ul className="admin-note-list">
          {notes.length === 0 ? (
            <li className="admin-empty-text">یادداشتی ثبت نشده است.</li>
          ) : (
            notes.map((noteRow) => (
              <li key={noteRow.id}>
                <span className="admin-note-date">{isoToJalali(noteRow.created_at)}</span>
                <p>{noteRow.body}</p>
              </li>
            ))
          )}
        </ul>

        <form onSubmit={submitNote} noValidate className="admin-note-form mt-4">
          <textarea
            rows={2}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              clearError("note");
            }}
            aria-invalid={errors.note ? "true" : "false"}
            data-invalid={errors.note ? "true" : "false"}
            maxLength={600}
            placeholder="یادداشت جدید…"
            aria-label="یادداشت جدید"
          />
          <button type="submit" className="admin-btn admin-btn-primary" disabled={pending}>
            ذخیره
          </button>
        </form>
        {errors.note && <span className="admin-field-error">{errors.note}</span>}
      </section>
    </div>
  );
}
