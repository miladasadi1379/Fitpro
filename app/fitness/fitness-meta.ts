/** متادیتای مشترک دسته‌ها و سطوح کتابخانه فیتنس. */
import {
  IconAlertTriangle,
  IconBarbell,
  IconBulb,
  IconSalad,
  IconTools,
} from "@tabler/icons-react";

import type { FitnessCategory } from "@/src/lib/dashboard/types";

export type CategoryMeta = {
  label: string;
  icon: typeof IconBarbell;
  gradient: string;
  soft: string;
  ink: string;
};

export const CATEGORY_META: Record<FitnessCategory, CategoryMeta> = {
  movement: {
    label: "حرکات تمرینی",
    icon: IconBarbell,
    gradient:
      "radial-gradient(120% 120% at 12% 0%, #b7eecc 0%, #22c55e 42%, #13291c 100%)",
    soft: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    ink: "text-emerald-500",
  },
  injury: {
    label: "آسیب‌های ورزشی",
    icon: IconAlertTriangle,
    gradient:
      "radial-gradient(120% 120% at 88% 0%, #ffe1e1 0%, #ef4444 42%, #2a1113 100%)",
    soft: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    ink: "text-rose-500",
  },
  tip: {
    label: "نکات سلامت",
    icon: IconBulb,
    gradient:
      "radial-gradient(120% 120% at 50% 0%, #fff4cf 0%, #f59e0b 42%, #2a2110 100%)",
    soft: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    ink: "text-amber-500",
  },
  nutrition: {
    label: "رژیم و تغذیه",
    icon: IconSalad,
    gradient:
      "radial-gradient(120% 120% at 12% 0%, #d9f7e6 0%, #10b981 45%, #0f2a22 100%)",
    soft: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    ink: "text-teal-500",
  },
  equipment: {
    label: "تجهیزات",
    icon: IconTools,
    gradient:
      "radial-gradient(120% 120% at 12% 0%, #dbeafe 0%, #3b82f6 42%, #101c2e 100%)",
    soft: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    ink: "text-sky-500",
  },
};

export const LEVEL_LABELS: Record<string, string> = {
  beginner: "مبتدی",
  intermediate: "متوسط",
  advanced: "پیشرفته",
};
