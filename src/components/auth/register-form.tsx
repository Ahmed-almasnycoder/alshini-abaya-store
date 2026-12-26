"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { registerAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/types";
import { ActionMessage, AuthField, FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";

type RegisterFormProps = {
  configured: boolean;
};

export function RegisterForm({ configured }: RegisterFormProps) {
  const [state, formAction, pending] = useActionState(registerAction, INITIAL_AUTH_STATE);
  const succeeded = state.status === "success";

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {!configured ? (
        <FormAlert tone="info">
          خدمة الحسابات غير مهيأة بعد. أضيفي مفاتيح Supabase لتفعيل إنشاء الحساب.
        </FormAlert>
      ) : null}

      <ActionMessage state={state} />

      {succeeded ? null : (
        <>
          <AuthField
            id="register-full-name"
            name="fullName"
            label="الاسم الكامل"
            autoComplete="name"
            placeholder="مثال: أمل عبدالله"
            maxLength={120}
            defaultValue={state.values?.fullName}
            error={state.fieldErrors?.fullName}
          />

          <AuthField
            id="register-email"
            name="email"
            type="email"
            label="البريد الإلكتروني"
            autoComplete="email"
            dir="ltr"
            placeholder="name@example.com"
            defaultValue={state.values?.email}
            error={state.fieldErrors?.email}
          />

          <AuthField
            id="register-phone"
            name="phone"
            type="tel"
            label="رقم الهاتف (اختياري)"
            autoComplete="tel"
            dir="ltr"
            inputMode="tel"
            placeholder="+967 7X XXX XXXX"
            required={false}
            maxLength={20}
            defaultValue={state.values?.phone}
            error={state.fieldErrors?.phone}
          />

          <AuthField
            id="register-password"
            name="password"
            type="password"
            label="كلمة المرور"
            autoComplete="new-password"
            dir="ltr"
            placeholder="8 أحرف على الأقل"
            minLength={8}
            error={state.fieldErrors?.password}
          />

          <AuthField
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            label="تأكيد كلمة المرور"
            autoComplete="new-password"
            dir="ltr"
            placeholder="أعيدي كتابة كلمة المرور"
            minLength={8}
            error={state.fieldErrors?.confirmPassword}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={pending || !configured}
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            إنشاء الحساب
          </Button>
        </>
      )}

      <p className="pt-1 text-center text-[11px] text-ink-500">
        {succeeded ? (
          <Link
            href="/login"
            className="font-semibold text-gold-700 transition-colors hover:text-gold-800"
          >
            الانتقال إلى تسجيل الدخول
          </Link>
        ) : (
          <>
            لديك حساب بالفعل؟{" "}
            <Link
              href="/login"
              className="font-semibold text-gold-700 transition-colors hover:text-gold-800"
            >
              تسجيل الدخول
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
