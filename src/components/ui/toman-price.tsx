/** نمایش قیمت با جداکننده‌ی هر سه رقم و چیپ «تومان». */

import { tomanAmount } from "@/src/lib/dashboard/date";

const AMOUNT_SIZE = {
  sm: "text-sm",
  md: "text-lg",
  lg: "text-2xl md:text-3xl",
} as const;

/** قیمت با جداکننده‌ی هر سه رقم و واحد «تومان» به‌شکل چیپ */
export function TomanPrice({
  value,
  size = "sm",
  className = "",
}: {
  value: number;
  size?: keyof typeof AMOUNT_SIZE;
  className?: string;
}) {
  if (!value || value <= 0) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 ${AMOUNT_SIZE[size]} font-extrabold text-[var(--hero-accent)] ${className}`}
      >
        رایگان
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        className={`font-extrabold leading-none tabular-nums ${AMOUNT_SIZE[size]}`}
        dir="ltr"
      >
        {tomanAmount(value)}
      </span>
      <span className="rounded-full border border-[var(--dash-line)] bg-[var(--dash-chip-bg)] px-1.5 py-0.5 text-[12px] font-bold leading-none text-[var(--dash-chip-ink)]">
        تومان
      </span>
    </span>
  );
}
