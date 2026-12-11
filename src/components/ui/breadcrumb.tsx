/** مسیر صفحه (breadcrumb): خانه › بخش › صفحه. */

import Link from "next/link";
import { IconChevronLeft, IconHome } from "@tabler/icons-react";

export type Crumb = {
  label: string;
  href?: string;
};

/** مسیر صفحه (breadcrumb) — خانه › بخش › صفحه */
export default function Breadcrumb({
  items,
  className = "",
}: {
  items: Crumb[];
  className?: string;
}) {
  return (
    <nav
      aria-label="مسیر صفحه"
      className={`dash-control inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl px-3 py-2 text-[12px] font-bold ${className}`}
    >
      <Link
        href="/"
        className="dash-muted inline-flex items-center gap-1 transition hover:text-[var(--hero-accent)]"
      >
        <IconHome size={13} stroke={2} aria-hidden />
        خانه
      </Link>

      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1">
            <IconChevronLeft
              size={12}
              stroke={2}
              aria-hidden
              className="dash-muted opacity-60"
            />
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="dash-muted transition hover:text-[var(--hero-accent)]"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={isLast ? "dash-heading" : "dash-muted"}
              >
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
