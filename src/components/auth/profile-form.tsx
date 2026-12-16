"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { updateProfileAction } from "@/lib/auth/actions";
import { INITIAL_AUTH_STATE } from "@/lib/auth/types";
import { ActionMessage, AuthField } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";

type ProfileFormProps = {
  fullName: string;
  phone: string;
};

export function ProfileForm({ fullName, phone }: ProfileFormProps) {
  const [state, formAction, pending] = useActionState(updateProfileAction, INITIAL_AUTH_STATE);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <ActionMessage state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <AuthField
          id="profile-full-name"
          name="fullName"
          label="الاسم الكامل"
          autoComplete="name"
          maxLength={120}
          defaultValue={state.values?.fullName ?? fullName}
          error={state.fieldErrors?.fullName}
        />

        <AuthField
          id="profile-phone"
          name="phone"
          type="tel"
          label="رقم الهاتف"
          autoComplete="tel"
          dir="ltr"
          inputMode="tel"
          placeholder="+967 777 000 000"
          required={false}
          maxLength={20}
          defaultValue={state.values?.phone ?? phone}
          error={state.fieldErrors?.phone}
        />
      </div>

      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        حفظ التعديلات
      </Button>
    </form>
  );
}
