'use client'

/** فرم بازیابی رمز در صفحه‌ی ورود. */

import { useState } from "react"
import { createClient } from '@/src/utils/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from "@hookform/resolvers/zod"
import { forgotPasswordSchema } from "@/lib/validations/auth"
import { toast } from "sonner"
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"

// یک نمونه‌ی مشترک؛ بیرون از بدنه‌ی کامپوننت تا هر رندر کلاینت جدید نسازد
const supabase = createClient()

export default function ForgotPassSection() {
    const [isSent, setIsSent] = useState(false);
    const [sentEmail, setSentEmail] = useState('');

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm({
        resolver: zodResolver(forgotPasswordSchema)
    });

    // برای بازیابی رمز عبور
    async function onSubmitForgotPassword(values) {
        const recoveryPromise = (async () => {
            const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
                redirectTo: `${window.location.origin}/resetpassword`
            })
            if (error) {
                console.error('[resetPasswordForEmail]', error)
                const message = error.status === 504
                    ? 'سرویس ایمیل سوپابیس پاسخ نداد (504). چند دقیقه بعد دوباره تلاش کنید.'
                    : error.status === 429
                        ? 'تعداد درخواست‌های ایمیل زیاد است (429). حدود یک ساعت بعد دوباره تلاش کنید.'
                        : error.message || 'مشکلی رخ داد'
                throw new Error(message)
            }
            setSentEmail(values.email.trim().toLowerCase());
            setIsSent(true);
        })
        toast.promise(recoveryPromise, {
            loading: 'در حال بررسی',
            success: 'ایمیل خود را بررسی کنید',
            error: (err) => err?.message || 'مشکلی رخ داد'
        })
    }

    return (
        <>
            < Sheet >
                <SheetTrigger render={<Button variant="ghost" className="text-forest "> فراموشی رمز عبور</Button>} />
                <SheetContent side="bottom" className='BYekan bg-transparent backdrop-blur-2xl min-h-[45%] rounded-3xl flex justify-center '>
                    <SheetHeader className='text-center '>
                        <SheetTitle className='auth-title text-2xl font-display font-bold' >بازیابی رمز عبور</SheetTitle>
                        <SheetDescription className='auth-muted'>
                            فیت پرو
                        </SheetDescription>
                    </SheetHeader>
                    <div className="auth-glass rounded-2xl p-4 space-y-1 md:mt-0  m-auto md:w-full sm:max-w-xl max-sm:max-w-5xl max-sm:mx-2 fp-glow ">
                        <form className="space-y-4 " onSubmit={handleSubmit(onSubmitForgotPassword)} >
                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="auth-title text-sm font-medium">
                                    ایمیل
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="example@mail.com"
                                    className="auth-input Inter"
                                    {...register('email')}
                                />
                                {errors.email && (
                                    <p className="auth-err text-xs mt-2">{errors.email.message}</p>
                                )}
                                <p className="auth-muted text-xs mt-2">
                                    کد بازیابی ۶‌رقمی به ایمیل شما ارسال می‌شود.
                                </p>
                            </div>

                            <Button
                                type="submit"
                                className="btn-primary w-full rounded-xl p-5 my-2"
                                disabled={isSubmitting || isSent}
                            >
                                {isSubmitting ? 'درحال تایید...' : isSent ? 'ارسال شد' : 'تایید'}
                            </Button>

                            {isSent && (
                                <div className="space-y-2 pt-1 text-center">
                                    <p className="auth-muted text-xs">
                                        کد ۶‌رقمی را در صفحه‌ی بازیابی رمز وارد کن.
                                    </p>
                                    <a
                                        href={`/resetpassword${sentEmail ? `?email=${encodeURIComponent(sentEmail)}` : ''}`}
                                        className="btn-primary inline-flex w-full items-center justify-center rounded-xl p-5 my-1"
                                    >
                                        ورود کد و تغییر رمز
                                    </a>
                                </div>
                            )}
                        </form>
                    </div>

                </SheetContent>
            </Sheet >
        </>
    );
}
