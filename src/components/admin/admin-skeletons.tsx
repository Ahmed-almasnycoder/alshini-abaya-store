export function AdminProductsSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-5">
      <div className="h-8 w-56 rounded-full bg-ivory-200" />
      <div className="h-14 rounded-2xl bg-ivory-100" />
      <div className="space-y-3 rounded-3xl border border-ink-900/5 bg-white/70 p-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="h-16 w-12 rounded-xl bg-ivory-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 rounded-full bg-ivory-200" />
              <div className="h-3 w-1/5 rounded-full bg-ivory-100" />
            </div>
            <div className="hidden h-8 w-24 rounded-full bg-ivory-100 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOrdersSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-5">
      <div className="h-8 w-56 rounded-full bg-ivory-200" />
      <div className="h-16 rounded-2xl bg-ivory-100" />
      <div className="space-y-3 rounded-3xl border border-ink-900/5 bg-white/70 p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/4 rounded-full bg-ivory-200" />
              <div className="h-3 w-1/3 rounded-full bg-ivory-100" />
            </div>
            <div className="h-7 w-20 rounded-full bg-ivory-100" />
            <div className="hidden h-7 w-24 rounded-full bg-ivory-100 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOrderDetailSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-5">
      <div className="h-8 w-52 rounded-full bg-ivory-200" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="space-y-4">
          <div className="h-56 rounded-3xl border border-ink-900/5 bg-white/70" />
          <div className="h-40 rounded-3xl border border-ink-900/5 bg-white/70" />
        </div>
        <div className="space-y-4">
          <div className="h-48 rounded-3xl border border-ink-900/5 bg-white/70" />
          <div className="h-36 rounded-3xl border border-ink-900/5 bg-white/70" />
        </div>
      </div>
    </div>
  );
}

export function AdminProductFormSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-5">
      <div className="h-8 w-48 rounded-full bg-ivory-200" />
      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-4 rounded-3xl border border-ink-900/5 bg-white/70 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <div className="h-3 w-24 rounded-full bg-ivory-200" />
              <div className="h-10 rounded-2xl bg-ivory-100" />
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-3xl border border-ink-900/5 bg-white/70 p-5">
          <div className="h-4 w-28 rounded-full bg-ivory-200" />
          <div className="h-40 rounded-2xl bg-ivory-100" />
          <div className="h-10 rounded-2xl bg-ivory-100" />
        </div>
      </div>
    </div>
  );
}
