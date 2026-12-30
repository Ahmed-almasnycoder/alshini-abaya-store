"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function ProductError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[product-page]", error);
  }, [error]);

  return (
    <section className="container-page py-20 text-center">
      <p className="text-gold-gradient font-display text-5xl font-extrabold">!</p>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">
        تعذّر تحميل تفاصيل المنتج
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-500">
        حدث خطأ أثناء جلب بيانات المنتج من المتجر. حاولي مرة أخرى، أو عودي إلى الكتالوج.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button type="button" variant="primary" onClick={reset}>
          <RefreshCw className="size-4" aria-hidden="true" />
          إعادة المحاولة
        </Button>
        <Button asChild variant="outline">
          <Link href="/abayas">تصفّحي العبايات</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/daraa">تصفّحي الدروع</Link>
        </Button>
      </div>
    </section>
  );
}
