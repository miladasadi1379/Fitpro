import { z } from 'zod'

export const passwordChecks = [
    {
        id: 'min',
        label: 'حداقل 6 حرف داشته باشد',
        schema: z.string().min(6, 'حداقل 6 حرف باشد')
    },
    {
        id: 'upper',
        label: 'حرف اول بزرگ باشد',
        schema: z.string().regex(/^[A-Z]/, 'حرف اول باید بزرگ باشد')
    },
    {
        id: 'number',
        label: 'شامل اعداد باشد',
        schema: z.string().regex(/\d/, 'شامل اعداد باشد')
    },
    {
        id: 'special',
        label: 'شامل یکی از @#$%^& باشد',
        schema: z.string().regex(/[@#$%^&]/, 'شامل یکی از @#$%^& باشد')
    },
] as const;

export const passwordSchema = z.string().superRefine((value, ctx) => {
    for (const rule of passwordChecks) {
        const result = rule.schema.safeParse(value)
        if (!result.success) {
            ctx.addIssue({
                code: 'custom',
                message: result.error.issues[0]?.message || rule.label,
            })
        }
    }
})

export const loginSchema = z.object({
    email: z.string().toLowerCase().trim().email('ایمیل معتبر وارد کنید'),
    password: z.string().trim().min(4, 'حداقل 4 حرف وارد نمایید'),
})

export const resetPasswordSchema = z.object({
    password: passwordSchema,
    confirmPassword: z.string({ error: 'تکرار رمز عبور الزامی است' }).min(4, 'تکرار رمز عبور الزامی است'),
})
    .refine((data) => data.password === data.confirmPassword, {
        message: 'رمز عبور و تکرار آن یکسان نیستند',
        path: ['confirmPassword'],
    })

export const forgotPasswordSchema = z.object({
    email: z.string().toLowerCase().trim().email('ایمیل معتبر وارد کنید'),
})

export const registerSchema = z.object({
    name: z.string().trim().min(3, 'حداقل 3 کاراکتر باشد'),
    email: z.string().toLowerCase().trim().email('ایمیل معتبر وارد کنید'),
    password: passwordSchema,
    confirmPassword: z.string({ error: 'تکرار رمز عبور الزامی است' }).min(1, 'تکرار رمز عبور الزامی است')
})
    .refine((data) => data.password === data.confirmPassword, {
        message: 'رمز عبور و تکرار آن یکسان نیستند',
        path: ['confirmPassword']
    });