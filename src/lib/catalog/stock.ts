/** قاعدة موحّدة للتوفر: المخزون يجب أن يكون رقماً منتهياً وموجباً. */
export function isStockAvailable(stockQuantity: number): boolean {
  return Number.isFinite(stockQuantity) && stockQuantity > 0;
}
