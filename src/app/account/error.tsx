"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[account-page]", error);
  }, [error]);

  return (
    <section className="container-page py-20 text-center">
      <h1 className="font-display text-2xl font-bold text-ink-950">تعذّر تحميل حسابك</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-500">
        حدث خطأ أثناء جلب بيانات الحساب. حاولي مرة أخرى أو سجّلي الدخول من جديد.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button type="button" variant="primary" onClick={reset}>
          <RefreshCw className="size-4" aria-hidden="true" />
          إعادة المحاولة
        </Button>
        <Button asChild variant="outline">
          <Link href="/login">تسجيل الدخول</Link>
        </Button>
      </div>
    </section>
  );
}
