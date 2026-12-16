"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { resetPasswordAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/types";
import { ActionMessage, AuthField, FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";

export function ResetPasswordForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, INITIAL_AUTH_STATE);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {!configured ? (
        <FormAlert tone="info">
          خدمة الحسابات غير مهيأة بعد. أضيفي مفاتيح Supabase لتفعيل استعادة كلمة المرور.
        </FormAlert>
      ) : null}

      <ActionMessage state={state} />

      <AuthField
        id="reset-password"
        name="password"
        type="password"
        label="كلمة المرور الجديدة"
        autoComplete="new-password"
        dir="ltr"
        placeholder="8 أحرف على الأقل"
        minLength={8}
        error={state.fieldErrors?.password}
      />

      <AuthField
        id="reset-confirm-password"
        name="confirmPassword"
        type="password"
        label="تأكيد كلمة المرور الجديدة"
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
        حفظ كلمة المرور
      </Button>

      <p className="pt-1 text-center text-[11px] text-ink-500">
        <Link
          href="/forgot-password"
          className="font-semibold text-gold-700 transition-colors hover:text-gold-800"
        >
          طلب رابط استعادة جديد
        </Link>
      </p>
    </form>
  );
}
