/**
 * نقشه‌ی سایت برای موتورهای جستجو.
 * فقط مسیرهای عمومی؛ پنل‌ها و صفحه‌های ورود در robots مسدود شده‌اند.
 */
import { absoluteUrl } from "@/src/lib/site";

const ROUTES = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/shop", changeFrequency: "daily", priority: 0.9 },
  { path: "/fitness", changeFrequency: "daily", priority: 0.9 },
  { path: "/coaches", changeFrequency: "weekly", priority: 0.7 },
  { path: "/quiz", changeFrequency: "monthly", priority: 0.6 },
  { path: "/support", changeFrequency: "monthly", priority: 0.5 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap() {
  return ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  }));
}
