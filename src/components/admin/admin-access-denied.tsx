import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";

type AdminAccessDeniedProps = {
  readonly kind: "forbidden" | "unavailable";
  readonly message: string;
};

export function AdminAccessDenied({ kind, message }: AdminAccessDeniedProps) {
  return (
    <div className="mx-auto max-w-lg rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-7 text-center shadow-soft sm:p-9">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-rose-50 text-rose-600">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">
        {kind === "forbidden" ? "صلاحية غير كافية" : "لوحة الإدارة غير متاحة"}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">
        {kind === "forbidden"
          ? "هذه الصفحة مخصصة لحساب الإدارة فقط. إذا كنتِ تعتقدين أن حسابك يجب أن يملك صلاحية الإدارة فتواصلي مع مسؤولة المتجر."
          : "تعذّر التحقق من صلاحيات الإدارة حالياً. حاولي تحديث الصفحة بعد قليل."}
      </p>
      <FormAlert tone="info" className="mt-5 text-start">
        {message}
      </FormAlert>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href="/">العودة إلى المتجر</Link>
        </Button>
        {kind === "forbidden" ? (
          <Button asChild variant="ghost" size="sm">
            <Link href="/account">حسابي</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
