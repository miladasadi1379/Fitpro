import { NextResponse } from "next/server";

import { createClient } from "@/src/utils/supabase/server";
import type { WeeklyReportRow } from "@/src/lib/dashboard/types";
import { isoToJalali } from "@/src/lib/dashboard/date";

function csvCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("unauthorized", { status: 401 });

  const { data } = await supabase
    .from("weekly_reports")
    .select("*")
    .eq("user_id", user.id)
    .order("week_started_on", { ascending: true });

  const rows = (data as WeeklyReportRow[] | null) ?? [];

  const header = ["هفته", "شروع هفته", "وزن kg", "پایبندی %", "کالری میانگین", "یادداشت"];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.week_no,
        isoToJalali(r.week_started_on),
        r.weight_kg ?? "",
        r.adherence_pct ?? "",
        r.avg_calories ?? "",
        r.note ?? "",
      ]
        .map(csvCell)
        .join(",")
    );
  }

  const csv = "\uFEFF" + lines.join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="weekly-reports.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
