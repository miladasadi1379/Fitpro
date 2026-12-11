"use client"

/** دکمه‌ی تغییر تم؛ در نوبار موبایل نوشته‌ی «تم» هم زیر آیکون می‌آید. */

import { IconMoon, IconSun } from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { useMounted } from "@/src/lib/use-mounted"

type ModeToggleProps = {
    className?: string
    iconClassName?: string
    // نوشته‌ی اختیاری زیر آیکون تا با بقیه‌ی آیتم‌های نوبار موبایل یکسان شود
    label?: string
}

export function ModeToggle({
    className = "max-sm:size-10 md:size-13",
    iconClassName = "size-5 md:size-8",
    label,
}: ModeToggleProps = {}) {
    const { setTheme, resolvedTheme } = useTheme()

    // تم ذخیره‌شده فقط در مرورگر معلوم است؛ تا پایان mount همان خروجی سرور
    // (حالت روشن) رندر می‌شود تا خطای hydration پیش نیاید
    const mounted = useMounted()
    const isDark = mounted && resolvedTheme === "dark"

    return (
        <Button
            variant='link'
            aria-label={isDark ? 'حالت روشن' : 'حالت تیره'}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className={`nav-btn ${className} rounded-4xl shrink-0 focus:outline-none focus-visible:ring-0 active:bg-transparent btn-theme`}>
            {isDark
                ? <IconSun className={iconClassName} />
                : <IconMoon className={iconClassName} />}
            {label && <span>{label}</span>}
        </Button>
    )
}
