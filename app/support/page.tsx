import { Suspense } from "react";

import { getSupportTickets, getViewer } from "@/src/lib/dashboard/queries";
import { PageSkeleton } from "@/src/components/main/dashboard/page-skeleton";
import { SupportClient } from "./support-client";

export default function SupportPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SupportContent />
    </Suspense>
  );
}

async function SupportContent() {
  const viewer = await getViewer();
  const tickets = viewer ? await getSupportTickets(viewer.id) : [];
  return <SupportClient tickets={tickets} />;
}
