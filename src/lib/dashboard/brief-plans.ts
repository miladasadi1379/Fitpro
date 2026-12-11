// ساخت برنامه‌ی مختصر حرکات بر اساس تیتر دوره‌ای که کاربر خریداری کرده است.
// بدون وابستگی به سرور یا کلاینت؛ هم در کلاینت و هم در سرور قابل استفاده است.

export type BriefExercise = {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
};

/** برنامه‌ی مختصر ذخیره‌شده‌ی کاربر. */
export type BriefPlan = {
  title: string;
  focus: string;
  summary: string;
  exercises: BriefExercise[];
};

type Template = {
  keywords: string[];
  focus: string;
  summary: string;
  exercises: BriefExercise[];
};

const templates: Template[] = [
  {
    keywords: ["شکم", "پهلو", "core", "کور"],
    focus: "شکم و مرکز بدن",
    summary: "یک جلسه‌ی کوتاه برای تقویت شکم و پایداری مرکز بدن",
    exercises: [
      { name: "پلانک", sets: 3, reps: "۴۵ ثانیه", restSeconds: 45 },
      { name: "کرانچ", sets: 3, reps: "۲۰", restSeconds: 45 },
      { name: "کرانچ دوچرخه", sets: 3, reps: "۲۰", restSeconds: 45 },
      { name: "پلانک پهلو", sets: 2, reps: "۳۰ ثانیه هر طرف", restSeconds: 45 },
      { name: "بالا آوردن پا آویزان", sets: 3, reps: "۱۲", restSeconds: 60 },
    ],
  },
  {
    keywords: ["پا", "باسن", "ران", "ساق", "پایین‌تنه", "پایین تنه"],
    focus: "پا و باسن",
    summary: "حرکات پایه‌ی پایین‌تنه با تمرکز روی فرم صحیح و دامنه‌ی کامل",
    exercises: [
      { name: "اسکوات با هالتر", sets: 4, reps: "۱۰", restSeconds: 120 },
      { name: "لانج راه‌رونده", sets: 3, reps: "۱۲", restSeconds: 90 },
      { name: "پشت پا دستگاه", sets: 3, reps: "۱۵", restSeconds: 60 },
      { name: "هیپ تراست", sets: 3, reps: "۱۲", restSeconds: 90 },
      { name: "ساق ایستاده", sets: 4, reps: "۲۰", restSeconds: 45 },
    ],
  },
  {
    keywords: ["سینه", "پرس", "پشت بازو", "پوش"],
    focus: "سینه و پشت بازو",
    summary: "ترکیب حرکات فشاری برای سینه همراه با پشت بازو",
    exercises: [
      { name: "پرس سینه دمبل", sets: 4, reps: "۱۰", restSeconds: 90 },
      { name: "پرس بالا سینه", sets: 3, reps: "۱۲", restSeconds: 75 },
      { name: "پشت بازو سیم‌کش", sets: 3, reps: "۱۵", restSeconds: 60 },
      { name: "دیپ", sets: 3, reps: "۱۰", restSeconds: 75 },
      { name: "نشر جانبی", sets: 3, reps: "۱۵", restSeconds: 45 },
    ],
  },
  {
    keywords: ["پشت", "زیربغل", "زیر بغل", "لت", "جلو بازو", "کشش"],
    focus: "پشت و جلو بازو",
    summary: "حرکات کششی برای پشت همراه با جلو بازو",
    exercises: [
      { name: "زیربغل سیم‌کش", sets: 4, reps: "۱۲", restSeconds: 90 },
      { name: "قایقی هالتر", sets: 3, reps: "۱۰", restSeconds: 90 },
      { name: "جلو بازو دمبل", sets: 3, reps: "۱۲", restSeconds: 60 },
      { name: "فیس‌پول", sets: 3, reps: "۱۵", restSeconds: 60 },
    ],
  },
  {
    keywords: ["سرشانه", "شانه", "دلت"],
    focus: "سرشانه",
    summary: "جلسه‌ی کوتاه سرشانه برای فرم و تقارن شانه‌ها",
    exercises: [
      { name: "پرس سرشانه دمبل", sets: 4, reps: "۱۰", restSeconds: 90 },
      { name: "نشر جانبی", sets: 3, reps: "۱۵", restSeconds: 60 },
      { name: "نشر از جلو", sets: 3, reps: "۱۲", restSeconds: 60 },
      { name: "فیس‌پول", sets: 3, reps: "۱۵", restSeconds: 60 },
    ],
  },
  {
    keywords: ["بازو"],
    focus: "بازو",
    summary: "ست‌های مستقیم برای جلو و پشت بازو",
    exercises: [
      { name: "جلو بازو دمبل", sets: 3, reps: "۱۲", restSeconds: 60 },
      { name: "جلو بازو هالتر", sets: 3, reps: "۱۰", restSeconds: 75 },
      { name: "پشت بازو سیم‌کش", sets: 3, reps: "۱۵", restSeconds: 60 },
      { name: "پشت بازو دمبل پشت سر", sets: 3, reps: "۱۲", restSeconds: 60 },
    ],
  },
  {
    keywords: [
      "هوازی",
      "کاردیو",
      "چربی",
      "کاهش وزن",
      "تناسب",
      "لاغری",
      "فیتنس",
      "تردمیل",
      "چربی‌سوزی",
    ],
    focus: "هوازی و چربی‌سوزی",
    summary: "ترکیب تمرین هوازی و حرکات وزن بدن برای چربی‌سوزی و تناسب اندام",
    exercises: [
      { name: "تردمیل تناوبی", sets: 1, reps: "۲۰ دقیقه", restSeconds: 0 },
      { name: "اسکوات با وزن بدن", sets: 3, reps: "۱۵", restSeconds: 60 },
      { name: "برپی", sets: 3, reps: "۱۰", restSeconds: 60 },
      { name: "پلانک", sets: 3, reps: "۴۵ ثانیه", restSeconds: 45 },
      { name: "کرانچ", sets: 3, reps: "۲۰", restSeconds: 45 },
    ],
  },
  {
    keywords: ["حجم", "عضله", "bulk", "قدرت"],
    focus: "تمام بدن — قدرت",
    summary: "جلسه‌ی تمام‌بدن با حرکات چندمفصلی برای عضله‌سازی و قدرت",
    exercises: [
      { name: "اسکوات با هالتر", sets: 4, reps: "۸", restSeconds: 120 },
      { name: "پرس سینه دمبل", sets: 4, reps: "۸", restSeconds: 120 },
      { name: "زیربغل هالتر خم", sets: 4, reps: "۱۰", restSeconds: 90 },
      { name: "پرس سرشانه دمبل", sets: 3, reps: "۱۰", restSeconds: 90 },
      { name: "جلو بازو دمبل", sets: 3, reps: "۱۲", restSeconds: 60 },
    ],
  },
];

const fallback: Omit<Template, "keywords"> = {
  focus: "تمام بدن",
  summary: "یک جلسه‌ی کامل و کوتاه برای شروع، با حرکات پایه‌ی تمام بدن",
  exercises: [
    { name: "اسکوات با وزن بدن", sets: 3, reps: "۱۵", restSeconds: 60 },
    { name: "پرس سینه دمبل", sets: 3, reps: "۱۲", restSeconds: 90 },
    { name: "زیربغل سیم‌کش", sets: 3, reps: "۱۲", restSeconds: 90 },
    { name: "پلانک", sets: 3, reps: "۴۵ ثانیه", restSeconds: 45 },
    { name: "تردمیل تند", sets: 1, reps: "۱۰ دقیقه", restSeconds: 0 },
  ],
};

/** از تیتر دوره، یک برنامه‌ی مختصر حرکات می‌سازد */
export function buildBriefPlan(title: string): BriefPlan {
  const normalized = title.replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase();

  const matched =
    templates.find((template) =>
      template.keywords.some((keyword) => normalized.includes(keyword)),
    ) ?? null;

  return {
    title,
    focus: matched?.focus ?? fallback.focus,
    summary: matched?.summary ?? fallback.summary,
    exercises: (matched?.exercises ?? fallback.exercises).map((exercise) => ({
      ...exercise,
    })),
  };
}
