/** صفحه‌ی گزارش هفتگی دانشجوها. */

import { Suspense } from "react";
import { connection } from 'next/server';
import {
  IconCalendarStats,
  IconChartHistogram,
  IconChevronDown,
  IconClock,
  IconUsers,
} from "@tabler/icons-react";
import { getAdminReportsPage } from "@/src/lib/admin/queries";
import {
  AdminPageHead,
  EmptyState,
  Pct,
  StatCard,
  StatusBadge,
} from "@/src/components/admin/ui";
import { faNum, isoToJalali } from "@/src/lib/dashboard/date";

export const metadata = {
  title: "گزارش‌ها",
  description: "گزارش هفتگی دانشجویان و روند فعالیت",
};

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <ReportsContent />
    </Suspense>
  );
}

async function ReportsContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const data = await getAdminReportsPage();
  const maxActivity = Math.max(1, ...data.studentActivity.map((row) => row.minutes));

  return (
    <div className="space-y-5">
      <AdminPageHead
        eyebrow="تحلیل عملکرد"
        title="گزارش‌ها"
        subtitle="خلاصه‌ی هفتگی دانشجویان و روند تمرین در هفته‌های گذشته."
      />

      <section className="admin-stats-grid">
        <StatCard
          icon={IconChartHistogram}
          label="گزارش‌های ثبت‌شده"
          value={faNum(data.stats.reports)}
          tone="green"
        />
        <StatCard
          icon={IconUsers}
          label="میانگین تعهد"
          value={<Pct value={data.stats.avgAdherence} />}
          tone="mint"
        />
        <StatCard
          icon={IconClock}
          label="مجموع دقایق تمرین"
          value={faNum(data.stats.totalMinutes)}
          tone="sky"
        />
        <StatCard
          icon={IconCalendarStats}
          label="منتشرشده"
          value={faNum(data.stats.published)}
          tone="amber"
        />
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2 className="admin-card-title">فعالیت هر دانشجو</h2>
          <span className="admin-chip">۸ هفته‌ی اخیر · دقایق تمرین</span>
        </div>

        {data.studentActivity.length === 0 ? (
          <EmptyState
            title="هنوز جلسه‌ای ثبت نشده است"
            text="با ثبت اولین تمرین دانشجویان، نمودار فعالیت اینجا پر می‌شود."
          />
        ) : (
          <ul className="admin-activity-list">
            {data.studentActivity.map((row) => (
              <li key={row.id}>
                <div className="admin-activity-head">
                  <span className="admin-activity-name">{row.name}</span>
                  <span className="admin-activity-value">
                    {faNum(row.minutes)} دقیقه · {faNum(row.sessions)} جلسه
                  </span>
                </div>
                <span className="admin-activity-track">
                  <span
                    className="admin-activity-fill"
                    style={{ width: `${Math.max(4, Math.round((row.minutes / maxActivity) * 100))}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="admin-report-legend">
          <span>
            <b>{faNum(data.doneSessions)}</b> جلسه انجام‌شده
          </span>
          <span>
            <b>{faNum(data.skippedSessions)}</b> جلسه از دست رفته
          </span>
          <span>
            <b>{faNum(data.stats.totalMinutes)}</b> دقیقه تمرین کل
          </span>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2 className="admin-card-title">گزارش‌های هفتگی دانشجویان</h2>
          <span className="admin-chip">برای دیدن جزئیات، هر ردیف را باز کن</span>
        </div>

        {data.reports.length === 0 ? (
          <EmptyState
            title="گزارشی ثبت نشده است"
            text="پس از پایان هفته‌ی برنامه‌ی دانشجویان، گزارش‌ها اینجا نمایش داده می‌شوند."
          />
        ) : (
          <div className="admin-acc">
            {data.reports.map((report) => (
              <details key={report.id} className="admin-acc-item">
                <summary className="admin-acc-head">
                  <span className="admin-acc-id">
                    <span className="admin-acc-name">{report.studentName}</span>
                    <span className="admin-acc-meta">
                      <span className="tabular-nums">هفته {faNum(report.weekNo)}</span>
                      <span className="tabular-nums">
                        شروع هفته: {isoToJalali(report.startedOn)}
                      </span>
                    </span>
                  </span>
                  <span className="admin-acc-side">
                    <StatusBadge tone={report.published ? "on" : "draft"}>
                      {report.published ? "منتشر شده" : "پیش‌نویس"}
                    </StatusBadge>
                    <IconChevronDown size={18} stroke={2} className="admin-acc-chevron" />
                  </span>
                </summary>

                <div className="admin-acc-body">
                  <div className="admin-acc-grid">
                    <div className="admin-acc-card">
                      <span className="admin-acc-card-label">وزن</span>
                      <span className="admin-acc-card-value tabular-nums">
                        {report.weightKg !== null
                          ? `${faNum(report.weightKg, 1)} کیلو`
                          : "—"}
                      </span>
                    </div>
                    <div className="admin-acc-card">
                      <span className="admin-acc-card-label">تعهد</span>
                      <span className="admin-acc-card-value tabular-nums">
                        {report.adherence !== null ? (
                          <Pct value={report.adherence} />
                        ) : (
                          "—"
                        )}
                      </span>
                    </div>
                    <div className="admin-acc-card">
                      <span className="admin-acc-card-label">کالری میانگین</span>
                      <span className="admin-acc-card-value tabular-nums">
                        {report.avgCalories !== null
                          ? `${faNum(report.avgCalories)} کیلوکالری`
                          : "—"}
                      </span>
                    </div>
                    <div className="admin-acc-card">
                      <span className="admin-acc-card-label">وضعیت انتشار</span>
                      <span className="admin-acc-card-value">
                        {report.published ? "منتشر شده" : "پیش‌نویس"}
                      </span>
                    </div>
                  </div>

                  {report.note && (
                    <div className="admin-acc-card admin-acc-card-wide">
                      <span className="admin-acc-card-label">یادداشت مربی</span>
                      <span className="admin-acc-card-value">{report.note}</span>
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
