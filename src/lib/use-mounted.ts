"use client";

/**
 * «آیا صفحه در مرورگر mount شده است؟»
 * سرور و اولین رندر کلاینت مقدار false می‌گیرند تا خروجی HTML یکی بماند
 * (بدون خطای hydration)؛ بعد از hydration مقدار true می‌شود.
 * برای مقدارهایی که فقط در مرورگر معلوم‌اند (تم ذخیره‌شده، localStorage).
 */
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export function useMounted() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
