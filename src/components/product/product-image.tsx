import Image from "next/image";

import { ProductArt } from "@/components/product/product-art";
import { cn } from "@/lib/utils";
import type { ProductArtKey, ProductTone } from "@/types/domain";

type ProductImageProps = {
  art: ProductArtKey;
  tone: ProductTone;
  imageUrl?: string;
  alt: string;
  className?: string;
  sizes?: string;
};

/**
 * وسيط عرض موحّد للمنتج: صورة حقيقية إن وُجدت، وإلا الرسم الخطي الحالي.
 * الحفاظ على نفس سطح الوسائط ونسبة العرض يمنع أي تغيير بصري عند غياب الصور.
 */
export function ProductImage({ art, tone, imageUrl, alt, className, sizes }: ProductImageProps) {
  if (!imageUrl) {
    return <ProductArt art={art} tone={tone} className={className} />;
  }

  return (
    <div className={cn("relative media-frame h-full w-full overflow-hidden", className)}>
      <Image
        src={imageUrl}
        alt={alt}
        fill
        sizes={sizes ?? "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"}
        className="object-contain"
      />
    </div>
  );
}
