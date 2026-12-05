"use client";

import * as React from "react";
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { IconAlertTriangle } from "@tabler/icons-react";
import { cn } from "cn";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  pendingLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
};

/**
 * دیالوگ تأیید (AlertDialog) — برای کارهای برگشت‌ناپذیر مثل حذف.
 * با کلیک روی پس‌زمینه بسته نمی‌شود تا کاربر ناخواسته تأیید/لغو نکند.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "تأیید",
  cancelLabel = "انصراف",
  pending = false,
  pendingLabel = "در حال انجام…",
  tone = "danger",
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />

        <AlertDialogPrimitive.Popup
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[var(--dash-line)] bg-[var(--dash-surface)] p-5 text-start shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] outline-none transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                tone === "danger"
                  ? "bg-red-500/10 text-red-500"
                  : "bg-[var(--dash-chip-bg)] text-[var(--hero-accent)]"
              )}
            >
              <IconAlertTriangle size={20} stroke={1.9} />
            </span>

            <div className="min-w-0 flex-1">
              <AlertDialogPrimitive.Title className="dash-heading text-sm font-extrabold">
                {title}
              </AlertDialogPrimitive.Title>
              {description && (
                <AlertDialogPrimitive.Description className="dash-muted mt-1.5 text-[11.5px] leading-relaxed">
                  {description}
                </AlertDialogPrimitive.Description>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <AlertDialogPrimitive.Close
              className="dash-control rounded-xl px-4 py-2 text-[11.5px] font-bold transition hover:bg-[var(--dash-chip-bg)] disabled:opacity-50"
              disabled={pending}
            >
              {cancelLabel}
            </AlertDialogPrimitive.Close>

            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className={cn(
                "rounded-xl px-4 py-2 text-[11.5px] font-bold transition disabled:cursor-not-allowed disabled:opacity-60",
                tone === "danger"
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "btn-primary"
              )}
            >
              {pending ? pendingLabel : confirmLabel}
            </button>
          </div>
        </AlertDialogPrimitive.Popup>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
