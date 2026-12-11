"use client";

/** کلاینت پشتیبانی: فهرست تیکت‌ها، گفتگو، پاسخ و تغییر وضعیت. */

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  IconCheck,
  IconClock,
  IconFolderOpen,
  IconLifebuoy,
  IconSearch,
  IconSend,
  IconTicket,
} from "@tabler/icons-react";
import {
  AdminAvatar,
  AdminPageHead,
  EmptyState,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import {
  replySupportTicket,
  setAdminSupportStatus,
} from "@/src/lib/admin/actions";
import { faNum, isoToJalaliTehran, isoToTehranTime } from "@/src/lib/dashboard/date";

const STATUS_META = {
  open: { label: "باز", tone: "green" },
  pending: { label: "در حال بررسی", tone: "amber" },
  closed: { label: "بسته", tone: "muted" },
};

const STATUS_VALUES = ["open", "pending", "closed"];

const TABS = ["همه", "باز", "در حال بررسی", "بسته"];

const tabFilter = {
  همه: null,
  باز: "open",
  "در حال بررسی": "pending",
  بسته: "closed",
};

export function SupportClient({ data, initialTicketId = "" }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("همه");
  const [activeId, setActiveId] = useState(
    () =>
      data.tickets.find((ticket) => ticket.id === initialTicketId)?.id ??
      data.tickets[0]?.id ??
      "",
  );
  const [reply, setReply] = useState("");
  const [pending, startTransition] = useTransition();

  const tickets = useMemo(() => {
    const text = query.trim();
    const filter = tabFilter[tab];
    return data.tickets.filter((ticket) => {
      if (filter && ticket.status !== filter) return false;
      if (!text) return true;
      return (
        ticket.subject.includes(text) ||
        ticket.code.toLowerCase().includes(text.toLowerCase()) ||
        ticket.userName.includes(text)
      );
    });
  }, [data.tickets, query, tab]);

  const active = data.tickets.find((ticket) => ticket.id === activeId) ?? tickets[0] ?? null;

  const { stats } = data;

  function sendReply(event) {
    event.preventDefault();
    if (!active || !reply.trim()) return;
    startTransition(async () => {
      const result = await replySupportTicket(active.id, reply.trim());
      if (result.ok) {
        setReply("");
        toast.success("پاسخ ارسال شد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function changeStatus(ticketId, status) {
    startTransition(async () => {
      const result = await setAdminSupportStatus(ticketId, status);
      if (result.ok) {
        toast.success("وضعیت تیکت تغییر کرد.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="مدیریت پشتیبانی"
        title="تیکت‌های پشتیبانی"
        subtitle="تیکت‌های کاربران را ببین، پاسخ بده و وضعیت آن‌ها را تغییر بده."
        actions={
          <span className="admin-chip m-auto">
            <IconTicket size={14} stroke={1.9} />
            {faNum(stats.total)} تیکت
          </span>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconTicket} label="کل تیکت‌ها" value={faNum(stats.total)} />
        <StatCard icon={IconFolderOpen} label="باز" value={faNum(stats.open)} tone="amber" />
        <StatCard icon={IconClock} label="در حال بررسی" value={faNum(stats.pending)} tone="blue" />
        <StatCard icon={IconCheck} label="بسته‌شده" value={faNum(stats.closed)} tone="muted" />
      </div>

      {data.tickets.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="هنوز تیکتی نیست"
            text="وقتی کاربر از بخش «پشتیبانی» تیکت ثبت کند، اینجا نمایش داده می‌شود."
          />
        </div>
      ) : (
        <div className="grid gap-2">
          {/* فهرست تیکت‌ها */}
          <aside className="admin-card ">
            <div className="admin-search-inline mb-3">
              <IconSearch size={16} stroke={1.8} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جستجوی تیکت، کاربر یا کد…"
                aria-label="جستجوی تیکت"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {TABS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  data-active={tab === item ? "true" : "false"}
                  style={
                    tab === item
                      ? { background: "var(--admin-green)", color: "#fff", borderColor: "var(--admin-green)" }
                      : undefined
                  }
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="admin-chat-threads">
              {tickets.map((ticket) => {
                const last = ticket.messages.at(-1);
                const meta = STATUS_META[ticket.status];
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setActiveId(ticket.id)}
                    data-active={active?.id === ticket.id ? "true" : "false"}
                    className="admin-thread"
                  >
                    <AdminAvatar name={ticket.userName} src={ticket.userAvatarUrl} size={42} />
                    <span className="min-w-0 flex-1 text-right">
                      <span className="admin-thread-top">
                        <span className="admin-thread-name">{ticket.subject}</span>
                        <span className="admin-thread-time">
                          {ticket.lastMessageAt
                            ? `${isoToJalaliTehran(ticket.lastMessageAt)} · ${isoToTehranTime(ticket.lastMessageAt)}`
                            : "—"}
                        </span>
                      </span>
                      <span className="admin-thread-preview">
                        {ticket.userName} · {ticket.code} · {ticket.category}
                      </span>
                      <span className="admin-thread-preview">
                        {last?.body || "بدون پیام"}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1 shrink-0">
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      {ticket.unread > 0 && (
                        <span className="admin-thread-unread">{faNum(ticket.unread)}</span>
                      )}
                    </span>
                  </button>
                );
              })}
              {tickets.length === 0 && (
                <p className="admin-empty-text">در این وضعیت تیکتی نیست.</p>
              )}
            </div>
          </aside>

          {/* گفتگوی تیکت */}
          <section className="admin-card admin-chat-thread">
            {active ? (
              <>
                <header className="admin-chat-head">
                  <AdminAvatar name={active.userName} src={active.userAvatarUrl} size={44} ring />
                  <div className="min-w-0">
                    <p className="admin-detail-name">{active.subject}</p>
                    <p className="admin-detail-goal">
                      {active.userName} · {active.code} · {active.category}
                    </p>
                  </div>
                  <StatusBadge tone={STATUS_META[active.status].tone}>
                    {STATUS_META[active.status].label}
                  </StatusBadge>
                </header>

                <div className="admin-chat-body">
                  {active.messages[0] && (
                    <p className="admin-chat-date">
                      {isoToJalaliTehran(active.messages[0].at)}
                    </p>
                  )}

                  {active.messages.length === 0 && (
                    <p className="admin-empty-text">هنوز پیامی در این تیکت نیست.</p>
                  )}

                  {active.messages.map((item) => (
                    <div
                      key={item.id}
                      className={`admin-bubble ${item.role === "support" ? "is-coach" : "is-student"}`}
                    >
                      {item.role === "user" && (
                        <AdminAvatar name={active.userName} src={active.userAvatarUrl} size={30} />
                      )}
                      <div className="admin-bubble-body">
                        <p className="admin-bubble-author">{item.authorName}</p>
                        <p>{item.body}</p>
                        <span className="admin-bubble-time">
                          {isoToJalaliTehran(item.at)} · {isoToTehranTime(item.at)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendReply} className="admin-chat-composer">
                  <input
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder="پاسخ پشتیبانی را اینجا بنویسید…"
                    aria-label="متن پاسخ"
                  />
                  <button
                    type="submit"
                    className="admin-send-btn"
                    disabled={pending || !reply.trim()}
                    aria-label="ارسال پاسخ"
                  >
                    <IconSend size={18} stroke={1.9} />
                  </button>
                </form>
              </>
            ) : (
              <EmptyState title="یک تیکت را انتخاب کن" />
            )}
          </section>

          {/* جزئیات و عملیات */}
          {active && (
            <aside className=" space-y-4">
              <section className="admin-card admin-chat-profile">
                <AdminAvatar name={active.userName} src={active.userAvatarUrl} size={82} ring />
                <p className="admin-detail-name">{active.userName}</p>
                <p className="admin-detail-goal">
                  {active.category} · {active.code}
                </p>
                <div className="admin-chat-profile-meta">
                  <span className="admin-chip">
                    <IconTicket size={13} stroke={1.9} />
                    {faNum(active.messageCount)} پیام
                  </span>
                  <span className="admin-chip">
                    <IconClock size={13} stroke={1.9} />
                    {isoToJalaliTehran(active.createdAt)} · {isoToTehranTime(active.createdAt)}
                  </span>
                </div>
              </section>

              <section className="admin-card">
                <h2 className="admin-card-title mb-3">
                  <IconLifebuoy size={16} stroke={1.9} />
                  وضعیت تیکت
                </h2>
                <div className="flex flex-col gap-2">
                  {STATUS_VALUES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={pending || active.status === status}
                      onClick={() => changeStatus(active.id, status)}
                      className="admin-btn admin-btn-ghost justify-center disabled:opacity-50"
                    >
                      <StatusBadge tone={STATUS_META[status].tone}>
                        {STATUS_META[status].label}
                      </StatusBadge>
                      {active.status === status ? "وضعیت فعلی" : "تغییر وضعیت"}
                    </button>
                  ))}
                </div>
              </section>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
