/** تطبيع عربي بسيط للبحث: تشكيل، همزات، تاء مربوطة، ألف مقصورة، تطويل. */
export function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ـ/g, "")
    .toLowerCase()
    .trim();
}

/** يطابق كل كلمات البحث داخل النص المطبّع. */
export function matchesSearch(haystack: string, query: string): boolean {
  const normalizedQuery = normalizeArabic(query);

  if (normalizedQuery.length < 2) {
    return true;
  }

  const target = normalizeArabic(haystack);

  return normalizedQuery.split(/\s+/).every((term) => target.includes(term));
}
