"use client";

/** کلاینت چت‌های پنل ادمین: فهرست گفتگو با دانشجوها، خواندن پیام‌ها و پاسخ. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconApple,
  IconBarbell,
  IconCalendarStats,
  IconChevronLeft,
  IconDownload,
  IconPaperclip,
  IconSearch,
  IconSend,
  IconTargetArrow,
  IconX,
} from "@tabler/icons-react";
import {
  AdminAvatar,
  AdminPageHead,
  EmptyState,
  GOAL_LABELS,
  MiniBar,
  StatusBadge,
} from "@/src/components/admin/ui";
import { markConversationRead, sendCoachMessage } from "@/src/lib/admin/actions";
import { uploadChatFile } from "@/src/lib/admin/upload";
import { faNum, isoToJalaliTehran, isoToTehranTime } from "@/src/lib/dashboard/date";

export function ChatsClient({ data, initialStudentId = "", viewerId = "" }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(
    () =>
      data.threads.find((thread) => thread.studentId === initialStudentId)?.id ??
      data.threads[0]?.id ??
      "",
  );
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  const threads = useMemo(() => {
    const text = query.trim();
    if (!text) return data.threads;
    return data.threads.filter(
      (thread) => thread.studentName.includes(text) || (thread.subject ?? "").includes(text),
    );
  }, [data.threads, query]);

  const active =
    data.threads.find((thread) => thread.id === activeId) ?? data.threads[0] ?? null;

  // با باز شدن گفتگو، پیام‌های آن خوانده‌شده می‌شوند و از اعلان‌ها حذف می‌گردند.
  const activeThreadId = active?.id ?? "";
  const activeUnread = active?.unread ?? 0;
  useEffect(() => {
    if (!activeThreadId || activeUnread <= 0) return;
    let cancelled = false;
    markConversationRead(activeThreadId).then((result) => {
      if (!cancelled && result.ok) router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [activeThreadId, activeUnread, router]);

  function send(event) {
    event.preventDefault();
    if (!active) return;
    if (!message.trim() && !file) return;

    startTransition(async () => {
      let attachment;
      if (file) {
        setUploading(true);
        const uploaded = await uploadChatFile(file, viewerId, "coach");
        setUploading(false);
        if (!uploaded.ok) {
          toast.error(uploaded.error);
          return;
        }
        attachment = { url: uploaded.url, name: uploaded.name, type: uploaded.type };
      }

      const text = message;
      const result = await sendCoachMessage(active.id, text, attachment);
      if (result.ok) {
        setMessage("");
        setFile(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  if (data.threads.length === 0) {
    return (
      <div className="space-y-5">
        <AdminPageHead eyebrow="ارتباط" title="گفتگوها" />
        <div className="admin-card">
          <EmptyState
            title="گفتگویی وجود ندارد"
            text="وقتی دانشجویی از داشبورد خودش پیام بفرستد، گفتگو اینجا ساخته می‌شود."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="ارتباط با دانشجویان"
        title="گفتگوها"
        subtitle="پیام‌های دانشجویان را ببین، عکس یا فایل بفرست و مستقیم پاسخ بده."
        actions={
          <span className="admin-chip m-auto">
            <IconCalendarStats size={14} stroke={1.9} />
            {faNum(data.threads.length)} گفتگوی فعال
          </span>
        }
      />

      <div className="admin-chat-grid">
        {/* فهرست گفتگوها */}
        <aside className="admin-card admin-chat-list">
          <div className="admin-search-inline mb-3">
            <IconSearch size={16} stroke={1.8} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جستجوی گفتگو…"
              aria-label="جستجوی گفتگو"
            />
          </div>

          <div className="admin-chat-threads">
            {threads.map((thread) => {
              const last = thread.messages.at(-1);
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setActiveId(thread.id)}
                  data-active={thread.id === active?.id ? "true" : "false"}
                  className="admin-thread"
                >
                  <AdminAvatar name={thread.studentName} src={thread.avatarUrl} size={42} />
                  <span className="min-w-0 flex-1 text-right">
                    <span className="admin-thread-top">
                      <span className="admin-thread-name">{thread.studentName}</span>
                      <span className="admin-thread-time">
                        {last
                          ? `${isoToJalaliTehran(last.at)} · ${isoToTehranTime(last.at)}`
                          : "—"}
                      </span>
                    </span>
                    <span className="admin-thread-preview">
                      {last?.body || (last?.attachmentUrl ? "فایل پیوست" : "بدون پیام")}
                    </span>
                  </span>
                  {thread.unread > 0 && (
                    <span className="admin-thread-unread">{faNum(thread.unread)}</span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* گفتگو */}
        <section className="admin-card admin-chat-thread">
          {active ? (
            <>
              <header className="admin-chat-head">
                <AdminAvatar name={active.studentName} src={active.avatarUrl} size={44} ring />
                <div className="min-w-0">
                  <p className="admin-detail-name">{active.studentName}</p>
                  <p className="admin-detail-goal">
                    {active.subject ?? "گفتگوی اختصاصی"}
                  </p>
                </div>
                <StatusBadge tone="on">آنلاین</StatusBadge>
              </header>

              <div className="admin-chat-body">
                {active.messages[0] && (
                  <p className="admin-chat-date">
                    {isoToJalaliTehran(active.messages[0].at)}
                  </p>
                )}

                {active.messages.length === 0 && (
                  <p className="admin-empty-text">هنوز پیامی رد و بدل نشده است.</p>
                )}

                {active.messages.map((item) => (
                  <div
                    key={item.id}
                    className={`admin-bubble ${item.role === "coach" ? "is-coach" : "is-student"}`}
                  >
                    {item.role === "student" && (
                      <AdminAvatar name={active.studentName} src={active.avatarUrl} size={30} />
                    )}
                    <div className="admin-bubble-body">
                      {item.body && <p>{item.body}</p>}
                      {item.attachmentUrl && (
                        <a
                          href={item.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="admin-bubble-file"
                        >
                          {item.attachmentType?.startsWith("image/") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.attachmentUrl}
                              alt={item.attachmentName ?? "پیوست"}
                              className="admin-bubble-image"
                            />
                          ) : (
                            <span className="admin-bubble-file-row">
                              <IconDownload size={15} stroke={1.9} />
                              {item.attachmentName ?? "دانلود فایل"}
                            </span>
                          )}
                        </a>
                      )}
                      <span className="admin-bubble-time">{isoToTehranTime(item.at)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={send} className="admin-chat-composer">
                <label
                  className="admin-icon-btn admin-attach-btn"
                  aria-label="پیوست فایل"
                  title="پیوست عکس یا فایل"
                >
                  <IconPaperclip size={18} stroke={1.8} />
                  <input
                    type="file"
                    hidden
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  />
                </label>
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="پیام خود را اینجا بنویسید…"
                  aria-label="متن پیام"
                />
                <button
                  type="submit"
                  className="admin-send-btn"
                  disabled={pending || uploading || (!message.trim() && !file)}
                  aria-label="ارسال پیام"
                >
                  <IconSend size={18} stroke={1.9} />
                </button>
              </form>

              {file && (
                <div className="admin-attach-chip">
                  <IconPaperclip size={14} stroke={1.9} />
                  <span className="min-w-0 truncate">{file.name}</span>
                  {uploading && <span>· در حال آپلود…</span>}
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="admin-icon-btn admin-icon-btn-sm"
                    aria-label="حذف پیوست"
                  >
                    <IconX size={13} stroke={2} />
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState title="یک گفتگو را انتخاب کن" />
          )}
        </section>

        {/* جزئیات دانشجو */}
        {active && (
          <aside className="space-y-4">
            <section className="admin-card admin-chat-profile">
              <AdminAvatar name={active.studentName} src={active.avatarUrl} size={82} ring />
              <p className="admin-detail-name">{active.studentName}</p>
              <p className="admin-detail-goal">
                {active.goal ? GOAL_LABELS[active.goal] : "بدون هدف ثبت‌شده"}
              </p>
              <div className="admin-chat-profile-meta">
                <span className="admin-chip">
                  <IconBarbell size={13} stroke={1.9} />
                  {active.programTitle ?? "بدون برنامه"}
                </span>
                <span className="admin-chip">
                  <IconApple size={13} stroke={1.9} />
                  رژیم اختصاصی
                </span>
              </div>
              <MiniBar label="تعهد تمرین" value={active.adherence ?? 0} />
            </section>

            <section className="admin-card">
              <h2 className="admin-card-title mb-3">
                <IconTargetArrow size={16} stroke={1.9} />
                عملیات سریع
              </h2>
              <div className="admin-quick-actions">
                <Link href="/admin/dashboard/programs" className="admin-quick">
                  <IconBarbell size={17} stroke={1.8} />
                  مشاهده‌ی برنامه
                </Link>
                <Link href="/admin/dashboard/nutrition" className="admin-quick">
                  <IconApple size={17} stroke={1.8} />
                  برنامه‌ی غذایی
                </Link>
                <Link href="/admin/dashboard/reports" className="admin-quick">
                  <IconCalendarStats size={17} stroke={1.8} />
                  گزارش هفتگی
                </Link>
              </div>
              <Link
                href="/admin/dashboard/students"
                className="admin-btn admin-btn-ghost w-full mt-3"
              >
                پروفایل دانشجو
                <IconChevronLeft size={15} stroke={2} />
              </Link>
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
