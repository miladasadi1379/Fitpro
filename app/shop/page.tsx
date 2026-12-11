/** صفحه فروشگاه: دوره‌ها و رژیم‌ها. */
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { getShopData, getUserPurchases } from "@/src/lib/dashboard/queries";
import { ShopClient } from "./shop-client";
import { ShopSkeleton } from "./shop-skeleton";
import { pageMetadata } from "@/src/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "فروشگاه برنامه‌های تمرینی و رژیم",
  description:
    "خرید دوره‌های تمرینی و رژیم‌های غذایی فیت‌پرو؛ برنامه‌های منتشرشده با جزئیات کامل، سطح و قیمت مشخص.",
  path: "/shop",
});

/** خواندن دوره‌ها و رژیم‌های منتشرشده برای فروشگاه. */
export default function ShopPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopContent />
    </Suspense>
  );
}

async function ShopContent() {
  await connection();
  const [data, userPurchases] = await Promise.all([
    getShopData(),
    getUserPurchases(),
  ]);
  return <ShopClient data={data} userPurchases={userPurchases} />;
}
