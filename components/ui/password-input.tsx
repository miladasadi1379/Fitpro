"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

/** فیلد رمز عبور با دکمه‌ی نمایش/پنهان کردن رمز. */
function PasswordInput({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<"input"> & { containerClassName?: string }) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className={["password-field", containerClassName].filter(Boolean).join(" ")}>
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={["pl-10", className].filter(Boolean).join(" ")}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
        aria-pressed={visible}
        tabIndex={-1}
        className="password-field-eye"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export { PasswordInput };
