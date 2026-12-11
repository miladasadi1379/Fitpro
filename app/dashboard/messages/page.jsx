/** صفحه‌ی پیام‌های کاربر. */

import { Suspense } from "react";
import { getStudentChat } from "@/src/lib/dashboard/chat";
import { getViewer } from "@/src/lib/dashboard/queries";
import { MessagesClient } from "./messages-client";
import { connection } from 'next/server';

export const metadata = {
  title: "پیام‌ها",
  description: "گفتگوی مستقیم با مربی و تیم پشتیبانی باشگاه",
};

export default function DashboardMessagesPage() {
  return (
    <Suspense
      fallback={<div className="admin-skeleton-card" />}
    >
      <MessagesContent />
    </Suspense>
  );
}

async function MessagesContent() {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const [chat, viewer] = await Promise.all([getStudentChat(), getViewer()]);
  return <MessagesClient chat={chat} viewerId={viewer?.id ?? ""} />;
}

