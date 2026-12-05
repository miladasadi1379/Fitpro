import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

// یک نمونه‌ی مشترک در مرورگر؛ با هر رندر یا هر کامپوننت، کلاینت تازه ساخته نمی‌شود
let browserClient: SupabaseClient | undefined

export function createClient(): SupabaseClient {
    // در سرور نمونه‌ی مشترک نگه نمی‌داریم تا سشن کاربران با هم قاطی نشود
    if (typeof window === 'undefined') {
        return createBrowserClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )
    }

    if (!browserClient) {
        browserClient = createBrowserClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )
    }

    return browserClient
}
