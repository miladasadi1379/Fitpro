import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { getShopData, getUserPurchases } from "@/src/lib/dashboard/queries";
import { ShopClient } from "./shop-client";
import { ShopSkeleton } from "./shop-skeleton";

export const metadata: Metadata = {
  title: "فروشگاه برنامه‌ها | FitPro",
  description: "برنامه‌های تمرینی و رژیم‌های غذایی منتشرشده",
};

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
