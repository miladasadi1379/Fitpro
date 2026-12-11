/** لِی‌اوت و متادیتای صفحه ورود. */
import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ورود به حساب",
  description: "ورود به حساب کاربری فیت‌پرو برای دیدن برنامه‌ی تمرینی و تغذیه.",
  // صفحه‌های ورود ارزش جستجو ندارند.
  robots: { index: false, follow: false },
};

export default function LoginLayout({
  children,
}: LayoutProps<"/login">): ReactNode {
  return <>{children}</>;
}
