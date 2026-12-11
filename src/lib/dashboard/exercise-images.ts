import type { StaticImageData } from "next/image";

import barbellSquat from "@/src/assets/forwebp/barbell-squat.webp";
import barbellRow from "@/src/assets/forwebp/barbell-row.webp";
import bodyweightSquat from "@/src/assets/forwebp/bodyweight-squat.webp";
import cableLatPulldown from "@/src/assets/forwebp/cable-lat-pulldown.webp";
import cableTriceps from "@/src/assets/forwebp/cable-triceps.webp";
import crunch from "@/src/assets/forwebp/crunch.webp";
import dumbbellBenchPress from "@/src/assets/forwebp/dumbbell-bench-press.webp";
import dumbbellBicepsCurl from "@/src/assets/forwebp/dumbbell-biceps-curl.webp";
import dumbbellShoulderPress from "@/src/assets/forwebp/dumbbell-shoulder-press.webp";
import inclineChestPress from "@/src/assets/forwebp/incline-chest-press.webp";
import lateralRaise from "@/src/assets/forwebp/lateral-raise.webp";
import legCurlMachine from "@/src/assets/forwebp/leg-curl-machine.webp";
import plank from "@/src/assets/forwebp/plank.webp";
import standingCalfRaise from "@/src/assets/forwebp/standing-calf-raise.webp";
import treadmillRun from "@/src/assets/forwebp/treadmill-run.webp";
import walkingLunge from "@/src/assets/forwebp/walking-lunge.webp";
import hulter from "@/src/assets/forwebp/hulter.webp";

/**
 * نگاشت نام حرکت به تصویر محلی.
 * ترتیب مهم است: الگوهای خاص‌تر (مثل «پرس بالا سینه») قبل از الگوی کلی‌تر
 * («پرس سینه») بررسی می‌شوند.
 */
const rules: { patterns: string[]; image: StaticImageData }[] = [
  { patterns: ["پرس بالا سینه"], image: inclineChestPress },
  { patterns: ["پرس سینه"], image: dumbbellBenchPress },
  { patterns: ["پرس سرشانه"], image: dumbbellShoulderPress },
  { patterns: ["پشت بازو سیم"], image: cableTriceps },
  { patterns: ["زیربغل سیم"], image: cableLatPulldown },
  { patterns: ["قایقی"], image: barbellRow },
  { patterns: ["جلو بازو دمبل"], image: dumbbellBicepsCurl },
  { patterns: ["نشر جانبی"], image: lateralRaise },
  { patterns: ["لانج"], image: walkingLunge },
  { patterns: ["پشت پا"], image: legCurlMachine },
  { patterns: ["ساق"], image: standingCalfRaise },
  { patterns: ["تردمیل"], image: treadmillRun },
  { patterns: ["پلانک"], image: plank },
  { patterns: ["کرانچ"], image: crunch },
  { patterns: ["اسکوات با هالتر"], image: barbellSquat },
  { patterns: ["اسکوات"], image: bodyweightSquat },
  { patterns: ["هالتر"], image: hulter },
];

/** نرمال‌سازی نام فارسی برای تطبیق مطمئن‌تر */
function normalize(value: string) {
  return value
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** تصویر محلی متناسب با نام حرکت؛ اگر پیدا نشد null */
export function exerciseImage(name: string | null | undefined): StaticImageData | null {
  if (!name) return null;
  const normalized = normalize(name);

  for (const rule of rules) {
    if (rule.patterns.some((pattern) => normalized.includes(normalize(pattern)))) {
      return rule.image;
    }
  }

  return null;
}
