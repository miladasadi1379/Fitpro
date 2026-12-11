"use client";

/** بخش خرید رژیم: ثبت سفارش یا افزودن به سبد. */

import Link from "next/link";
import { toast } from "sonner";
import {
  IconCheck,
  IconSalad,
  IconShoppingBag,
  IconTrash,
} from "@tabler/icons-react";

import { addToCart, removeFromCart, useCart } from "@/src/lib/cart";

/** دکمه‌های افزودن به سبد و خرید رژیم. */
export function DietPurchase({
  id,
  title,
  purchased,
}: {
  id: string;
  title: string;
  purchased: boolean;
}) {
  const cart = useCart();
  const key = `diet-${id}`;
  const inCart = cart.some((item) => item.key === key);

  if (purchased) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--hero-accent)] px-4 py-2.5 text-xs font-bold text-[var(--hero-accent-ink)]">
          <IconCheck size={15} stroke={2.4} />
          خریداری شده
        </span>
        <Link
          href="/dashboard/nutrition"
          className="dash-control inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
        >
          <IconSalad size={15} stroke={1.9} />
          رژیم من
        </Link>
      </div>
    );
  }

  if (inCart) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--dash-chip-bg)] px-4 py-2.5 text-xs font-bold text-[var(--dash-chip-ink)] ring-1 ring-[var(--dash-line)]">
          <IconCheck size={15} stroke={2.4} />
          در سبد خرید
        </span>
        <button
          type="button"
          onClick={() => removeFromCart(key)}
          aria-label="حذف از سبد خرید"
          className="dash-control inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
        >
          <IconTrash size={15} stroke={1.9} />
          حذف
        </button>
        <Link
          href="/shop#shop-cart"
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
        >
          <IconShoppingBag size={15} stroke={2} />
          رفتن به سبد
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => {
          const added = addToCart({
            key,
            type: "diet",
            id,
            title,
            price: 0,
            coverUrl: null,
          });
          if (added) toast.success("به سبد خرید اضافه شد.");
          else toast.info("این رژیم از قبل در سبد خرید است.");
        }}
        className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
      >
        <IconShoppingBag size={15} stroke={2} />
        افزودن به سبد خرید
      </button>
    </div>
  );
}
