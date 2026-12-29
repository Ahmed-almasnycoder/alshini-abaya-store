import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="relative flex min-h-[60vh] items-center overflow-hidden bg-white py-16">
      <div className="relative container-page text-center">
        <span
          className="mx-auto mb-5 grid size-20 place-items-center rounded-full border border-champagne bg-champagne-light font-display text-2xl font-extrabold text-ink-950"
          aria-hidden="true"
        >
          404
        </span>
        <h1 className="font-display text-2xl font-extrabold text-ink-950 sm:text-3xl">
          الصفحة التي تبحثين عنها غير موجودة
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-500">
          ربما تغيّر الرابط أو حُذفت الصفحة. عودي إلى الرئيسية لاستكشاف تشكيلة الصيني للعبايات.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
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
