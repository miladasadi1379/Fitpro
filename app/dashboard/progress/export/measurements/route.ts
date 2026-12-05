import { NextResponse } from "next/server";

import { createClient } from "@/src/utils/supabase/server";
import type { BodyMeasurementRow } from "@/src/lib/dashboard/types";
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
    .from("body_measurements")
    .select("*")
    .eq("user_id", user.id)
    .order("measured_on", { ascending: true });

  const rows = (data as BodyMeasurementRow[] | null) ?? [];

  const header = [
    "تاریخ",
    "وزن kg",
    "دور کمر",
    "دور سینه",
    "دور بازو",
    "دور ران",
    "دور باسن",
    "یادداشت",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        isoToJalali(r.measured_on),
        r.weight_kg ?? "",
        r.waist_cm ?? "",
        r.chest_cm ?? "",
        r.arm_cm ?? "",
        r.thigh_cm ?? "",
        r.hip_cm ?? "",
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
      "Content-Disposition": `attachment; filename="measurements.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
