"use client";

/** کلاینت پیام‌های کاربر با مربی. */

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  IconDownload,
  IconLeaf,
  IconPaperclip,
  IconSend,
  IconX,
} from "@tabler/icons-react";
import { sendStudentMessage, markStudentChatRead } from "@/src/lib/dashboard/chat";
import { uploadChatFile } from "@/src/lib/admin/upload";
import { isoToJalaliTehran, isoToTehranTime } from "@/src/lib/dashboard/date";

export function MessagesClient({ chat, viewerId }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  // پیام‌های مربی که دیده شدند، در دیتابیس ثبت می‌شوند و از اعلان‌ها پنهان می‌شوند.
  const lastCoachAt =
    chat?.messages.filter((item) => item.role === "coach").at(-1)?.at ?? "";
  const studentReadAt = chat?.studentReadAt ?? "";
  useEffect(() => {
    if (!lastCoachAt) return;
    if (studentReadAt && studentReadAt >= lastCoachAt) return;
    let cancelled = false;
    markStudentChatRead().then((result) => {
      if (!cancelled && result.ok) router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [lastCoachAt, studentReadAt, router]);

  if (!chat) {
    return (
      <div className="mx-auto w-full max-w-3xl rounded-3xl border border-white/50 bg-white/60 p-6 text-center BYekan text-sm text-neutral-700 shadow-xl backdrop-blur-2xl dark:border-white/10 dark:bg-white/5 dark:text-neutral-200">
        برای ارسال پیام وارد حساب شو
      </div>
    );
  }

  function send(event) {
    event.preventDefault();
    if (!message.trim() && !file) return;

    startTransition(async () => {
      let attachment;
      if (file) {
        setUploading(true);
        const uploaded = await uploadChatFile(file, viewerId, "student");
        setUploading(false);
        if (!uploaded.ok) {
          toast.error(uploaded.error);
          return;
        }
        attachment = { url: uploaded.url, name: uploaded.name, type: uploaded.type };
      }

      const text = message;
      const result = await sendStudentMessage(text, attachment);
      if (result.ok) {
        setMessage("");
        setFile(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 BYekan">
      <header className="rounded-3xl border border-white/50 bg-white/55 p-5 shadow-[0_18px_45px_rgba(21,138,82,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/5">
        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          ارتباط مستقیم
        </span>
        <h1 className="mt-1 text-xl font-extrabold text-neutral-900 dark:text-white">
          گفتگو با مربی
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          سلام! هر سؤالی درباره‌ی تمرین، تغذیه یا برنامه داری همین‌جا بپرس. می‌توانی عکس یا
          فایل هم بفرستی.
        </p>
        {chat.messages.length > 0 && (
          <p className="mt-2 text-[11px] font-bold text-neutral-500 dark:text-neutral-400">
            آخرین پیام: {isoToJalaliTehran(chat.messages.at(-1).at)} ·{" "}
            {isoToTehranTime(chat.messages.at(-1).at)}
          </p>
        )}
      </header>

      <section className="rounded-3xl border border-white/50 bg-white/60 p-4 shadow-[0_18px_45px_rgba(21,138,82,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/5">
        <div className="max-h-[55vh] space-y-3 overflow-y-auto px-1 py-2">
          {chat.messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
              هنوز پیامی نفرستاده‌ای؛ اولین پیام را بنویس.
            </p>
          ) : (
            chat.messages.map((item) => {
              const mine = item.role === "student";
              return (
                <div
                  key={item.id}
                  className={`flex ${mine ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-6 shadow-sm ${
                      mine
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-neutral-800 dark:bg-white/10 dark:text-neutral-100"
                    }`}
                  >
                    {!mine && (
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                        <IconLeaf size={12} stroke={2} />
                        مربی باشگاه
                      </p>
                    )}
                    {item.body && <p className="whitespace-pre-wrap">{item.body}</p>}
                    {item.attachmentUrl && (
                      <a
                        href={item.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`mt-2 block ${mine ? "text-emerald-50" : "text-emerald-700 dark:text-emerald-300"}`}
                      >
                        {item.attachmentType?.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.attachmentUrl}
                            alt={item.attachmentName ?? "پیوست"}
                            className="max-h-56 rounded-xl object-cover"
                          />
                        ) : (
                          <span className="flex items-center gap-1 text-xs font-bold underline">
                            <IconDownload size={14} />
                            {item.attachmentName ?? "دانلود فایل"}
                          </span>
                        )}
                      </a>
                    )}
                    <span className="mt-1 block text-[10px] opacity-70">
                      {isoToJalaliTehran(item.at)} · {isoToTehranTime(item.at)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {file && (
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
            <IconPaperclip size={14} />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            {uploading && <span>در حال آپلود…</span>}
            <button type="button" onClick={() => setFile(null)} aria-label="حذف پیوست">
              <IconX size={14} />
            </button>
          </div>
        )}

        <form onSubmit={send} className="mt-3 flex items-center gap-2">
          <label
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-emerald-200 text-emerald-700 transition hover:bg-emerald-50 dark:border-white/15 dark:text-emerald-300 dark:hover:bg-white/10"
            title="افزودن عکس یا فایل"
            aria-label="افزودن عکس یا فایل"
          >
            <IconPaperclip size={18} stroke={1.9} />
            <input
              type="file"
              hidden
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="پیامت را بنویس…"
            aria-label="متن پیام"
            className="h-11 min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 text-sm text-neutral-800 outline-none focus:border-emerald-500 dark:border-white/15 dark:bg-white/5 dark:text-white"
          />
          <button
            type="submit"
            disabled={pending || uploading || (!message.trim() && !file)}
            aria-label="ارسال پیام"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <IconSend size={18} stroke={1.9} />
          </button>
        </form>
      </section>
    </div>
  );
}
