"use client";

/**
 * هیرو سه‌بعدی صفحه اصلی.
 * صحنه تا ارتفاع ۳۸۰vh امتداد دارد و بخش داخلی آن چسبان (sticky) می‌ماند؛
 * با اسکرول، مقدار پیشرفت (--p: عددی بین ۰ و ۱) روی ظرف نوشته می‌شود و
 * لایه‌های سه‌بعدی (حلقه‌ها، صفحه ساعت و چیپ‌ها) از هم باز و می‌چرخند.
 * همه چیز با CSS 3D ساخته شده؛ بدون کتابخانه اضافه.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  IconArrowLeft,
  IconBarbell,
  IconChartHistogram,
  IconSalad,
  IconUsersGroup,
  IconChevronsDown,
} from "@tabler/icons-react";

/** چهار پرده متن که با اسکرول جای هم را می‌گیرند. */
const stages = [
  {
    id: "intro",
    label: "شروع",
    kicker: "اپلیکیشن تخصصی فیتنس",
    title: "مسیر سلامتی و تناسب اندام در خانه با",
    accent: "فیت پرو",
    text: "برنامه‌های اختصاصی بدنسازی، چربی‌سوزی و تمرینات شکم را همیشه همراه خود داشته باشید و قدم به قدم پیشرفت کنید.",
  },
  {
    id: "training",
    label: "تمرین",
    kicker: "برنامه تمرینی",
    title: "هر حرکت، حساب‌شده مثل",
    accent: "سازوکار یک ساعت",
    text: "ست، تکرار، استراحت و روز تمرین؛ چیدمان برنامه را ما می‌سازیم و تو فقط اجرا می‌کنی.",
  },
  {
    id: "nutrition",
    label: "تغذیه",
    kicker: "دفترچه غذایی",
    title: "کالری و ماکروها را",
    accent: "روی چرخه بیاور",
    text: "وعده‌های روزانه، محاسبه کالری و راهنمایی تغذیه ورزشی، همه در یک پنل روشن و بدون سردرگمی.",
  },
  {
    id: "progress",
    label: "پیشرفت",
    kicker: "پنل حرفه‌ای",
    title: "پیشرفتت را",
    accent: "قدم به قدم ببین",
    text: "از گزارش روزانه و نمودار هفتگی تا فاکتور خرید و برنامه‌های تازه؛ همه‌چیز در داشبورد شخصی تو.",
  },
];

/** برچسب‌های شیشه‌ای شناور دور صفحه ساعت. */
const chips = [
  {
    id: "moves",
    icon: IconBarbell,
    label: "حرکات",
    value: "۳۰۰+",
    x: "12%",
    y: "15%",
    k: "-1.7",
  },
  {
    id: "calories",
    icon: IconSalad,
    label: "کالری",
    value: "روزانه",
    x: "86%",
    y: "30%",
    k: "0.9",
  },
  {
    id: "chart",
    icon: IconChartHistogram,
    label: "پیشرفت",
    value: "هفتگی",
    x: "74%",
    y: "90%",
    k: "2.1",
    small: true,
  },
  {
    id: "coach",
    icon: IconUsersGroup,
    label: "مربی",
    value: "اختصاصی",
    x: "22%",
    y: "86%",
    k: "-0.3",
    small: true,
  },
];

const pad = (n) => String(n).padStart(2, "0");

export default function HeroThreeD() {
  const wrapRef = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    let frame = 0;

    // محاسبه درصد اسکرول داخل بخش و نوشتن آن روی المان (بدون state برای هر فریم)
    const update = () => {
      frame = 0;
      const rect = wrap.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;

      wrap.style.setProperty("--p", p.toFixed(4));

      const next = Math.min(stages.length - 1, Math.floor(p * stages.length));
      setActive((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const stage = stages[active];

  return (
    <section ref={wrapRef} className="fp3d-wrap">
      <div className="fp3d-sticky">
        <div className="fp3d-inner">
          {/* ستون متن */}
          <div className="fp3d-copy  max-sm:mb-10">
            <div className="fp3d-top max-sm:mt-10">
              <span className="hero-badge fp3d-counter">
                <span className="Inter">{pad(active + 1)}</span>
                <span className="fp3d-counter-sep">/</span>
                <span className="Inter">{pad(stages.length)}</span>
              </span>

              <nav className="fp3d-rail" aria-hidden="true">
                {stages.map((item, i) => (
                  <span key={item.id} data-on={i === active}>
                    {item.label}
                  </span>
                ))}
              </nav>
            </div>

            <div key={stage.id} className="fp3d-fade">
              <span className="fp3d-kicker">{stage.kicker}</span>
              <h1 className="fp3d-title">
                {stage.title} <em>{stage.accent}</em>
              </h1>
              <p className="fp3d-text">{stage.text}</p>
            </div>

            <div className="fp3d-actions">
              <Link
                href="/quiz"
                className="btn-primary font-medium px-6 py-3 rounded-xl"
              >
                شروع رایگان برنامه
              </Link>
              <Link
                href="/shop"
                className="btn-soft font-medium px-6 py-3 rounded-xl"
              >
                مشاهده برنامه‌ها
              </Link>
            </div>

            <p className="fp3d-hint">
              <IconChevronsDown className="h-4 w-4" stroke={2} />
              برای باز شدن لایه‌ها اسکرول کن
            </p>
          </div>

          {/* صحنه سه‌بعدی */}
          <div className="fp3d-scene" aria-hidden="true">
            <div className="fp3d-stage">
              <span className="fp3d-aura" />

              {/* حلقه‌های بدنه که با اسکرول از هم باز می‌شوند */}
              <span className="fp3d-ring fp3d-ring-1" />
              <span className="fp3d-ring fp3d-ring-2" />
              <span className="fp3d-ring fp3d-ring-3" />
              <span className="fp3d-ring fp3d-ring-4" />

              {/* صفحه ساعت */}
              <span className="fp3d-dial">
                <span className="fp3d-ticks" />
                <span className="fp3d-brand Inter">FIT PRO</span>
                <span className="fp3d-hand fp3d-hand-h" />
                <span className="fp3d-hand fp3d-hand-m" />
                <span className="fp3d-pip" />
              </span>

              {/* چیپ‌های شیشه‌ای */}
              {chips.map(({ id, icon: Icon, label, value, x, y, k, small }) => (
                <span
                  key={id}
                  className={small ? "fp3d-chip fp3d-chip-sm" : "fp3d-chip"}
                  style={{ "--x": x, "--y": y, "--k": k }}
                >
                  <Icon className="h-3.5 w-3.5" stroke={2.2} />
                  <span>{label}</span>
                  <b>{value}</b>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* نوار پیشرفت پایین بخش (مثل مرجع) */}
        <div className="fp3d-progress">
          <i />
          <span className="fp3d-progress-mark">
            <IconArrowLeft className="h-3 w-3" stroke={2.5} />
          </span>
        </div>
      </div>
    </section>
  );
}
