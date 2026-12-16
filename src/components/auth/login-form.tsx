"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { loginAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/types";
import { ActionMessage, AuthField, FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";

type LoginFormProps = {
  next: string;
  configured: boolean;
  notice?: string;
};

export function LoginForm({ next, configured, notice }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL_AUTH_STATE);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {notice ? <FormAlert tone="info">{notice}</FormAlert> : null}
      {!configured ? (
        <FormAlert tone="info">
          خدمة الحسابات غير مهيأة بعد. أضيفي مفاتيح Supabase لتفعيل تسجيل الدخول.
        </FormAlert>
      ) : null}

      <ActionMessage state={state} />

      <input type="hidden" name="next" value={next} />

      <AuthField
        id="login-email"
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
        id="login-password"
        name="password"
        type="password"
        label="كلمة المرور"
        autoComplete="current-password"
        dir="ltr"
        placeholder="••••••••"
        error={state.fieldErrors?.password}
      />

      <div className="flex items-center justify-between gap-3">
        <Link
          href="/forgot-password"
          className="text-[11px] text-ink-500 transition-colors hover:text-gold-700"
        >
          نسيتِ كلمة المرور؟
        </Link>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={pending || !configured}
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        تسجيل الدخول
      </Button>

      <p className="pt-1 text-center text-[11px] text-ink-500">
        ليس لديك حساب؟{" "}
        <Link
          href={`/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-gold-700 transition-colors hover:text-gold-800"
        >
          أنشئي حساباً جديداً
        </Link>
      </p>
    </form>
  );
}
