"use client";

import { useSyncExternalStore } from "react";

export type CartItem = {
  key: string;
  type: "program" | "diet";
  id: string;
  title: string;
  price: number;
  coverUrl: string | null;
};

const STORAGE_KEY = "fitpro-cart-v1";
const EMPTY: CartItem[] = [];

let snapshot: CartItem[] = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function readStorage(): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed
      .filter((entry): entry is CartItem => {
        if (!entry || typeof entry !== "object") return false;
        const item = entry as Partial<CartItem>;
        return (
          typeof item.key === "string" &&
          (item.type === "program" || item.type === "diet") &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.price === "number"
        );
      })
      .map((item) => ({
        key: item.key,
        type: item.type,
        id: item.id,
        title: item.title,
        price: item.price,
        coverUrl: typeof item.coverUrl === "string" ? item.coverUrl : null,
      }));
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): CartItem[] {
  if (!hydrated && typeof window !== "undefined") {
    snapshot = readStorage();
    hydrated = true;
  }
  return snapshot;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: CartItem[]) {
  snapshot = next;
  hydrated = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // اگر حافظه‌ی مرورگر در دسترس نبود، سبد فقط در همین نشست می‌ماند
  }
  listeners.forEach((listener) => listener());
}

export function addToCart(item: CartItem) {
  const current = getSnapshot();
  if (current.some((entry) => entry.key === item.key)) return false;
  commit([...current, item]);
  return true;
}

export function removeFromCart(key: string) {
  const current = getSnapshot();
  if (!current.some((entry) => entry.key === key)) return;
  commit(current.filter((entry) => entry.key !== key));
}

export function clearCart() {
  commit([]);
}

export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useCartCount(): number {
  return useCart().length;
}
