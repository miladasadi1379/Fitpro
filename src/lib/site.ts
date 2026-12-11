/**
 * تنظیمات مشترک سئو: آدرس پایه، نام سایت، توضیح و کمک‌تابع‌های متادیتا.
 * آدرس عمومی را در محیط اجرا با NEXT_PUBLIC_SITE_URL تنظیم کنید.
 */
import type { Metadata } from "next";

/** آدرس عمومی سایت؛ اسلش انتهایی حذف می‌شود. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export const SITE_NAME = "فیت‌پرو";
export const SITE_NAME_EN = "FitPro";

export const SITE_DESCRIPTION =
  "برنامه‌های تمرینی و تغذیه شخصی‌سازی‌شده برای تمرین در خانه، همراه با مربیان آنلاین، فروشگاه برنامه و کتابخانه‌ی حرکات ورزشی.";

export const SITE_KEYWORDS = [
  "فیت پرو",
  "برنامه تمرینی",
  "رژیم غذایی",
  "تمرین در خانه",
  "مربی آنلاین",
  "تناسب اندام",
  "کاهش وزن",
  "عضله‌سازی",
];

/** تصویر پیش‌فرض اشتراک‌گذاری در شبکه‌های اجتماعی. */
export const SITE_OG_IMAGE = "/og-image.png";

/** ساخت آدرس کامل برای یک مسیر داخلی. */
export function absoluteUrl(path = "/") {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** تبدیل متن یا HTML به متن ساده و کوتاه برای توضیح متادیتا. */
export function plainText(value: string | null | undefined, max = 160) {
  if (!value) return "";
  const text = String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

type PageMetadataInput = {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  type?: "website" | "article" | "profile";
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
};

/**
 * متادیتای مشترک صفحه‌ها: عنوان، توضیح، canonical و کارت شبکه‌های اجتماعی.
 * عنوان صفحه با قالب ریشه («%s | فیت‌پرو») کامل می‌شود.
 */
export function pageMetadata({
  title,
  description = SITE_DESCRIPTION,
  path = "/",
  image = SITE_OG_IMAGE,
  type = "website",
  publishedTime,
  modifiedTime,
  tags,
}: PageMetadataInput): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const imageUrl = absoluteUrl(image);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      locale: "fa_IR",
      title: fullTitle,
      description,
      images: [{ url: imageUrl, alt: title }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
      ...(tags?.length ? { tags } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [imageUrl],
    },
  };
}
