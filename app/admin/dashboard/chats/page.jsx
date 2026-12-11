/** صفحه‌ی چت‌های ادمین؛ داده را از سرور می‌گیرد و به کلاینت می‌دهد. */

import { Suspense } from "react";
import { getAdminChatPage, getAdminViewer } from "@/src/lib/admin/queries";
import { ChatsClient } from "./chats-client";
import { connection } from 'next/server';

export const metadata = {
  title: "گفتگوها",
  description: "گفتگوی مستقیم مربی با دانشجویان و ارسال فایل",
};

export default function AdminChatsPage({ searchParams }) {
  return (
    <Suspense fallback={<div className="admin-skeleton-card" />}>
      <ChatsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ChatsContent({ searchParams }) {
  await connection(); // رندر در زمان درخواست، داخل Suspense
  const [params, data, viewer] = await Promise.all([
    searchParams,
    getAdminChatPage(),
    getAdminViewer(),
  ]);
  const student = typeof params.student === "string" ? params.student : "";
  return <ChatsClient data={data} initialStudentId={student} viewerId={viewer?.id ?? ""} />;
}

