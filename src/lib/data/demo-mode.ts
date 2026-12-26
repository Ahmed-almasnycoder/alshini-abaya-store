/**
 * بيانات المعاينة مسموحة في التطوير والاختبار فقط.
 * في Production يُمنع الرجوع الصامت إلى Demo عند غياب إعداد Supabase.
 */
export function isDemoFallbackAllowed(nodeEnv: string | undefined = process.env.NODE_ENV): boolean {
  return nodeEnv !== "production";
}
