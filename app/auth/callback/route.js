import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function GET(request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    // لینک تأیید ایمیل Supabase بهجای code از token_hash و type استفاده میکند
    const tokenHash = searchParams.get('token_hash')
    const type = searchParams.get('type')
    // if "next" is in param, use it as the redirect URL
    const next = searchParams.get('next') ?? '/'

    if (code || tokenHash) {
        const cookieStore = await cookies()
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll()
                    },
                    setAll(cookiesToSet) {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    },
                },
            }
        )

        let error = null;
        if (tokenHash) {
            const allowed = ['signup', 'magiclink', 'recovery', 'email', 'invite']
            const verifyType = allowed.includes(type ?? '') ? type : 'email'
            const result = await supabase.auth.verifyOtp({
                token_hash: tokenHash,
                type: verifyType
            })
            error = result.error
        } else {
            const result = await supabase.auth.exchangeCodeForSession(code)
            error = result.error
        }

        if (!error) {
            // ادمین و مربی بعد از ورود (گوگل/گیت‌هاب/لینک ایمیل) مستقیم به پنل مدیریت می‌روند.
            let target = next
            if (next === '/' || next === '') {
                const { data: { user } } = await supabase.auth.getUser()
                if (user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('role')
                        .eq('id', user.id)
                        .maybeSingle()
                    if (profile?.role === 'admin' || profile?.role === 'coach') {
                        target = '/admin/dashboard'
                    }
                }
            }
            return NextResponse.redirect(`${origin}${target}`)
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
