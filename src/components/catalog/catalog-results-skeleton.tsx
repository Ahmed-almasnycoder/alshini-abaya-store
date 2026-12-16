export function CatalogResultsSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="h-40 rounded-3xl bg-ivory-200/70" />
      <div className="mt-8 h-4 w-32 rounded-full bg-ivory-200" />
      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index}>
            <div className="aspect-[4/5] rounded-[1.35rem] bg-ivory-200/80" />
            <div className="mt-4 space-y-2">
              <div className="h-2.5 w-24 rounded-full bg-ivory-200" />
              <div className="h-4 w-4/5 rounded-full bg-ivory-200" />
              <div className="h-3 w-20 rounded-full bg-ivory-200/80" />
              <div className="h-4 w-28 rounded-full bg-ivory-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
