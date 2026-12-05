import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ورود | FitPro",
  description: "ورود به حساب کاربری FitPro",
};

export default function LoginLayout({ children }: LayoutProps<"/login">): ReactNode {
  return <>{children}</>;
}
