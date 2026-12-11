/**
 * سکشن مربیان صفحه‌ی اصلی.
 * کارت‌ها از دیتابیس (جدول coaches) خوانده می‌شوند و به پروفایل هر مربی لینک دارند.
 */
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { IconCheck } from "@tabler/icons-react";

import { CoachesSkeleton, HomeCoaches } from "./home-coaches";

const highlights = [
  "مربی شخصی دارای مدرک معتبر",
  "متخصص تغذیه ورزشی",
  "قهرمان و ورزشکار سابق رقابتی",
  "کمک به بیش از ۱۲۰۰ ورزشکار برای رسیدن به هدف",
];

export function DedicatedCoaches() {
  return (
    <section
      aria-labelledby="dedicated-coaches-heading"
      className="fp-glow w-full px-4 py-14 sm:px-6 lg:px-10"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* پنل سبز تیره سمت راست در چیدمان RTL */}
          <Card className="hero-panel flex flex-col justify-between rounded-3xl p-7 text-right shadow-none lg:col-span-4 sm:p-8">
            <div>
              <Badge className="hero-badge mb-5 rounded-full px-3.5 py-1 text-xs font-bold">
                تیم ما
              </Badge>

              <h2
                id="dedicated-coaches-heading"
                className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl"
              >
                آشنایی با{" "}
                <span className="text-[var(--sage)]">مربیان اختصاصی</span> شما
              </h2>

              <p className="mt-5 text-sm leading-7 text-white/85">
                با مربیگری شخصی‌سازی‌شده، تکنیک‌های به‌روز و پشتیبانی مستمر، به
                شما کمک می‌کنیم تا به اهداف تناسب اندامی که همیشه آرزویش را
                داشتید برسید.
              </p>
            </div>

            <ul className="mt-8 space-y-3 text-sm text-white/90">
              {highlights.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--sage)]/20 text-[var(--sage)]">
                    <IconCheck className="h-3.5 w-3.5" stroke={2.5} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* گرید ۲×۲ کارت‌های مربیان (از دیتابیس) */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
            <Suspense fallback={<CoachesSkeleton />}>
              <HomeCoaches />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}

export default DedicatedCoaches;
