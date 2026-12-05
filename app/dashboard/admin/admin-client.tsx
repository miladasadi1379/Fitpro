"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IconUsers, IconBarbell, IconShoppingBag, IconTrophy } from "@tabler/icons-react";

import {
  adminAssignProgram,
  adminGenerateWeeklyReport,
  adminSetCoachNote,
  adminSetOrderStatus,
  adminSetProgramPublished,
  adminSetUserRole,
} from "@/src/lib/dashboard/actions";
import { faNum, formatToman, isoToJalali } from "@/src/lib/dashboard/date";
import type { AdminData } from "@/src/lib/dashboard/queries";
import { PublishPanel } from "./publish-forms";

const orderStatusLabels: Record<string, string> = {
  active: "فعال",
  waiting: "در انتظار",
  done: "انجام شده",
  cancelled: "لغو شده",
};

export function AdminClient({ data }: { data: AdminData }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, msg = "ذخیره شد.") {
    startTransition(async () => {
      const result = await fn();
      if (result.ok) { toast.success(msg); router.refresh(); }
      else toast.error(result.error ?? "انجام نشد.");
    });
  }

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="dash-heading text-xl md:text-2xl font-extrabold">پنل مربی/ادمین</h2>
          <p className="dash-muted text-xs md:text-sm mt-1.5">مدیریت کاربران، اختصاص برنامه، یادداشت مربی، سفارش‌ها و گزارش‌ها</p>
        </div>
      </section>

      <PublishPanel />

      {/* کاتالوگ برنامه‌ها */}
      <section>
        <h3 className="dash-heading mb-3 flex items-center gap-2 text-base font-bold"><IconBarbell size={18} /> برنامه‌های کاتالوگ</h3>
        <div className="dash-card overflow-hidden rounded-2xl">
          {data.programs.length === 0 ? (
            <p className="dash-muted p-5 text-xs">برنامه‌ای نیست.</p>
          ) : data.programs.map((p, i) => (
            <div key={p.id} className={`flex flex-wrap items-center justify-between gap-3 p-4 ${i !== data.programs.length - 1 ? "border-b border-[var(--dash-line)]" : ""}`}>
              <div>
                <p className="dash-heading text-sm font-bold">{p.title}</p>
                <p className="dash-muted text-[11px]">{p.coach_name ?? "—"} · {formatToman(p.price_toman)} · {p.is_published ? "منتشرشده" : "پیش‌نویس"}</p>
              </div>
              <button
                onClick={() => run(() => adminSetProgramPublished({ programId: p.id, published: !p.is_published }))}
                className="dash-control rounded-lg px-3 py-1.5 text-[11px] font-bold"
              >
                {p.is_published ? "لغو انتشار" : "انتشار"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* کاربران */}
      <section>
        <h3 className="dash-heading mb-3 flex items-center gap-2 text-base font-bold"><IconUsers size={18} /> کاربران</h3>
        <div className="dash-card overflow-hidden rounded-2xl">
          {data.users.map((u, i) => (
            <UserRow key={u.id} user={u} programs={data.programs} index={i} total={data.users.length} run={run} />
          ))}
        </div>
      </section>

      {/* برنامه‌های اختصاص‌یافته + یادداشت مربی + گزارش */}
      <section>
        <h3 className="dash-heading mb-3 flex items-center gap-2 text-base font-bold"><IconTrophy size={18} /> برنامه‌های کاربران</h3>
        <div className="dash-card overflow-hidden rounded-2xl">
          {data.userPrograms.length === 0 ? (
            <p className="dash-muted p-5 text-xs">برنامه‌ی اختصاص‌یافته‌ای نیست.</p>
          ) : data.userPrograms.map((up, i) => (
            <CoachNoteRow key={up.id} up={up} index={i} total={data.userPrograms.length} run={run} />
          ))}
        </div>
      </section>

      {/* سفارش‌ها */}
      <section>
        <h3 className="dash-heading mb-3 flex items-center gap-2 text-base font-bold"><IconShoppingBag size={18} /> سفارش‌ها</h3>
        <div className="dash-card overflow-hidden rounded-2xl">
          {data.orders.length === 0 ? (
            <p className="dash-muted p-5 text-xs">سفارشی نیست.</p>
          ) : data.orders.map((o, i) => (
            <div key={o.id} className={`flex flex-wrap items-center justify-between gap-3 p-4 ${i !== data.orders.length - 1 ? "border-b border-[var(--dash-line)]" : ""}`}>
              <div>
                <p className="dash-heading text-sm font-bold">{o.title}</p>
                <p className="dash-muted text-[11px]">{o.code} · {isoToJalali(o.placed_on)} · {formatToman(o.price_toman)}</p>
              </div>
              <select
                value={o.status}
                onChange={(e) => run(() => adminSetOrderStatus({ orderId: o.id, status: e.target.value as "active" | "waiting" | "done" | "cancelled" }))}
                className="dash-control rounded-lg px-2 py-1.5 text-[11px]"
              >
                {Object.entries(orderStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function UserRow({
  user, programs, index, total, run,
}: {
  user: AdminData["users"][number];
  programs: AdminData["programs"];
  index: number;
  total: number;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, msg?: string) => void;
}) {
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 p-4 ${index !== total - 1 ? "border-b border-[var(--dash-line)]" : ""}`}>
      <div className="min-w-0">
        <p className="dash-heading text-sm font-bold">{user.full_name ?? "بدون نام"}</p>
        <p className="dash-muted text-[11px]">
          {user.goal ?? "—"} · {user.onboarded ? "پرسشنامه کامل" : "پرسشنامه ناقص"} · نقش: {user.role ?? "user"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select value={programId} onChange={(e) => setProgramId(e.target.value)} className="dash-control rounded-lg px-2 py-1.5 text-[11px]">
          {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button
          onClick={() => programId && run(() => adminAssignProgram({ userId: user.id, programId }), "برنامه اختصاص یافت.")}
          className="btn-primary rounded-lg px-3 py-1.5 text-[11px] font-bold"
        >
          اختصاص برنامه
        </button>
        <button
          onClick={() => run(() => adminGenerateWeeklyReport(user.id), "گزارش ساخته شد.")}
          className="dash-control rounded-lg px-3 py-1.5 text-[11px] font-bold"
        >
          گزارش هفته
        </button>
        <select
          value={user.role ?? "user"}
          onChange={(e) => run(() => adminSetUserRole({ userId: user.id, role: e.target.value as "user" | "coach" | "admin" }))}
          className="dash-control rounded-lg px-2 py-1.5 text-[11px]"
        >
          <option value="user">user</option>
          <option value="coach">coach</option>
          <option value="admin">admin</option>
        </select>
      </div>
    </div>
  );
}

function CoachNoteRow({
  up, index, total, run,
}: {
  up: AdminData["userPrograms"][number];
  index: number;
  total: number;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, msg?: string) => void;
}) {
  const [note, setNote] = useState(up.coach_note ?? "");

  return (
    <div className={`flex flex-col gap-2 p-4 ${index !== total - 1 ? "border-b border-[var(--dash-line)]" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="dash-heading text-sm font-bold">{up.title}</p>
        <span className="dash-muted text-[11px]">
          {up.status} · {faNum(up.adherence_pct ?? 0)}٪ پایبندی
        </span>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="یادداشت مربی…"
          className="dash-control flex-1 rounded-lg px-3 py-2 text-xs"
        />
        <button
          onClick={() => run(() => adminSetCoachNote({ userProgramId: up.id, note }), "یادداشت ذخیره شد.")}
          className="btn-primary rounded-lg px-3 py-2 text-[11px] font-bold"
        >
          ذخیره
        </button>
      </div>
    </div>
  );
}
