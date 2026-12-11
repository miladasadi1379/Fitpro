"use client";

/** کلاینت فهرست رژیم‌ها: ساخت، فیلتر و حذف برنامه‌ی غذایی. */

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconApple,
  IconChevronLeft,
  IconLeaf,
  IconPhoto,
  IconPlus,
  IconSend,
  IconTargetArrow,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { AdminCover, AdminPageHead, EmptyState, StatCard } from "@/src/components/admin/ui";
import { createAdminDietPlan } from "@/src/lib/admin/actions";
import { uploadAdminImage } from "@/src/lib/admin/upload";
import { faNum } from "@/src/lib/dashboard/date";

const KIND_LABELS = {
  cut: "کاهش وزن",
  bulk: "افزایش وزن",
  maintain: "تثبیت وزن",
};

const KIND_IMAGES = {
  cut: "/nutrition/breakfast.jpg",
  bulk: "/nutrition/lunch.jpg",
  maintain: "/nutrition/dinner.jpg",
};

const EMPTY_PLAN = {
  title: "",
  kind: "maintain",
  nutritionist: "",
  targetCalories: 2000,
  coverUrl: "",
};

export function NutritionListClient({ data }) {
  const router = useRouter();
  const [form, setForm] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  const totalAssigned = data.plans.reduce((sum, plan) => sum + plan.assignedCount, 0);
  const avgCalories = data.plans.length
    ? Math.round(
      data.plans.reduce((sum, plan) => sum + (plan.targetCalories ?? 0), 0) /
      data.plans.length,
    )
    : 0;

  async function pickCover(event) {
    const file = event.target.files?.[0];
    if (!file || !form) return;
    setUploading(true);
    const result = await uploadAdminImage(file, "diets");
    setUploading(false);
    if (result.ok) {
      setForm((current) => (current ? { ...current, coverUrl: result.url } : current));
      toast.success("تصویر آپلود شد؛ برای ثبت، برنامه را بساز.");
    } else {
      toast.error(result.error);
    }
  }

  function createPlan(event) {
    event.preventDefault();
    if (!form) return;
    startTransition(async () => {
      const result = await createAdminDietPlan(form);
      if (result.ok) {
        toast.success("برنامه‌ی غذایی ساخته شد.");
        setForm(null);
        router.push(`/admin/dashboard/nutrition/${result.id}`);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="تغذیه"
        title="برنامه‌های غذایی"
        subtitle="روی هر رژیم بزن تا واردش شوی، وعده‌ها را ویرایش کنی یا برنامه را حذف کنی."
        actions={
          <button
            type="button"
            onClick={() => setForm({ ...EMPTY_PLAN })}
            className="admin-btn admin-btn-primary w-full"
          >
            <IconPlus size={17} stroke={2.2} />
            افزودن برنامه
          </button>
        }
      />

      <section className="admin-stats-grid">
        <StatCard icon={IconApple} label="رژیم‌ها" value={faNum(data.plans.length)} tone="green" />
        <StatCard
          icon={IconLeaf}
          label="روزهای ثبت‌شده"
          value={faNum(data.plans.reduce((sum, plan) => sum + plan.days.length, 0))}
          tone="mint"
        />
        <StatCard icon={IconUsers} label="اختصاص‌ها" value={faNum(totalAssigned)} tone="sky" />
        <StatCard
          icon={IconTargetArrow}
          label="میانگین کالری"
          value={faNum(avgCalories)}
          tone="amber"
        />
      </section>

      {data.plans.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="هنوز رژیمی ثبت نشده است"
            text="اولین برنامه‌ی غذایی را بساز؛ هفت روز پیش‌فرض برایت ساخته می‌شود."
            action={
              <button
                type="button"
                onClick={() => setForm({ ...EMPTY_PLAN })}
                className="admin-btn admin-btn-primary"
              >
                افزودن برنامه
              </button>
            }
          />
        </div>
      ) : (
        <section className="admin-diet-grid">
          {data.plans.map((plan) => (
            <article key={plan.id} className="admin-card admin-diet-card">
              <Link
                href={`/admin/dashboard/nutrition/${plan.id}`}
                className="admin-diet-cover"
              >
                {plan.coverUrl ? (
                  <AdminCover src={plan.coverUrl} alt={plan.title} sizes="320px" />
                ) : (
                  <Image
                    src={KIND_IMAGES[plan.kind ?? "maintain"] ?? KIND_IMAGES.maintain}
                    alt={plan.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 320px"
                    className="object-cover"
                  />
                )}
                <span className="admin-program-cover-badge">
                  {KIND_LABELS[plan.kind ?? "maintain"] ?? "رژیم"}
                </span>
              </Link>

              <div className="admin-diet-body">
                <h2 className="admin-program-title">{plan.title}</h2>
                <p className="admin-program-desc">
                  {plan.nutritionist ?? "مربی تغذیه"} · هدف{" "}
                  {faNum(plan.targetCalories ?? 0)} کالری
                </p>
                <div className="admin-program-stats">
                  <span>
                    <b>{faNum(plan.days.length)}</b>
                    روز
                  </span>
                  <span>
                    <b>{faNum(plan.days.reduce((sum, day) => sum + day.meals.length, 0))}</b>
                    وعده
                  </span>
                  <span>
                    <b>{faNum(plan.assignedCount)}</b>
                    دانشجو
                  </span>
                </div>
                <div className="admin-program-actions">
                  <Link
                    href={`/admin/dashboard/nutrition/${plan.id}`}
                    className="admin-btn admin-btn-ghost admin-btn-sm flex-1"
                  >
                    ورود و ویرایش
                    <IconChevronLeft size={15} stroke={2} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {form && (
        <div className="admin-modal" role="dialog" aria-modal="true">
          <form onSubmit={createPlan} className="admin-modal-card admin-card">
            <div className="admin-modal-head">
              <p className="admin-table-name">افزودن برنامه‌ی غذایی</p>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="admin-icon-btn"
                aria-label="بستن"
              >
                <IconX size={18} stroke={2} />
              </button>
            </div>

            <div className="admin-cover-picker">
              <div className="admin-cover-preview">
                <AdminCover
                  src={form.coverUrl}
                  fallback={KIND_IMAGES[form.kind] ?? KIND_IMAGES.maintain}
                  alt="تصویر رژیم"
                  sizes="240px"
                />
              </div>
              <div className="admin-cover-actions">
                <label className="admin-btn admin-btn-ghost admin-btn-sm">
                  <IconPhoto size={15} stroke={1.9} />
                  {uploading ? "در حال آپلود…" : "افزودن تصویر"}
                  <input type="file" accept="image/*" onChange={pickCover} hidden />
                </label>
                {form.coverUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, coverUrl: "" })}
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                  >
                    حذف تصویر
                  </button>
                )}
              </div>
            </div>

            <label className="admin-field">
              <span>عنوان برنامه</span>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                required
                minLength={3}
              />
            </label>

            <div className="admin-builder-fields">
              <label className="admin-field">
                <span>نوع برنامه</span>
                <select
                  value={form.kind}
                  onChange={(event) => setForm({ ...form, kind: event.target.value })}
                  className="admin-select"
                >
                  {Object.entries(KIND_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>هدف کالری روزانه</span>
                <input
                  type="number"
                  min="800"
                  max="5000"
                  value={form.targetCalories}
                  onChange={(event) =>
                    setForm({ ...form, targetCalories: Number(event.target.value) })
                  }
                />
              </label>
            </div>

            <label className="admin-field">
              <span>مربی تغذیه</span>
              <input
                value={form.nutritionist}
                onChange={(event) => setForm({ ...form, nutritionist: event.target.value })}
                placeholder="مثلاً سارا محمدی"
              />
            </label>

            <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
              <IconSend size={16} stroke={1.9} />
              {pending ? "در حال ساخت…" : "ساخت برنامه و ورود"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
