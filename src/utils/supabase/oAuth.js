import { toast } from 'sonner';
import { createClient } from '@/src/utils/supabase/client';

function redirectTo() {
    if (typeof window === 'undefined') return undefined;
    return `${window.location.origin}/auth/callback`;
}

export async function github() {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: { redirectTo: redirectTo() },
    });

    if (error) {
        toast.error('ورود با گیت‌هاب انجام نشد');
        return;
    }

    toast.success('در حال انتقال به گیت‌هاب…');
}

export async function google() {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectTo() },
    });

    if (error) {
        toast.error('ورود با گوگل انجام نشد');
        return;
    }

    toast.success('در حال انتقال به گوگل…');
}
