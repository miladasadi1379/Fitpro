"use client"

import { IconMoon, IconSun } from "@tabler/icons-react"
import { useTheme, } from "next-themes"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"

type ModeToggleProps = {
    className?: string
    iconClassName?: string
}

export function ModeToggle({
    className = "sm:size-19 md:size-13",
    iconClassName = "size-5 md:size-8",
}: ModeToggleProps = {}) {
    const { setTheme, resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    // تا قبل از mount شدن، آیکون ثابت رندر می‌شود تا با HTML سرور یکی باشد
    const isDark = mounted && resolvedTheme === 'dark'

    return (
        <Button
            variant='ghost'
            aria-label={isDark ? 'حالت روشن' : 'حالت تیره'}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className={`nav-btn ${className} rounded-4xl shrink-0`}>
            {mounted
                ? (isDark ? <IconSun className={iconClassName} /> : <IconMoon className={iconClassName} />)
                : <span className={iconClassName} aria-hidden="true" />}
        </Button>
    )
}
