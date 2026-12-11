// ابزارهای تاریخ شمسی و قالب‌بندی — بدون وابستگی به کلاینت یا سرور
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;
const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];
function jalCal(jy) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  let leap = 0;
  let n = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) {
    throw new Error("Invalid Jalaali year");
  }
  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function g2d(gy, gm, gd) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}
function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let jd = 0;
  let jm = 0;
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}
const toLatinDigits = (value) =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
/** «۱۴۰۵/۰۶/۰۶» یا «1405-6-6» → «2026-08-28» */
export function jalaliToISO(value) {
  const normalized = toLatinDigits(value.trim()).replace(/[-.]/g, "/");
  const match = normalized.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!match) return null;
  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  try {
    const { gy, gm, gd } = d2g(j2d(jy, jm, jd));
    return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
  } catch {
    return null;
  }
}
// Intl با نام‌های متفاوت در بعضی مرورگرها/موتورها خروجی متفاوت می‌دهد و
// بین رندر سرور و کلاینت اختلاف هیدرشن می‌سازد؛ پس همه‌جا یک مقدار ثابت برمی‌گردد.
// تهران: UTC+3:30 ثابت (بدون ساعت تابستانی از ۲۰۲۲ به بعد).
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

function toTehranDate(iso) {
  if (!iso) return null;
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return null;
  return new Date(instant.getTime() + TEHRAN_OFFSET_MS);
}

/** ساعت و دقیقه‌ی تهران از یک زمان ISO: «۱۴:۳۰» (ساعت خام UTC نشان داده می‌شد). */
export function isoToTehranTime(iso) {
  const date = toTehranDate(iso);
  if (!date) return "";
  return `${faNum(date.getUTCHours()).padStart(2, "۰")}:${faNum(date.getUTCMinutes()).padStart(2, "۰")}`;
}

/** تاریخ جلالی بر اساس روز تهران از یک زمان ISO: «۱۴۰۵/۰۶/۰۶» */
export function isoToJalaliTehran(iso) {
  const date = toTehranDate(iso);
  if (!date) return "";
  return isoToJalali(
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`,
  );
}
/** تاریخ و ساعت تهران با هم: «۱۴۰۵/۰۶/۰۶ · ۱۴:۳۰» */
export function isoDateTimeFa(iso) {
  if (!iso) return "";
  const date = isoToJalaliTehran(iso);
  const time = isoToTehranTime(iso);
  return date && time ? `${date} · ${time}` : date || time;
}
/** «2026-08-28» → «۱۴۰۵/۰۶/۰۶» */
export function isoToJalali(iso) {
  if (!iso) return "";
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const gy = Number(match[1]);
  const gm = Number(match[2]);
  const gd = Number(match[3]);
  try {
    const { jy, jm, jd } = d2j(g2d(gy, gm, gd));
    return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

/**
 * عدد فارسی با جداکننده‌ی هر سه رقم: ۱٬۲۳۴٬۵۶۷
 * رشته‌ی عددی (مثل «1234» یا «۱۲۳۴») هم اول به عدد تبدیل می‌شود تا گروه‌بندی شود.
 */
export function faNum(value, digits = 0) {
  if (value === null || value === undefined) return "—";

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "—";
    return value.toLocaleString("fa-IR", {
      maximumFractionDigits: digits,
      useGrouping: true,
    });
  }

  const text = String(value).trim();
  if (!text) return "";

  const normalized = Number(toLatinDigits(text).replace(/[,٬\s]/g, ""));
  if (!Number.isFinite(normalized)) return text;

  return normalized.toLocaleString("fa-IR", {
    maximumFractionDigits: digits,
    useGrouping: true,
  });
}
/** مبلغ با ارقام فارسی و جداکننده‌ی هر سه رقم: ۴۹۰٬۰۰۰ */
export function tomanAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return faNum(Math.round(Math.abs(amount)));
}
/** مبلغ تومان */
export function formatToman(value) {
  return `${value < 0 ? "-" : ""}${tomanAmount(value)} تومان`;
}
/** «۱۴۰۵/۰۶/۰۶» → سن به سال */
export function ageFromBirthDate(iso) {
  if (!iso) return null;
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const birthYear = Number(match[1]);
  const now = new Date();
  let age = now.getFullYear() - birthYear;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    now.getMonth() + 1 < month ||
    (now.getMonth() + 1 === month && now.getDate() < day)
  ) {
    age -= 1;
  }
  return age;
}
