import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CATEGORY_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_MAX_BYTES,
  buildCategoryImageStoragePath,
  buildProductImageStoragePath,
  detectProductImageMime,
  isOwnedCategoryImagePath,
  isOwnedProductImagePath,
  parseCategoryImageStoragePath,
  parseProductImageStoragePath,
  validateProductImageFile,
} from "../src/lib/admin/image-validation.ts";
import {
  parseAdminProductFilters,
  parseCategoryWriteInput,
  parseProductWriteInput,
  sanitizeProductSearchQuery,
  slugifyProductName,
} from "../src/lib/admin/validation.ts";

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const PRODUCT_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_PRODUCT_ID = "33333333-3333-4333-8333-333333333333";
const FILE_ID = "44444444-4444-4444-8444-444444444444";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);

function sized(header: Uint8Array, totalBytes: number): Uint8Array {
  const bytes = new Uint8Array(totalBytes);
  bytes.set(header);
  return bytes;
}

function baseInput(overrides: Record<string, unknown> = {}) {
  return {
    name: "عباية حرير مطرزة",
    categoryId: CATEGORY_ID,
    price: "25500",
    stockQuantity: "7",
    ...overrides,
  };
}

test("تحقق المنتج: يقبل المدخلات الصالحة ويطبّع الحقول ويتجاهل الحقول غير المعروفة", () => {
  const result = parseProductWriteInput({
    ...baseInput(),
    name: "  عباية حرير  ",
    slug: "  Abaya-Silk-01 ",
    subtitle: "  حرير فاخر  ",
    description: "  وصف تفصيلي  ",
    compareAtPrice: "30000",
    badge: "new",
    sku: " abaya-001 ",
    sortOrder: "12",
    isFeatured: true,
    isPublished: true,
    rating: 5,
    reviews_count: 999,
    is_active: false,
    variants: [
      {
        size: " 54 ",
        colorName: " أسود ",
        colorHex: "#AABBCC",
        sku: " abaya-001-54-blk ",
        priceDelta: "1500",
        stockQuantity: "3",
        isActive: true,
      },
      {
        colorName: "ذهبي",
        isActive: false,
      },
    ],
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.deepEqual(result.data, {
    name: "عباية حرير",
    slug: "abaya-silk-01",
    subtitle: "حرير فاخر",
    description: "وصف تفصيلي",
    modelNumber: null,
    fabric: null,
    cut: null,
    sleeve: null,
    tarha: null,
    categoryId: CATEGORY_ID,
    price: 25500,
    compareAtPrice: 30000,
    badge: "new",
    stockQuantity: 7,
    sku: "ABAYA-001",
    sortOrder: 12,
    isFeatured: true,
    isPublished: true,
    variants: [
      {
        size: "54",
        colorName: "أسود",
        colorHex: "#aabbcc",
        sku: "ABAYA-001-54-BLK",
        priceDelta: 1500,
        stockQuantity: 3,
        isActive: true,
      },
      {
        size: null,
        colorName: "ذهبي",
        colorHex: null,
        sku: null,
        priceDelta: 0,
        stockQuantity: 0,
        isActive: false,
      },
    ],
  });
});

test("تحقق المنتج: يعيد أخطاء واضحة لكل الحقول الإلزامية والقيم غير الصالحة", () => {
  const empty = parseProductWriteInput({});
  assert.equal(empty.ok, false);
  if (empty.ok) return;

  for (const field of ["name", "categoryId", "price", "stockQuantity"]) {
    assert.ok(empty.fieldErrors[field], `يجب أن يحتوي ${field} على رسالة خطأ`);
  }

  const invalid = parseProductWriteInput(
    baseInput({
      name: "ا".repeat(121),
      slug: "Bad Slug!",
      subtitle: "س".repeat(161),
      description: "و".repeat(4001),
      categoryId: "not-a-uuid",
      price: "12.5",
      compareAtPrice: "100.25",
      badge: "unknown",
      stockQuantity: "-1",
      sku: "bad sku!",
      sortOrder: "-3",
    }),
  );

  assert.equal(invalid.ok, false);
  if (invalid.ok) return;

  for (const field of [
    "name",
    "slug",
    "subtitle",
    "description",
    "categoryId",
    "price",
    "compareAtPrice",
    "badge",
    "stockQuantity",
    "sku",
    "sortOrder",
  ]) {
    assert.ok(invalid.fieldErrors[field], `يجب أن يحتوي ${field} على رسالة خطأ`);
  }
});

test("تحقق المنتج: السعر السابق يجب أن يكون أكبر من الحالي والأسعار أعداد صحيحة غير سالبة", () => {
  const equals = parseProductWriteInput(baseInput({ price: "10000", compareAtPrice: "10000" }));
  assert.equal(equals.ok, false);
  if (!equals.ok) assert.ok(equals.fieldErrors.compareAtPrice);

  const less = parseProductWriteInput(baseInput({ price: "15000", compareAtPrice: "12000" }));
  assert.equal(less.ok, false);
  if (!less.ok) assert.ok(less.fieldErrors.compareAtPrice);

  for (const price of ["-1", "1.5", "1e4", "abc", "", "999999999999"]) {
    const result = parseProductWriteInput(baseInput({ price }));
    assert.equal(result.ok, false, `السعر ${JSON.stringify(price)} يجب أن يُرفض`);
    if (!result.ok) assert.ok(result.fieldErrors.price);
  }

  const zeroPrice = parseProductWriteInput(baseInput({ price: "0" }));
  assert.equal(zeroPrice.ok, true);
  if (zeroPrice.ok) assert.equal(zeroPrice.data.price, 0);

  const emptyCompare = parseProductWriteInput(baseInput({ price: "5000", compareAtPrice: "   " }));
  assert.equal(emptyCompare.ok, true);
  if (emptyCompare.ok) assert.equal(emptyCompare.data.compareAtPrice, null);
});

test("تحقق المنتج: المتغيرات ترفض الصف الفارغ اللون بلا اسم والكود الخاطئ والتكرار", () => {
  const result = parseProductWriteInput(
    baseInput({
      variants: [
        { size: "M", colorName: "أسود", colorHex: "#123456" },
        { size: "M", colorName: "أسود" },
        { colorName: "أبيض", colorHex: "123456" },
        { size: "  " },
        { size: "L", sku: "SKU-1" },
        { size: "XL", sku: "sku-1" },
        { colorName: "أحمر", colorHex: "#abcdef", priceDelta: "1.5", stockQuantity: "-2" },
      ],
    }),
  );

  assert.equal(result.ok, false);
  if (result.ok) return;

  assert.ok(result.fieldErrors["variants.1.size"], "المقاس/اللون المكرر يجب أن يُرفض");
  assert.ok(result.fieldErrors["variants.2.colorHex"], "كود اللون غير الصحيح يجب أن يُرفض");
  assert.ok(result.fieldErrors["variants.3.size"], "الصف الفارغ يجب أن يُرفض");
  assert.ok(result.fieldErrors["variants.5.sku"], "SKU المكرر يجب أن يُرفض");
  assert.ok(result.fieldErrors["variants.6.priceDelta"]);
  assert.ok(result.fieldErrors["variants.6.stockQuantity"]);

  const tooMany = parseProductWriteInput(
    baseInput({
      variants: Array.from({ length: 51 }, (_, index) => ({ size: `S${index}` })),
    }),
  );
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) assert.ok(tooMany.fieldErrors.variants);

  const nonArray = parseProductWriteInput(baseInput({ variants: "كل المقاسات" }));
  assert.equal(nonArray.ok, false);
  if (!nonArray.ok) assert.ok(nonArray.fieldErrors.variants);
});

test("فلاتر الإدارة: تنظيف البحث ورفض التصنيف/الحالة غير الصالحة", () => {
  assert.equal(sanitizeProductSearchQuery("  عباية%, (أسود)_  "), "عباية أسود");
  assert.equal(sanitizeProductSearchQuery(undefined), "");
  assert.equal(sanitizeProductSearchQuery("ا".repeat(100)).length, 60);

  const parsed = parseAdminProductFilters({
    q: ["  عباية  ", "ثاني"],
    category: [CATEGORY_ID, OTHER_PRODUCT_ID],
    status: "published",
  });
  assert.deepEqual(parsed, {
    query: "عباية",
    categoryId: CATEGORY_ID,
    status: "published",
  });

  const fallback = parseAdminProductFilters({
    q: "   ",
    category: "not-uuid",
    status: "archived",
  });
  assert.deepEqual(fallback, { query: "", categoryId: "", status: "all" });

  assert.deepEqual(parseAdminProductFilters({ status: "draft" }).status, "draft");
});

test("توليد الرابط المختصر: يقبل اللاتيني ويعيد فارغاً للعربي", () => {
  assert.equal(slugifyProductName("Abaya Silk — Black 2026"), "abaya-silk-black-2026");
  assert.equal(slugifyProductName("  عباية حرير  "), "");
  assert.equal(slugifyProductName("---"), "");
});

test("تحقق الصور: كشف الأنواع من البايتات السحرية ورفض الملفات المبتورة أو غير المدعومة", () => {
  assert.equal(detectProductImageMime(JPEG_BYTES), "image/jpeg");
  assert.equal(detectProductImageMime(PNG_BYTES), "image/png");
  assert.equal(detectProductImageMime(WEBP_BYTES), "image/webp");

  assert.equal(detectProductImageMime(new Uint8Array()), null);
  assert.equal(detectProductImageMime(new Uint8Array([0xff, 0xd8])), null);
  assert.equal(detectProductImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), null);
  assert.equal(detectProductImageMime(new TextEncoder().encode("RIFFxxxxWAVE")), null);
  assert.equal(detectProductImageMime(new TextEncoder().encode("GIF89a")), null);
  assert.equal(detectProductImageMime(new TextEncoder().encode("<svg></svg>")), null);
});

test("تحقق الصور: يقبل JPG/PNG/WebP الصالحة ويرفض الفارغ والكبير والمنتحل", () => {
  const jpeg = validateProductImageFile({
    bytes: JPEG_BYTES,
    fileName: "عباية.JPG",
    declaredMimeType: "image/jpeg",
  });
  assert.equal(jpeg.ok, true);
  if (jpeg.ok) {
    assert.equal(jpeg.mimeType, "image/jpeg");
    assert.equal(jpeg.extension, "jpg");
    assert.equal(jpeg.size, JPEG_BYTES.byteLength);
  }

  const jpegLongExtension = validateProductImageFile({
    bytes: JPEG_BYTES,
    fileName: "abaya.jpeg",
    declaredMimeType: "image/jpeg; charset=binary",
  });
  assert.equal(jpegLongExtension.ok, true);

  const png = validateProductImageFile({
    bytes: PNG_BYTES,
    fileName: "abaya.png",
    declaredMimeType: "image/png",
  });
  assert.equal(png.ok, true);
  if (png.ok) assert.equal(png.extension, "png");

  const webp = validateProductImageFile({ bytes: WEBP_BYTES, fileName: "abaya.webp" });
  assert.equal(webp.ok, true);
  if (webp.ok) assert.equal(webp.extension, "webp");

  const atLimit = validateProductImageFile({
    bytes: sized(JPEG_BYTES, PRODUCT_IMAGE_MAX_BYTES),
    fileName: "limit.jpg",
  });
  assert.equal(atLimit.ok, true);

  const cases: Array<{
    input: Parameters<typeof validateProductImageFile>[0];
    code: string;
  }> = [
    { input: { bytes: new Uint8Array(), fileName: "empty.jpg" }, code: "empty" },
    {
      input: { bytes: sized(JPEG_BYTES, PRODUCT_IMAGE_MAX_BYTES + 1), fileName: "big.jpg" },
      code: "too_large",
    },
    {
      input: {
        bytes: new TextEncoder().encode("MZ\u0090\u0000not-an-image"),
        fileName: "fake.jpg",
        declaredMimeType: "image/jpeg",
      },
      code: "unsupported_type",
    },
    {
      input: { bytes: JPEG_BYTES, fileName: "fake.png", declaredMimeType: "image/png" },
      code: "type_mismatch",
    },
    {
      input: { bytes: JPEG_BYTES, fileName: "fake.png", declaredMimeType: "image/jpeg" },
      code: "extension_mismatch",
    },
    { input: { bytes: JPEG_BYTES, fileName: "no-extension" }, code: "extension_mismatch" },
    { input: { bytes: JPEG_BYTES, fileName: "fake.webp" }, code: "extension_mismatch" },
  ];

  for (const { input, code } of cases) {
    const result = validateProductImageFile(input);
    assert.equal(result.ok, false, `الحالة ${code} يجب أن تُرفض`);
    if (!result.ok) assert.equal(result.code, code);
  }
});

test("مسارات صور المنتجات: تُبنى من الخادم فقط وتُرفض المسارات الخارجة عن مجلد المنتج", () => {
  const built = buildProductImageStoragePath(PRODUCT_ID, "jpg", FILE_ID);
  assert.equal(built, `${PRODUCT_ID}/${FILE_ID}.jpg`);

  assert.equal(buildProductImageStoragePath("not-a-uuid", "jpg", FILE_ID), null);
  assert.equal(buildProductImageStoragePath(PRODUCT_ID, "gif" as "jpg", FILE_ID), null);
  assert.equal(buildProductImageStoragePath(PRODUCT_ID, "jpg", "../../etc/passwd"), null);

  const parsed = parseProductImageStoragePath(`${PRODUCT_ID}/${FILE_ID}.webp`);
  assert.deepEqual(parsed, { productId: PRODUCT_ID, fileId: FILE_ID, extension: "webp" });

  const rejectedPaths = [
    "",
    "/product-images/abaya.webp",
    "abaya.webp",
    `${PRODUCT_ID}/${FILE_ID}.gif`,
    `${PRODUCT_ID}/${FILE_ID}.jpg.exe`,
    `${PRODUCT_ID}/../${FILE_ID}.jpg`,
    `${PRODUCT_ID}\\${FILE_ID}.jpg`,
    `${PRODUCT_ID}/sub/${FILE_ID}.jpg`,
    `${PRODUCT_ID}/${FILE_ID}.jpg?token=1`,
    `${PRODUCT_ID}/${FILE_ID}`,
  ];

  for (const path of rejectedPaths) {
    assert.equal(parseProductImageStoragePath(path), null, `المسار ${path} يجب أن يُرفض`);
  }

  assert.equal(isOwnedProductImagePath(PRODUCT_ID, `${PRODUCT_ID}/${FILE_ID}.jpg`), true);
  assert.equal(
    isOwnedProductImagePath(PRODUCT_ID.toUpperCase(), `${PRODUCT_ID}/${FILE_ID}.jpg`),
    true,
  );
  assert.equal(isOwnedProductImagePath(PRODUCT_ID, `${OTHER_PRODUCT_ID}/${FILE_ID}.jpg`), false);
  assert.equal(isOwnedProductImagePath("not-a-uuid", `${PRODUCT_ID}/${FILE_ID}.jpg`), false);
  assert.equal(isOwnedProductImagePath(PRODUCT_ID, `../${PRODUCT_ID}/${FILE_ID}.jpg`), false);
});

test("تحقق المواصفات: يطبّع الحقول الاختيارية الخمسة ويفرض حدود الطول", () => {
  const valid = parseProductWriteInput(
    baseInput({
      modelNumber: "  SN-204 ",
      fabric: "  كريب ياباني ",
      cut: "  كلوش ",
      sleeve: "  فراشة ",
      tarha: "  طرحة شيفون مرفقة ",
    }),
  );

  assert.equal(valid.ok, true);
  if (!valid.ok) return;
  assert.equal(valid.data.modelNumber, "SN-204");
  assert.equal(valid.data.fabric, "كريب ياباني");
  assert.equal(valid.data.cut, "كلوش");
  assert.equal(valid.data.sleeve, "فراشة");
  assert.equal(valid.data.tarha, "طرحة شيفون مرفقة");

  const blank = parseProductWriteInput(
    baseInput({ modelNumber: "   ", fabric: "", cut: "  ", sleeve: null, tarha: undefined }),
  );
  assert.equal(blank.ok, true);
  if (!blank.ok) return;
  assert.deepEqual(
    [blank.data.modelNumber, blank.data.fabric, blank.data.cut, blank.data.sleeve, blank.data.tarha],
    [null, null, null, null, null],
  );

  const invalid = parseProductWriteInput(
    baseInput({
      modelNumber: "M".repeat(61),
      fabric: "ف".repeat(81),
      cut: "ق".repeat(81),
      sleeve: "ك".repeat(81),
      tarha: "ط".repeat(121),
    }),
  );
  assert.equal(invalid.ok, false);
  if (invalid.ok) return;
  for (const field of ["modelNumber", "fabric", "cut", "sleeve", "tarha"]) {
    assert.ok(invalid.fieldErrors[field], `يجب أن يحتوي ${field} على رسالة خطأ`);
  }
});

test("تحقق القسم: يقبل بيانات صالحة ويطبّع الحقول", () => {
  const result = parseCategoryWriteInput({
    name: "  عبايات سوداء  ",
    slug: "  Black-Abayas ",
    description: "  وصف  ",
    sortOrder: "10",
    isActive: true,
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.data, {
    department: "abayas",
    name: "عبايات سوداء",
    slug: "black-abayas",
    description: "وصف",
    linkUrl: null,
    sortOrder: 10,
    isActive: true,
  });

  const defaults = parseCategoryWriteInput({ name: "خمارات", slug: "khimars" });
  assert.equal(defaults.ok, true);
  if (defaults.ok) {
    assert.equal(defaults.data.description, null);
    assert.equal(defaults.data.sortOrder, 0);
    assert.equal(defaults.data.isActive, false);
  }
});

test("تحقق القسم: يرفض الحقول الناقصة أو غير الصالحة", () => {
  const invalid = parseCategoryWriteInput({ name: "", slug: "Bad Slug!", sortOrder: "-1" });
  assert.equal(invalid.ok, false);
  if (invalid.ok) return;
  assert.ok(invalid.fieldErrors.name);
  assert.ok(invalid.fieldErrors.slug);
  assert.ok(invalid.fieldErrors.sortOrder);

  const missing = parseCategoryWriteInput({});
  assert.equal(missing.ok, false);
  if (!missing.ok) {
    assert.ok(missing.fieldErrors.name);
    assert.ok(missing.fieldErrors.slug);
  }

  const tooLong = parseCategoryWriteInput({
    name: "ا".repeat(81),
    slug: "a".repeat(61),
    description: "و".repeat(301),
  });
  assert.equal(tooLong.ok, false);
  if (!tooLong.ok) {
    assert.ok(tooLong.fieldErrors.name);
    assert.ok(tooLong.fieldErrors.slug);
    assert.ok(tooLong.fieldErrors.description);
  }

  const notObject = parseCategoryWriteInput("قسم");
  assert.equal(notObject.ok, false);
  if (!notObject.ok) assert.ok(notObject.fieldErrors._form);
});

test("مسارات صور الأقسام: تُبنى من الخادم فقط وتُرفض المسارات الخارجة عن مجلد القسم", () => {
  const built = buildCategoryImageStoragePath(CATEGORY_ID, "webp", FILE_ID);
  assert.equal(built, `${CATEGORY_ID}/${FILE_ID}.webp`);

  assert.equal(buildCategoryImageStoragePath("not-a-uuid", "jpg", FILE_ID), null);
  assert.equal(buildCategoryImageStoragePath(CATEGORY_ID, "gif" as never, FILE_ID), null);
  assert.equal(buildCategoryImageStoragePath(CATEGORY_ID, "jpg", "not-a-uuid"), null);

  assert.deepEqual(parseCategoryImageStoragePath(`${CATEGORY_ID}/${FILE_ID}.jpg`), {
    categoryId: CATEGORY_ID,
    fileId: FILE_ID,
    extension: "jpg",
  });

  for (const path of [
    "",
    `${OTHER_PRODUCT_ID}/${FILE_ID}.jpg`,
    `${CATEGORY_ID}/../${OTHER_PRODUCT_ID}/${FILE_ID}.jpg`,
    `/${CATEGORY_ID}/${FILE_ID}.jpg`,
    `${CATEGORY_ID}\\${FILE_ID}.jpg`,
    `${CATEGORY_ID}/${FILE_ID}.gif`,
    `${CATEGORY_ID}/${FILE_ID}.jpg.exe`,
    "category.jpg",
  ]) {
    assert.equal(isOwnedCategoryImagePath(CATEGORY_ID, path), false, path);
  }

  assert.equal(isOwnedCategoryImagePath(CATEGORY_ID, `${CATEGORY_ID}/${FILE_ID}.jpg`), true);
  assert.equal(isOwnedCategoryImagePath(CATEGORY_ID, `${OTHER_PRODUCT_ID}/${FILE_ID}.jpg`), false);
  assert.equal(CATEGORY_IMAGE_MAX_BYTES, 5 * 1024 * 1024);
});
