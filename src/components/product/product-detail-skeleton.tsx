export function ProductDetailSkeleton() {
  return (
    <div aria-hidden="true" className="container-page animate-pulse py-8 sm:py-12">
      <div className="h-3 w-52 rounded-full bg-ivory-200" />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
        <div>
          <div className="aspect-[4/5] rounded-[1.4rem] bg-ivory-200/80" />
          <div className="mt-3 flex gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="size-16 rounded-xl bg-ivory-200/70" />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="h-5 w-28 rounded-full bg-ivory-200" />
          <div className="h-9 w-3/4 rounded-full bg-ivory-200" />
          <div className="h-4 w-32 rounded-full bg-ivory-200/80" />
          <div className="h-7 w-40 rounded-full bg-ivory-200" />
          <div className="h-4 w-24 rounded-full bg-ivory-200/80" />
          <div className="flex gap-2 pt-4">
            <div className="h-10 w-14 rounded-full bg-ivory-200/80" />
            <div className="h-10 w-14 rounded-full bg-ivory-200/80" />
            <div className="h-10 w-14 rounded-full bg-ivory-200/80" />
          </div>
          <div className="flex gap-3 pt-6">
            <div className="h-12 flex-1 rounded-full bg-ivory-200" />
            <div className="size-12 rounded-full bg-ivory-200/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
