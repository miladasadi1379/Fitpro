/** کامپوننت‌های مشترک پنل ادمین: سرصفحه، کارت آمار، حالت خالی و کمکی‌ها. */

import Image from "next/image";
import Link from "next/link";
import coachMan from "@/src/assets/coaches/mancoache.webp";
import coachWoman from "@/src/assets/coaches/womancoache.webp";
import { faNum } from "@/src/lib/dashboard/date";

export const GOAL_LABELS = {
  lose: "کاهش وزن",
  muscle: "عضله‌سازی",
  fit: "تناسب اندام",
  health: "سلامت روزانه",
};

export const LEVEL_LABELS = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};

/** آواتار دانشجو/مربی با تصاویر پروژه به‌عنوان جایگزین. */
export function AdminAvatar({ name, src, size = 44, ring = false }) {
  const fallback = /خانم|سارا|زهرا|لیلا|تینا|ندا|ترگس|مریم/i.test(name ?? "")
    ? coachWoman.src
    : coachMan.src;
  return (
    <span
      className={`admin-avatar${ring ? " is-ring" : ""}`}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src || fallback} alt={name ?? "کاربر"} loading="lazy" />
    </span>
  );
}

/** تصویر آپلودشده (آدرس خارجی) یا تصویر پروژه به‌عنوان جایگزین. */
export function AdminCover({ src, fallback, alt, sizes = "360px", className = "object-cover" }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={className}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
        loading="lazy"
      />
    );
  }
  if (fallback) {
    return <Image src={fallback} alt={alt} fill sizes={sizes} className={className} />;
  }
  return <span className="admin-cover-empty" aria-hidden="true" />;
}

/**
 * نمایش درصد: رقم فارسی و علامت ٪ چسبیده، با ایزوله‌ی دوطرفه
 * تا در متن فارسی همیشه سمت چپ رقم‌ها و کنار همان عدد بماند.
 */
export function Pct({ value, digits = 0, className = "" }) {
  return (
    <span className={`admin-pct${className ? ` ${className}` : ""}`} dir="rtl">
      <span>{faNum(value, digits)}</span>
      <span aria-hidden="true">٪</span>
    </span>
  );
}

export function AdminPageHead({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="admin-page-head max-sm:w-full max-sm:grid">
      <div>
        {eyebrow && <span className="admin-eyebrow ">{eyebrow}</span>}
        <h1 className="admin-page-title">{title}</h1>
        {subtitle && <p className="admin-page-sub ">{subtitle}</p>}
      </div>
      {actions && <div className="admin-page-actions max-sm:w-full max-sm:grid">{actions}</div>}
    </header>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = "green" }) {
  return (
    <div className={`admin-stat admin-stat-${tone}`}>
      <span className="admin-stat-icon">
        <Icon size={20} stroke={1.8} />
      </span>
      <div className="min-w-0">
        <p className="admin-stat-value" dir='rtl'>{value}</p>
        <p className="admin-stat-label">{label}</p>
        {hint && <p className="admin-stat-hint">{hint}</p>}
      </div>
    </div>
  );
}

export function StatusBadge({ tone = "muted", children }) {
  return <span className={`admin-badge admin-badge-${tone}`}>{children}</span>;
}

export function ProgressRing({ value = 0, size = 128, label, caption }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="admin-ring"
      style={{
        width: size,
        height: size,
        backgroundImage: `conic-gradient(#158a52 ${percent}%, rgba(21, 138, 82, 0.14) 0)`,
      }}
    >
      <div className="admin-ring-core">
        <span className="admin-ring-value">
          <Pct value={percent} />
        </span>
        {label && <span className="admin-ring-label">{label}</span>}
        {caption && <span className="admin-ring-caption">{caption}</span>}
      </div>
    </div>
  );
}

export function MiniBar({ label, value, tone = "#16a34a" }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="admin-mini-bar">
      <div className="admin-mini-bar-head">
        <span>{label}</span>
        <span className="tabular-nums">
          <Pct value={percent} />
        </span>
      </div>
      <span className="admin-mini-bar-track">
        <span
          className="admin-mini-bar-fill"
          style={{ width: `${percent}%`, backgroundImage: `linear-gradient(90deg, ${tone}, #158a52)` }}
        />
      </span>
    </div>
  );
}

/** نمودار خطی/سطحی فعالیت هفته (SVG خالص، بدون کتابخانه). */
export function ActivityChart({ data, height = 132 }) {
  const rows = data.length ? data : [{ label: "—", minutes: 0 }];
  const max = Math.max(60, ...rows.map((row) => row.minutes));
  const width = 340;
  const stepX = rows.length > 1 ? width / (rows.length - 1) : width;
  const points = rows.map((row, index) => {
    const x = index * stepX;
    const y = height - 18 - (row.minutes / max) * (height - 36);
    return { x, y, ...row };
  });
  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${width},${height - 12} L0,${height - 12} Z`;

  return (
    <div className="admin-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="فعالیت هفته">
        <defs>
          <linearGradient id="adminChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(22, 163, 74, 0.35)" />
            <stop offset="100%" stopColor="rgba(22, 163, 74, 0)" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1="0"
            x2={width}
            y1={(height - 18) * ratio}
            y2={(height - 18) * ratio}
            stroke="rgba(21, 138, 82, 0.12)"
            strokeDasharray="4 6"
          />
        ))}
        <path d={area} fill="url(#adminChartFill)" />
        <path d={line} fill="none" stroke="#158a52" strokeWidth="2.4" strokeLinecap="round" />
        {points.map((point) => (
          <circle key={point.label} cx={point.x} cy={point.y} r="3.2" fill="#158a52" />
        ))}
      </svg>
      <div className="admin-chart-labels">
        {rows.map((row) => (
          <span key={row.label}>{row.label}</span>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="admin-empty">
      <p className="admin-empty-title">{title}</p>
      {text && <p className="admin-empty-text">{text}</p>}
      {action}
    </div>
  );
}

export function AdminTabs({ tabs, active, onChange }) {
  return (
    <div className="admin-tabs">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          data-active={active === tab.value ? "true" : "false"}
          className="admin-tab"
        >
          {tab.label}
          {typeof tab.count === "number" && (
            <span className="admin-tab-count">{faNum(tab.count)}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function AdminLinkButton({ href, children, variant = "ghost" }) {
  return (
    <Link href={href} className={`admin-btn admin-btn-${variant}`}>
      {children}
    </Link>
  );
}
