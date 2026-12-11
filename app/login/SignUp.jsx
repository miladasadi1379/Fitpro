'use client'

/** فرم ثبت‌نام کاربر. */

import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"
import { RegisterForm } from "@/app/register/register-form";

export default function SignUpSection() {
    return (
        <>
            <Sheet>
                <SheetTrigger render={<Button variant="ghost" className="text-forest "> ثبت نام</Button>} />
                <SheetContent side="bottom" className='BYekan  min-h-[60%] rounded-3xl flex justify-center bg-transparent backdrop-blur-2xl'>
                    <SheetHeader className='text-center '>
                        <SheetTitle className='auth-title text-2xl font-display font-bold' >ثبت نام حساب</SheetTitle>
                        <SheetDescription className='hero-text'>
                            فیت پرو
                        </SheetDescription>
                    </SheetHeader>
                    <div className="auth-glass rounded-2xl p-4 space-y-1 md:mt-0  m-auto md:w-full sm:max-w-xl max-sm:max-w-5xl max-sm:mx-2  mb-2 ">
                        <RegisterForm />
                    </div>
                </SheetContent>
            </Sheet>
        </>
    );
}
