"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { IconCheck, IconChevronDown } from "@tabler/icons-react";
import { cn } from "cn";

export type SelectOption = {
  value: string;
  label: string;
};

type ThemedSelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  "aria-label"?: string;
};

/**
 * انتخابگر (Select) هم‌تم با پوسته‌ی پروژه — جایگزین <select> بومی که در حالت
 * تاریک/روشن ظاهر ناهماهنگ داشت. بر پایه‌ی Base UI ساخته شده و در RTL درست
 * کار می‌کند (کیبورد، فوکوس و دسترسی‌پذیری هم پشتیبانی می‌شود).
 */
export function ThemedSelect({
  value,
  onValueChange,
  options,
  placeholder = "انتخاب کنید",
  className,
  id,
  name,
  disabled,
  "aria-label": ariaLabel,
}: ThemedSelectProps) {
  return (
    <SelectPrimitive.Root
      items={options}
      value={value}
      onValueChange={(next) => onValueChange(next ?? "")}
      name={name}
      disabled={disabled}
      modal={false}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "group flex w-full items-center gap-2 rounded-lg border border-[var(--dash-line)] bg-[var(--dash-surface)] px-3 py-2 text-xs text-[var(--dash-heading)] transition outline-none",
          "hover:border-[color-mix(in_srgb,var(--hero-accent)_45%,var(--dash-line))]",
          "focus-visible:ring-2 focus-visible:ring-[var(--hero-accent)]",
          "data-popup-open:ring-2 data-popup-open:ring-[var(--hero-accent)]",
          disabled && "cursor-not-allowed opacity-60",
          className
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} className="truncate text-start" />
        <SelectPrimitive.Icon className="ms-auto flex shrink-0 items-center text-[var(--dash-muted)] transition-transform duration-200 group-data-popup-open:rotate-180">
          <IconChevronDown size={14} stroke={2} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          sideOffset={6}
          alignItemWithTrigger={false}
          className="z-50 isolate"
        >
          <SelectPrimitive.Popup
            className={cn(
              "z-50 min-w-[var(--anchor-width)] origin-[var(--transform-origin)] rounded-xl border border-[var(--dash-line)] bg-[var(--dash-surface)] p-1 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] outline-none",
              "transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            <SelectPrimitive.List className="max-h-64 overflow-y-auto overscroll-contain">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[11.5px] font-bold text-[var(--dash-heading)] outline-none select-none",
                    "data-[highlighted]:bg-[var(--dash-chip-bg)] data-[highlighted]:text-[var(--dash-chip-ink)]",
                    "data-[selected]:text-[var(--hero-accent)]"
                  )}
                >
                  <SelectPrimitive.ItemText className="min-w-0 truncate">
                    {option.label}
                  </SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="ms-auto flex shrink-0 items-center text-[var(--hero-accent)]">
                    <IconCheck size={13} stroke={2.4} />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
