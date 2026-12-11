/**
 * قواعد خزش برای موتورهای جستجو.
 * پنل‌ها، صفحه‌های ورود و API از دید خزنده پنهان می‌شوند.
 */
import { SITE_URL } from "@/src/lib/site";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/dashboard",
          "/dashboard/",
          "/login",
          "/register",
          "/resetpassword",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
