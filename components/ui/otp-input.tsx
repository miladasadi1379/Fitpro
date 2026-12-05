"use client";

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";

const LATIN = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toLatinDigit(ch: string): string {
  const fa = FA_DIGITS.indexOf(ch);
  if (fa >= 0) return LATIN[fa];
  const ar = AR_DIGITS.indexOf(ch);
  if (ar >= 0) return LATIN[ar];
  return ch;
}

function sanitize(raw: string, length: number): string {
  return raw
    .split("")
    .map(toLatinDigit)
    .filter((ch) => /\d/.test(ch))
    .join("")
    .slice(0, length);
}

type OtpInputProps = {
  length?: number;
  /** مقدار کنترل‌شده (اختیاری) */
  value?: string;
  onChange?: (value: string) => void;
  /** وقتی همه‌ی اسلات‌ها پر شد */
  onComplete?: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
  autoFocus?: boolean;
  name?: string;
  className?: string;
};

export function OtpInput({
  length = 6,
  value,
  onChange,
  onComplete,
  disabled = false,
  error = false,
  autoFocus = true,
  name,
  className = "",
}: OtpInputProps) {
  const [internal, setInternal] = useState("");
  const current = value ?? internal;
  const digits = Array.from({ length }, (_, i) => current[i] ?? "");
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function emit(next: string) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
    if (next.length === length) onComplete?.(next);
  }

  function focusSlot(index: number) {
    const el = refs.current[Math.max(0, Math.min(length - 1, index))];
    el?.focus();
    el?.select();
  }

  function setAt(index: number, digit: string) {
    const arr = digits.slice();
    arr[index] = digit;
    // پرکردن روی یک اسلات → پرکردن اسلات‌های بعدی
    emit(sanitize(arr.join(""), length));
    if (digit) focusSlot(index + 1);
  }

  function handleChange(index: number, raw: string) {
    if (disabled) return;
    if (raw.length === 0) {
      setAt(index, "");
      return;
    }
    // ورود چند کاراکتر (چسباندن داخل اسلات)
    const cleaned = sanitize(raw, length);
    if (cleaned.length > 1) {
      emit(sanitize(cleaned, length));
      focusSlot(cleaned.length);
      return;
    }
    setAt(index, cleaned);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.key === "Backspace") {
      event.preventDefault();
      if (digits[index]) {
        setAt(index, "");
      } else if (index > 0) {
        const arr = digits.slice();
        arr[index - 1] = "";
        emit(sanitize(arr.join(""), length));
        focusSlot(index - 1);
      }
      return;
    }
    if (event.key === "Delete") {
      event.preventDefault();
      setAt(index, "");
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusSlot(index + 1); // RTL-safe: حرکت منطقی در اسلات‌ها
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusSlot(index - 1);
      return;
    }
    // نادیده گرفتن ورودی غیرعددی (پیست جداگانه مدیریت می‌شود)
    if (event.key.length === 1 && !/\d/.test(toLatinDigit(event.key))) {
      event.preventDefault();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    if (disabled) return;
    event.preventDefault();
    const text = event.clipboardData.getData("text");
    const cleaned = sanitize(text, length);
    if (!cleaned) return;
    emit(cleaned);
    focusSlot(cleaned.length);
  }

  return (
    <div
      dir="ltr"
      className={`flex items-center justify-center gap-2 ${className}`}
      role="group"
      aria-label="کد تأیید"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={1}
          value={digit}
          name={name ? `${name}-${index}` : undefined}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`رقم ${index + 1} از ${length}`}
          aria-invalid={error || undefined}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
          className={[
            "h-12 w-11 rounded-xl border bg-background text-center text-lg font-bold text-foreground outline-none transition-all",
            "focus:ring-2 focus:ring-[var(--hero-accent)] focus:border-[var(--hero-accent)]",
            error
              ? "border-destructive"
              : digit
                ? "border-[var(--hero-accent)]"
                : "border-input",
            disabled ? "opacity-50" : "",
          ].join(" ")}
        />
      ))}
    </div>
  );
}
