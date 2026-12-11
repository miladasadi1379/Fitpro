"use client";

/**
 * فوتر را فقط در صفحه‌های عمومی سایت نشان می‌دهد.
 * در پنل کاربر، پنل ادمین، صفحه‌های ورود/ثبت‌نام و نسخه‌های چاپ پنهان می‌شود.
 * فوتر از سرور به‌عنوان children می‌آید تا سرور کامپوننت بماند.
 */
import { usePathname } from "next/navigation";

/** مسیرهایی که فوتر در آن‌ها نمایش داده نمی‌شود. */
const HIDDEN_PATHS = ["/admin", "/dashboard", "/login", "/register", "/resetpassword"];

export function ConditionalFooter({ children }) {
  const pathname = usePathname() ?? "/";

  const isHidden =
    HIDDEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
    pathname.endsWith("/print");

  if (isHidden) {
    return null;
  }

  return children;
}
