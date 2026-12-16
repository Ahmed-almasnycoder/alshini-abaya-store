"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { forgotPasswordAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/types";
import { ActionMessage, AuthField, FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";

export function ForgotPasswordForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, INITIAL_AUTH_STATE);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {!configured ? (
        <FormAlert tone="info">
          خدمة الحسابات غير مهيأة بعد. أضيفي مفاتيح Supabase لتفعيل استعادة كلمة المرور.
        </FormAlert>
      ) : null}

      <ActionMessage state={state} />

      <AuthField
        id="forgot-email"
        name="email"
        type="email"
        label="البريد الإلكتروني المسجّل"
        autoComplete="email"
        dir="ltr"
        placeholder="name@example.com"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={pending || !configured}
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        إرسال رابط الاستعادة
      </Button>

      <p className="pt-1 text-center text-[11px] text-ink-500">
        تذكّرتِ كلمة المرور؟{" "}
        <Link
          href="/login"
          className="font-semibold text-gold-700 transition-colors hover:text-gold-800"
        >
          العودة لتسجيل الدخول
        </Link>
      </p>
    </form>
  );
}
