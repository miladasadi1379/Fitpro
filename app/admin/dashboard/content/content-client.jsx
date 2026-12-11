"use client";

/** کلاینت مدیریت محتوا: ساخت و ویرایش مطالب صفحه‌ی اصلی. */

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconEye,
  IconFileText,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import {
  AdminCover,
  AdminPageHead,
  AdminTabs,
  EmptyState,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import { uploadAdminImage } from "@/src/lib/admin/upload";
import {
  createAdminContent,
  deleteAdminContent,
  setContentPublished,
  updateAdminContent,
} from "@/src/lib/admin/actions";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";
import movementImage from "@/src/assets/forwebp/dumbbell-bench-press.webp";
import injuryImage from "@/src/assets/forwebp/plank.webp";
import tipImage from "@/src/assets/forwebp/walking-lunge.webp";
import nutritionImage from "@/src/assets/forwebp/breakfast-illustration.webp";
import equipmentImage from "@/src/assets/forwebp/hulter.webp";

const CATEGORY_LABELS = {
  movement: "تمرین‌ها",
  injury: "آسیب‌ها",
  tip: "سلامت",
  nutrition: "تغذیه",
  equipment: "تجهیزات",
};

const CATEGORY_IMAGES = {
  movement: movementImage,
  injury: injuryImage,
  tip: tipImage,
  nutrition: nutritionImage,
  equipment: equipmentImage,
};

const EMPTY_FORM = {
  id: "",
  title: "",
  slug: "",
  category: "movement",
  level: "",
  description: "",
  content: "",
  tags: "",
  coverUrl: "",
  published: true,
};

const PAGE_SIZE = 6;

export function ContentClient({ data }) {
  const router = useRouter();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function pickCover(event) {
    const file = event.target.files?.[0];
    if (!file || !form) return;
    setUploading(true);
    const result = await uploadAdminImage(file, "content");
    setUploading(false);
    if (result.ok) {
      setForm((current) => (current ? { ...current, coverUrl: result.url } : current));
      toast.success("تصویر آپلود شد؛ برای ثبت، ذخیره کن.");
    } else {
      toast.error(result.error);
    }
  }

  const filtered = useMemo(() => {
    const text = query.trim();
    return data.contents.filter((row) => {
      if (tab === "published" && !row.is_published) return false;
      if (tab === "draft" && row.is_published) return false;
      if (!text) return true;
      return (
        row.title.includes(text) ||
        (row.description ?? "").includes(text) ||
        row.tags.some((tag) => tag.includes(text))
      );
    });
  }, [data.contents, query, tab]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function submit(event) {
    event.preventDefault();
    if (!form) return;
    startTransition(async () => {
      const result = form.id
        ? await updateAdminContent({
          id: form.id,
          title: form.title,
          category: form.category,
          level: form.level,
          description: form.description,
          content: form.content,
          tags: form.tags,
          coverUrl: form.coverUrl,
          published: form.published,
        })
        : await createAdminContent({
          title: form.title,
          slug: form.slug,
          category: form.category,
          level: form.level,
          description: form.description,
          content: form.content,
          tags: form.tags,
          coverUrl: form.coverUrl,
          published: form.published,
        });
      if (result.ok) {
        toast.success(form.id ? "مطلب ویرایش شد." : "مطلب ساخته شد.");
        setForm(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function togglePublish(row) {
    startTransition(async () => {
      const result = await setContentPublished(row.id, !row.is_published);
      if (result.ok) {
        toast.success(row.is_published ? "به پیش‌نویس منتقل شد." : "منتشر شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function remove(row) {
    if (!window.confirm(`مطلب «${row.title}» حذف شود؟`)) return;
    startTransition(async () => {
      const result = await deleteAdminContent(row.id);
      if (result.ok) {
        toast.success("مطلب حذف شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="کتابخانه‌ی فیتنس"
        title="مدیریت نوشته‌ها"
        subtitle="در این بخش می‌توانی نوشته‌ها و مطالب آموزشی را مدیریت کنی."
        actions={
          <button
            type="button"
            onClick={() => setForm({ ...EMPTY_FORM })}
            className="admin-btn admin-btn-primary max-sm:w-full"
          >
            <IconPlus size={17} stroke={2.2} />
            ایجاد نوشته‌ی جدید
          </button>
        }
      />

      <section className="admin-stats-grid">
        <StatCard icon={IconFileText} label="کل مطالب" value={faNum(data.counts.all)} tone="green" />
        <StatCard
          icon={IconEye}
          label="منتشرشده"
          value={faNum(data.contents.filter((row) => row.is_published).length)}
          tone="mint"
        />
        <StatCard
          icon={IconPencil}
          label="پیش‌نویس"
          value={faNum(data.contents.filter((row) => !row.is_published).length)}
          tone="amber"
        />
        <StatCard
          icon={IconEye}
          label="مجموع بازدید"
          value={faNum(data.contents.reduce((sum, row) => sum + row.viewCount, 0))}
          tone="sky"
        />
      </section>

      <section className="admin-card admin-content-toolbar">
        <AdminTabs
          active={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
          tabs={[
            { value: "all", label: "همه", count: data.counts.all },
            {
              value: "published",
              label: "منتشرشده",
              count: data.contents.filter((row) => row.is_published).length,
            },
            {
              value: "draft",
              label: "پیش‌نویس",
              count: data.contents.filter((row) => !row.is_published).length,
            },
          ]}
        />
        <div className="admin-search-inline">
          <IconSearch size={16} stroke={1.8} />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="جستجو در عنوان، توضیح یا برچسب…"
            aria-label="جستجوی مطالب"
          />
        </div>
      </section>

      {rows.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="مطلبی پیدا نشد"
            text="فیلتر را تغییر بده یا اولین نوشته را ایجاد کن."
            action={
              <button
                type="button"
                onClick={() => setForm({ ...EMPTY_FORM })}
                className="admin-btn admin-btn-primary"
              >
                ایجاد نوشته
              </button>
            }
          />
        </div>
      ) : (
        <section className="admin-card admin-table-wrap">
          <table className="admin-table admin-content-table">
            <thead>
              <tr>
                <th>عنوان و محتوا</th>
                <th>وضعیت</th>
                <th>دسته‌بندی</th>
                <th>تاریخ انتشار</th>
                <th>بازدید</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="admin-content-cell">
                      <span className="admin-content-thumb">
                        <AdminCover
                          src={row.cover_url}
                          fallback={CATEGORY_IMAGES[row.category] ?? movementImage}
                          alt={row.title}
                          sizes="72px"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="admin-table-name">{row.title}</p>
                        <p className="admin-table-meta line-clamp-2">
                          {row.description ?? "بدون توضیح"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <StatusBadge tone={row.is_published ? "on" : "draft"}>
                      {row.is_published ? "منتشر شده" : "پیش‌نویس"}
                    </StatusBadge>
                  </td>
                  <td>
                    <span className="admin-chip">{CATEGORY_LABELS[row.category]}</span>
                  </td>
                  <td className="admin-table-text whitespace-nowrap">
                    {isoToJalali(row.created_at)}
                  </td>
                  <td className="tabular-nums">{faNum(row.viewCount)}</td>
                  <td>
                    <div className="admin-table-actions">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            id: row.id,
                            title: row.title,
                            slug: row.slug,
                            category: row.category,
                            level: row.level ?? "",
                            description: row.description ?? "",
                            content: row.content ?? "",
                            tags: row.tags.join(", "),
                            coverUrl: row.cover_url ?? "",
                            published: row.is_published,
                          })
                        }
                        className="admin-icon-btn admin-icon-btn-sm"
                        aria-label="ویرایش"
                        title="ویرایش"
                      >
                        <IconPencil size={15} stroke={1.9} />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePublish(row)}
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        disabled={pending}
                      >
                        {row.is_published ? "پیش‌نویس" : "انتشار"}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(row)}
                        className="admin-icon-btn admin-icon-btn-sm admin-icon-danger"
                        aria-label="حذف"
                        title="حذف"
                      >
                        <IconTrash size={15} stroke={1.9} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="admin-pagination">
            <span>
              {faNum(filtered.length)} مطلب · صفحه‌ی {faNum(currentPage)} از{" "}
              {faNum(pageCount)}
            </span>
            <div className="admin-pagination-buttons">
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setPage(number)}
                  data-active={number === currentPage ? "true" : "false"}
                  className="admin-page-btn"
                >
                  {faNum(number)}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {form && (
        <div className="admin-modal" role="dialog" aria-modal="true">
          <form onSubmit={submit} className="admin-modal-card admin-card admin-modal-wide">
            <div className="admin-modal-head">
              <p className="admin-table-name">
                {form.id ? "ویرایش نوشته" : "ایجاد نوشته‌ی جدید"}
              </p>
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
                  fallback={CATEGORY_IMAGES[form.category] ?? movementImage}
                  alt={form.title || "تصویر مطلب"}
                  sizes="240px"
                />
              </div>
              <div className="admin-cover-actions">
                <label className="admin-btn admin-btn-ghost admin-btn-sm">
                  <IconPhoto size={15} stroke={1.9} />
                  {uploading ? "در حال آپلود…" : "افزودن / تغییر تصویر"}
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
              <span>عنوان</span>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                required
                minLength={3}
              />
            </label>

            <div className="admin-builder-fields">
              <label className="admin-field">
                <span>دسته‌بندی</span>
                <select
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  className="admin-select w-full"
                >
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>سطح</span>
                <select
                  value={form.level}
                  onChange={(event) => setForm({ ...form, level: event.target.value })}
                  className="admin-select w-full"
                >
                  <option value="">همه‌ی سطوح</option>
                  <option value="beginner">مبتدی</option>
                  <option value="intermediate">متوسط</option>
                  <option value="advanced">پیشرفته</option>
                </select>
              </label>
            </div>

            <label className="admin-field">
              <span>توضیح کوتاه</span>
              <textarea
                rows={2}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </label>

            <label className="admin-field">
              <span>برچسب‌ها (با کاما جدا کن)</span>
              <input
                value={form.tags}
                onChange={(event) => setForm({ ...form, tags: event.target.value })}
                placeholder="تمرین, قدرتی, مبتدی"
              />
            </label>

            <label className="admin-field">
              <span>متن مطلب</span>
              <textarea
                rows={4}
                value={form.content}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
              />
            </label>

            <label className="admin-check">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(event) => setForm({ ...form, published: event.target.checked })}
              />
              انتشار فوری
            </label>

            <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={pending}>
              {pending ? "در حال ذخیره…" : form.id ? "ذخیره‌ی تغییرات" : "ایجاد نوشته"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
