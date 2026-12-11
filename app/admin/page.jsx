import { redirect } from "next/navigation";

/** ورود به پنل ادمین همیشه از /admin/dashboard شروع می‌شود. */
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
