import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/types/domain";

type ProductGridProps = {
  products: readonly ProductCardData[];
  className?: string;
  columns?: 3 | 4;
};

export function ProductGrid({ products, className, columns = 4 }: ProductGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3",
        columns === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3",
        className,
      )}
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
