/** لِی‌اوت و متادیتای صفحه بازیابی رمز. */
import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تعیین رمز عبور جدید",
  description: "تعیین رمز عبور جدید برای حساب کاربری فیت‌پرو.",
  // صفحه‌ی بازیابی رمز ارزش جستجو ندارد.
  robots: { index: false, follow: false },
};

export default function ResetPasswordLayout({
  children,
}: LayoutProps<"/resetpassword">): ReactNode {
  return <>{children}</>;
}
