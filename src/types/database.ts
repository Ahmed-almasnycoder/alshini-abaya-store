/**
 * أنواع قاعدة البيانات — مكتوبة يدوياً لتطابق migrations في `supabase/migrations/`.
 * عند إضافة تعديل على المخطط، حدّث هذا الملف في نفس الدفعة، أو ولّد الأنواع عبر
 * `supabase gen types typescript --linked > src/types/database.ts` عند توفر CLI.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = "customer" | "admin";
export type ProductBadgeDb = "new" | "bestseller" | "sale" | "exclusive";
export type OrderStatusDb =
  "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";
export type OrderSourceDb = "online" | "manual";
export type PaymentStatusDb = "unpaid" | "awaiting_review" | "paid" | "rejected" | "refunded";
export type PaymentMethodDb = "cod" | "bank_transfer";
export type PaymentProofStatusDb = "pending" | "approved" | "rejected";

export type ProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  department: string;
  slug: string;
  name: string;
  description: string | null;
  image_path: string | null;
  link_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  model_number: string | null;
  fabric: string | null;
  cut: string | null;
  sleeve: string | null;
  tarha: string | null;
  price: number;
  compare_at_price: number | null;
  rating: number;
  reviews_count: number;
  badge: ProductBadgeDb | null;
  stock_quantity: number;
  sku: string | null;
  is_featured: boolean;
  is_published: boolean;
  is_active: boolean;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProductImageRow = {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string | null;
  color_name?: string | null;
  color_hex?: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
};

export type ProductVariantRow = {
  id: string;
  product_id: string;
  size: string | null;
  color_name: string | null;
  color_hex: string | null;
  sku: string | null;
  price_delta: number;
  stock_quantity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type WishlistItemRow = {
  user_id: string;
  product_id: string;
  created_at: string;
};

export type CartRow = {
  id: string;
  user_id: string | null;
  guest_token_hash: string | null;
  created_at: string;
  updated_at: string;
};

export type CartItemRow = {
  id: string;
  cart_id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  created_at: string;
  updated_at: string;
};

export type OrderRow = {
  id: string;
  order_number: string;
  user_id: string | null;
  idempotency_key: string | null;
  guest_access_token_hash: string | null;
  order_source: OrderSourceDb;
  stock_deducted: boolean;
  stock_restored_at: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_address: string;
  city: string | null;
  notes: string | null;
  subtotal: number;
  shipping_fee: number;
  discount_total: number;
  total: number;
  currency: string;
  status: OrderStatusDb;
  payment_status: PaymentStatusDb;
  payment_method: PaymentMethodDb;
  placed_at: string;
  created_at: string;
  updated_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  product_slug: string | null;
  variant_label: string | null;
  image_path: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  created_at: string;
};

export type OrderStatusHistoryRow = {
  id: string;
  order_id: string;
  status: OrderStatusDb;
  payment_status: PaymentStatusDb | null;
  note: string | null;
  changed_by: string | null;
  created_at: string;
};

export type PaymentProofRow = {
  id: string;
  order_id: string;
  uploaded_by: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  status: PaymentProofStatusDb;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type StoreSettingsRow = {
  id: boolean;
  store_name: string;
  currency: string;
  tax_enabled: boolean;
  tax_rate: number;
  shipping_fee: number;
  free_shipping_threshold: number | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_iban: string | null;
  bank_notes: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  contact_address: string | null;
  whatsapp_channel_url: string | null;
  instagram_url: string | null;
  google_maps_url: string | null;
  updated_at: string;
};

type InsertOf<Row, Required extends keyof Row> = Pick<Row, Required> & Partial<Omit<Row, Required>>;

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Tables = {
  profiles: TableDefinition<ProfileRow, InsertOf<ProfileRow, "id">, Partial<ProfileRow>>;
  categories: TableDefinition<
    CategoryRow,
    InsertOf<CategoryRow, "department" | "slug" | "name">,
    Partial<CategoryRow>
  >;
  products: TableDefinition<
    ProductRow,
    InsertOf<ProductRow, "category_id" | "slug" | "name" | "price">,
    Partial<ProductRow>
  >;
  product_images: TableDefinition<
    ProductImageRow,
    InsertOf<ProductImageRow, "product_id" | "storage_path">,
    Partial<ProductImageRow>
  >;
  product_variants: TableDefinition<
    ProductVariantRow,
    InsertOf<ProductVariantRow, "product_id">,
    Partial<ProductVariantRow>
  >;
  wishlist_items: TableDefinition<
    WishlistItemRow,
    InsertOf<WishlistItemRow, "user_id" | "product_id">,
    Partial<WishlistItemRow>
  >;
  carts: TableDefinition<CartRow, Partial<CartRow>, Partial<CartRow>>;
  cart_items: TableDefinition<
    CartItemRow,
    InsertOf<CartItemRow, "cart_id" | "product_id" | "quantity">,
    Partial<CartItemRow>
  >;
  orders: TableDefinition<
    OrderRow,
    InsertOf<
      OrderRow,
      | "customer_name"
      | "customer_phone"
      | "shipping_address"
      | "subtotal"
      | "total"
      | "payment_method"
    >,
    Partial<OrderRow>
  >;
  order_items: TableDefinition<
    OrderItemRow,
    InsertOf<OrderItemRow, "order_id" | "product_name" | "unit_price" | "quantity">,
    Partial<OrderItemRow>
  >;
  order_status_history: TableDefinition<
    OrderStatusHistoryRow,
    InsertOf<OrderStatusHistoryRow, "order_id" | "status">,
    Partial<OrderStatusHistoryRow>
  >;
  payment_proofs: TableDefinition<
    PaymentProofRow,
    InsertOf<
      PaymentProofRow,
      "order_id" | "storage_path" | "file_name" | "mime_type" | "file_size"
    >,
    Partial<PaymentProofRow>
  >;
  store_settings: TableDefinition<
    StoreSettingsRow,
    Partial<StoreSettingsRow>,
    Partial<StoreSettingsRow>
  >;
};

export type Database = {
  public: {
    Tables: Tables;
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      create_order_atomic: {
        Args: {
          p_user_id: string | null;
          p_guest_access_token_hash: string | null;
          p_idempotency_key: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email: string | null;
          p_shipping_address: string;
          p_city: string | null;
          p_notes: string | null;
          p_payment_method: PaymentMethodDb;
          p_items: Json;
          p_clear_cart_id?: string | null;
          p_clear_cart_guest_token_hash?: string | null;
        };
        Returns: Json;
      };
      merge_guest_cart_atomic: {
        Args: {
          p_user_id: string;
          p_guest_token_hash: string;
        };
        Returns: Json;
      };
      create_manual_order_atomic: {
        Args: {
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email: string | null;
          p_shipping_address: string;
          p_city: string | null;
          p_notes: string | null;
          p_payment_method: PaymentMethodDb;
          p_items: Json;
        };
        Returns: Json;
      };
      transition_order_status_atomic: {
        Args: {
          p_order_id: string;
          p_new_status: OrderStatusDb;
        };
        Returns: Json;
      };
    };
    Enums: {
      user_role: UserRole;
      product_badge: ProductBadgeDb;
      order_status: OrderStatusDb;
      payment_status: PaymentStatusDb;
      payment_method: PaymentMethodDb;
      payment_proof_status: PaymentProofStatusDb;
    };
    CompositeTypes: Record<string, never>;
  };
};
