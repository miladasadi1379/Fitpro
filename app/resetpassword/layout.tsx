import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تعیین رمز عبور جدید | FitPro",
  description: "تعیین رمز عبور جدید برای حساب کاربری FitPro",
};

export default function ResetPasswordLayout({ children }: LayoutProps<"/resetpassword">): ReactNode {
  return <>{children}</>;
}
