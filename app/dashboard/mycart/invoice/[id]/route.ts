import { NextResponse } from "next/server";

import { createClient } from "@/src/utils/supabase/server";
import type { OrderItemRow, OrderRow } from "@/src/lib/dashboard/types";
import { formatToman, isoToJalali } from "@/src/lib/dashboard/date";

function csvCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("unauthorized", { status: 401 });

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!order) return new NextResponse("not found", { status: 404 });

  const { data: itemRows } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", id);

  const o = order as OrderRow;
  const items = (itemRows as OrderItemRow[] | null) ?? [];

  const lines: string[] = [];
  lines.push(["فاکتور فیت‌پرو"].map(csvCell).join(","));
  lines.push(["کد سفارش", o.code].map(csvCell).join(","));
  lines.push(["تاریخ", isoToJalali(o.placed_on)].map(csvCell).join(","));
  lines.push(["نوع", o.kind].map(csvCell).join(","));
  lines.push(["وضعیت", o.status].map(csvCell).join(","));
  lines.push(["روش پرداخت", o.payment_method ?? ""].map(csvCell).join(","));
  lines.push("");
  lines.push(["عنوان", "تعداد", "قیمت واحد (تومان)", "جمع (تومان)"].map(csvCell).join(","));
  for (const item of items) {
    lines.push(
      [
        item.title,
        item.quantity,
        item.unit_price_toman,
        item.quantity * item.unit_price_toman,
      ]
        .map(csvCell)
        .join(",")
    );
  }
  lines.push("");
  lines.push(["مجموع (تومان)", o.price_toman].map(csvCell).join(","));
  lines.push(["مجموع قابل نمایش", formatToman(o.price_toman)].map(csvCell).join(","));

  // BOM برای نمایش درست UTF-8 در اکسل
  const csv = "\uFEFF" + lines.join("\n");
  const filename = `invoice-${o.code}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
