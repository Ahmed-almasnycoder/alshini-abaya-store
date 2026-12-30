import type {
  OrderSourceDb,
  OrderStatusDb,
  PaymentMethodDb,
  PaymentStatusDb,
  ProductBadgeDb,
} from "@/types/database";

/**
 * أنواع مشتركة بين صفحات الإدارة وخدماتها ومكوّنات العميل.
 * لا تحتوي أي أسرار أو اعتماديات خادم.
 */

export type AdminCategory = {
  readonly id: string;
  readonly department: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string | null;
  readonly imagePath: string | null;
  readonly imageUrl: string | null;
  readonly linkUrl: string | null;
  readonly isActive: boolean;
  readonly sortOrder: number;
};

export type AdminCategoryWriteInput = {
  readonly id?: string;
  readonly department?: "abayas" | "daraa";
  readonly name: string;
  readonly slug: string;
  readonly description?: string | null;
  readonly linkUrl?: string | null;
  readonly sortOrder?: string | number;
  readonly isActive?: boolean;
};

export type NormalizedCategoryInput = {
  readonly department: "abayas" | "daraa";
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly linkUrl: string | null;
  readonly sortOrder: number;
  readonly isActive: boolean;
};

export type AdminProductListItem = {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly department: string;
  readonly price: number;
  readonly compareAtPrice: number | null;
  readonly stockQuantity: number;
  readonly isPublished: boolean;
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly imageUrl: string | null;
  readonly variantsCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type AdminProductImage = {
  readonly id: string;
  readonly storagePath: string;
  readonly url: string | null;
  readonly altText: string;
  readonly colorName: string | null;
  readonly colorHex: string | null;
  readonly sortOrder: number;
  readonly isPrimary: boolean;
};

export type AdminProductVariant = {
  readonly id: string;
  readonly size: string | null;
  readonly colorName: string | null;
  readonly colorHex: string | null;
  readonly sku: string | null;
  readonly priceDelta: number;
  readonly stockQuantity: number;
  readonly isActive: boolean;
};

export type AdminProductDetail = {
  readonly id: string;
  readonly categoryId: string;
  readonly slug: string;
  readonly name: string;
  readonly subtitle: string | null;
  readonly description: string | null;
  readonly modelNumber: string | null;
  readonly fabric: string | null;
  readonly cut: string | null;
  readonly sleeve: string | null;
  readonly tarha: string | null;
  readonly price: number;
  readonly compareAtPrice: number | null;
  readonly badge: ProductBadgeDb | null;
  readonly stockQuantity: number;
  readonly sku: string | null;
  readonly isFeatured: boolean;
  readonly isPublished: boolean;
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly images: readonly AdminProductImage[];
  readonly variants: readonly AdminProductVariant[];
};

export type AdminProductStatusFilter = "all" | "published" | "draft";

export type AdminProductDepartmentFilter = "all" | "abayas" | "daraa";

export type AdminProductFilters = {
  readonly query: string;
  readonly categoryId: string;
  readonly status: AdminProductStatusFilter;
  readonly department?: AdminProductDepartmentFilter;
};

export type AdminQuickProductUpdateInput = {
  readonly id: string;
  readonly name: string;
  readonly categoryId: string;
  readonly price: string | number;
  readonly compareAtPrice?: string | number | null;
  readonly stockQuantity: string | number;
  readonly sortOrder?: string | number;
  readonly isPublished: boolean;
};

export type AdminActionResultSuccess = {
  readonly ok: true;
  readonly message: string;
  readonly warning?: string;
};

export type AdminActionResultFailure = {
  readonly ok: false;
  readonly code: string;
  readonly message: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
};

export type AdminActionResult = AdminActionResultSuccess | AdminActionResultFailure;

export type ProductSaveResult =
  | {
      readonly ok: true;
      readonly productId: string;
      readonly slug: string;
      readonly created: boolean;
      readonly message: string;
      readonly warning?: string;
    }
  | AdminActionResultFailure;

export type CategorySaveResult =
  | {
      readonly ok: true;
      readonly categoryId: string;
      readonly slug: string;
      readonly created: boolean;
      readonly message: string;
      readonly warning?: string;
    }
  | AdminActionResultFailure;

export type UploadedAdminImage = {
  readonly path: string;
  readonly url: string | null;
  readonly mimeType: string;
  readonly size: number;
  readonly isPrimary: boolean;
};

export type UploadAdminImageResult =
  { readonly ok: true; readonly image: UploadedAdminImage } | AdminActionResultFailure;

export type ProductVariantInput = {
  readonly id?: string;
  readonly size?: string;
  readonly colorName?: string;
  readonly colorHex?: string;
  readonly sku?: string;
  readonly priceDelta?: string | number;
  readonly stockQuantity?: string | number;
  readonly isActive?: boolean;
};

export type ProductWriteInput = {
  readonly id?: string;
  readonly name: string;
  readonly slug?: string;
  readonly subtitle?: string;
  readonly description?: string;
  readonly modelNumber?: string | null;
  readonly fabric?: string | null;
  readonly cut?: string | null;
  readonly sleeve?: string | null;
  readonly tarha?: string | null;
  readonly categoryId: string;
  readonly price: string | number;
  readonly compareAtPrice?: string | number | null;
  readonly badge?: string | null;
  readonly stockQuantity: string | number;
  readonly sku?: string | null;
  readonly sortOrder?: string | number;
  readonly isFeatured?: boolean;
  readonly isPublished?: boolean;
  readonly variants?: readonly ProductVariantInput[];
};

export type NormalizedProductVariant = {
  readonly size: string | null;
  readonly colorName: string | null;
  readonly colorHex: string | null;
  readonly sku: string | null;
  readonly priceDelta: number;
  readonly stockQuantity: number;
  readonly isActive: boolean;
};

export type NormalizedProductInput = {
  readonly name: string;
  readonly slug: string | null;
  readonly subtitle: string | null;
  readonly description: string | null;
  readonly modelNumber: string | null;
  readonly fabric: string | null;
  readonly cut: string | null;
  readonly sleeve: string | null;
  readonly tarha: string | null;
  readonly categoryId: string;
  readonly price: number;
  readonly compareAtPrice: number | null;
  readonly badge: ProductBadgeDb | null;
  readonly stockQuantity: number;
  readonly sku: string | null;
  readonly sortOrder: number;
  readonly isFeatured: boolean;
  readonly isPublished: boolean;
  readonly variants: readonly NormalizedProductVariant[];
};

export type AdminOrderFilters = {
  readonly query: string;
  readonly status: "all" | OrderStatusDb;
  readonly orderSource: "all" | OrderSourceDb;
};

export type AdminOrderListItem = {
  readonly id: string;
  readonly orderNumber: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly status: OrderStatusDb;
  readonly paymentStatus: PaymentStatusDb;
  readonly paymentMethod: PaymentMethodDb;
  readonly orderSource: OrderSourceDb;
  readonly stockDeducted: boolean;
  readonly stockRestoredAt: string | null;
  readonly subtotal: number;
  readonly shippingFee: number;
  readonly discountTotal: number;
  readonly total: number;
  readonly currency: string;
  readonly itemsCount: number;
  readonly placedAt: string;
  readonly createdAt: string;
};

export type AdminOrderItem = {
  readonly id: string;
  readonly productId: string | null;
  readonly variantId: string | null;
  readonly productName: string;
  readonly productSlug: string | null;
  readonly variantLabel: string | null;
  readonly imageUrl: string | null;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
};

export type AdminOrderHistoryEntry = {
  readonly id: string;
  readonly status: OrderStatusDb;
  readonly paymentStatus: PaymentStatusDb | null;
  readonly note: string | null;
  readonly changedBy: string | null;
  readonly createdAt: string;
};

export type AdminOrderDetail = AdminOrderListItem & {
  readonly userId: string | null;
  readonly customerEmail: string | null;
  readonly shippingAddress: string;
  readonly city: string | null;
  readonly notes: string | null;
  readonly updatedAt: string;
  readonly items: readonly AdminOrderItem[];
  readonly history: readonly AdminOrderHistoryEntry[];
};

export type AdminManualOrderVariantOption = {
  readonly id: string;
  readonly label: string;
  readonly priceDelta: number;
  readonly stockQuantity: number;
};

export type AdminManualOrderProductOption = {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly price: number;
  readonly stockQuantity: number;
  readonly imageUrl: string | null;
  readonly variants: readonly AdminManualOrderVariantOption[];
};

export type ManualOrderItemInput = {
  readonly productId?: string;
  readonly variantId?: string | null;
  readonly quantity?: string | number;
};

export type ManualOrderInput = {
  readonly customerName?: string;
  readonly customerPhone?: string;
  readonly customerEmail?: string | null;
  readonly shippingAddress?: string;
  readonly city?: string | null;
  readonly notes?: string | null;
  readonly paymentMethod?: string | null;
  readonly items?: readonly ManualOrderItemInput[];
};

export type NormalizedManualOrderItem = {
  readonly productId: string;
  readonly variantId: string | null;
  readonly quantity: number;
};

export type NormalizedManualOrderInput = {
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail: string | null;
  readonly shippingAddress: string;
  readonly city: string | null;
  readonly notes: string | null;
  readonly paymentMethod: PaymentMethodDb;
  readonly items: readonly NormalizedManualOrderItem[];
};

export type ManualOrderCreateResult =
  | {
      readonly ok: true;
      readonly orderId: string;
      readonly orderNumber: string;
      readonly message: string;
    }
  | AdminActionResultFailure;
