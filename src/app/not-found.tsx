import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="relative flex min-h-[60vh] items-center overflow-hidden py-16">
      <div className="absolute inset-0 pattern-arabesque opacity-40" aria-hidden="true" />
      <div className="relative container-page text-center">
        <p className="text-gold-gradient font-display text-7xl font-extrabold sm:text-8xl">404</p>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink-950 sm:text-3xl">
          الصفحة التي تبحثين عنها غير موجودة
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-500">
          ربما تغيّر الرابط أو حُذفت الصفحة. عودي إلى الرئيسية لاستكشاف تشكيلة الصيني للعبايات.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild variant="burgundy">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" />
              الصفحة الرئيسية
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/abayas">
              تصفّحي العبايات
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
