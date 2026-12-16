import assert from "node:assert/strict";
import { test } from "node:test";

import {
  PAYMENT_PROOF_MAX_BYTES,
  buildPaymentProofStoragePath,
  canUserUploadPaymentProof,
  detectPaymentProofMime,
  isPaymentProofUuid,
  parsePaymentProofStoragePath,
  validatePaymentProofFile,
} from "../src/lib/storage/validation.ts";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);
const PDF_BYTES = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n");

function sized(header: Uint8Array, totalBytes: number): Uint8Array {
  const bytes = new Uint8Array(totalBytes);
  bytes.set(header);
  return bytes;
}

test("detectPaymentProofMime يكتشف الأنواع المسموحة من البايتات السحرية", () => {
  assert.equal(detectPaymentProofMime(JPEG_BYTES), "image/jpeg");
  assert.equal(detectPaymentProofMime(PNG_BYTES), "image/png");
  assert.equal(detectPaymentProofMime(WEBP_BYTES), "image/webp");
  assert.equal(detectPaymentProofMime(PDF_BYTES), "application/pdf");
});

test("detectPaymentProofMime يرفض المحتوى غير المدعوم والبايتات المبتورة", () => {
  assert.equal(detectPaymentProofMime(new Uint8Array()), null);
  assert.equal(detectPaymentProofMime(new TextEncoder().encode("GIF89a")), null);
  assert.equal(detectPaymentProofMime(new Uint8Array([0xff, 0xd8])), null);
  assert.equal(detectPaymentProofMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), null);
  assert.equal(detectPaymentProofMime(new TextEncoder().encode("RIFFxxxxWAVE")), null);
  assert.equal(detectPaymentProofMime(new TextEncoder().encode("<html>")), null);
});

test("validatePaymentProofFile يقبل ملفاً صالحاً ويستنتج النوع والامتداد القياسي", () => {
  const jpeg = validatePaymentProofFile({
    bytes: JPEG_BYTES,
    fileName: "إيصال-التحويل.JPG",
    declaredMimeType: "image/jpeg",
  });
  assert.equal(jpeg.ok, true);
  if (!jpeg.ok) return;
  assert.equal(jpeg.mimeType, "image/jpeg");
  assert.equal(jpeg.extension, "jpg");
  assert.equal(jpeg.size, JPEG_BYTES.byteLength);

  const png = validatePaymentProofFile({ bytes: PNG_BYTES, fileName: "receipt.png" });
  assert.equal(png.ok, true);
  if (!png.ok) return;
  assert.equal(png.mimeType, "image/png");
  assert.equal(png.extension, "png");

  const webp = validatePaymentProofFile({
    bytes: WEBP_BYTES,
    fileName: "receipt.webp",
    declaredMimeType: "image/webp",
  });
  assert.equal(webp.ok, true);
  if (!webp.ok) return;
  assert.equal(webp.extension, "webp");

  const pdf = validatePaymentProofFile({
    bytes: PDF_BYTES,
    fileName: "transfer.pdf",
    declaredMimeType: "application/pdf",
  });
  assert.equal(pdf.ok, true);
  if (!pdf.ok) return;
  assert.equal(pdf.mimeType, "application/pdf");
  assert.equal(pdf.extension, "pdf");
});

test("validatePaymentProofFile يرفض الملف الفارغ والأكبر من 5 MB", () => {
  const empty = validatePaymentProofFile({ bytes: new Uint8Array(), fileName: "empty.jpg" });
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.code, "empty");

  const atLimit = validatePaymentProofFile({
    bytes: sized(JPEG_BYTES, PAYMENT_PROOF_MAX_BYTES),
    fileName: "receipt.jpg",
  });
  assert.equal(atLimit.ok, true);

  const tooLarge = validatePaymentProofFile({
    bytes: sized(JPEG_BYTES, PAYMENT_PROOF_MAX_BYTES + 1),
    fileName: "receipt.jpg",
  });
  assert.equal(tooLarge.ok, false);
  if (!tooLarge.ok) assert.equal(tooLarge.code, "too_large");
});

test("validatePaymentProofFile يرفض التنكّر في النوع المعلن أو الامتداد", () => {
  const disguisedExecutable = validatePaymentProofFile({
    bytes: new TextEncoder().encode("MZ\u0090\u0000not-an-image"),
    fileName: "receipt.jpg",
    declaredMimeType: "image/jpeg",
  });
  assert.equal(disguisedExecutable.ok, false);
  if (!disguisedExecutable.ok) assert.equal(disguisedExecutable.code, "unsupported_type");

  const wrongExtension = validatePaymentProofFile({
    bytes: JPEG_BYTES,
    fileName: "receipt.png",
    declaredMimeType: "image/jpeg",
  });
  assert.equal(wrongExtension.ok, false);
  if (!wrongExtension.ok) assert.equal(wrongExtension.code, "extension_mismatch");

  const missingExtension = validatePaymentProofFile({ bytes: JPEG_BYTES, fileName: "receipt" });
  assert.equal(missingExtension.ok, false);
  if (!missingExtension.ok) assert.equal(missingExtension.code, "extension_mismatch");

  const wrongDeclared = validatePaymentProofFile({
    bytes: JPEG_BYTES,
    fileName: "receipt.jpg",
    declaredMimeType: "application/pdf",
  });
  assert.equal(wrongDeclared.ok, false);
  if (!wrongDeclared.ok) assert.equal(wrongDeclared.code, "type_mismatch");
});

test("parsePaymentProofStoragePath يفرض بنية {user_id}/{order_id}/{file_name}", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  const orderId = "22222222-2222-4222-8222-222222222222";

  const parsed = parsePaymentProofStoragePath(`${userId}/${orderId}/receipt.jpg`);
  assert.deepEqual(parsed, { userId, orderId, fileName: "receipt.jpg" });

  assert.equal(parsePaymentProofStoragePath(""), null);
  assert.equal(parsePaymentProofStoragePath(`/${userId}/${orderId}/receipt.jpg`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}/../secret.jpg`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}/sub/receipt.jpg`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}`), null);
  assert.equal(parsePaymentProofStoragePath(`../../${orderId}/receipt.jpg`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}/receipt.exe`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}/receipt.jpg.exe`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}/.hidden.jpg`), null);
  assert.equal(parsePaymentProofStoragePath(`not-a-uuid/${orderId}/receipt.jpg`), null);
  assert.equal(parsePaymentProofStoragePath(`${userId}/${orderId}/ملف.jpg`), null);
});

test("isPaymentProofUuid وcanUserUploadPaymentProof يفرضان الملكية وحالة الطلب", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  const otherUser = "33333333-3333-4333-8333-333333333333";
  const orderId = "22222222-2222-4222-8222-222222222222";

  assert.equal(isPaymentProofUuid(userId), true);
  assert.equal(isPaymentProofUuid(userId.toUpperCase()), true);
  assert.equal(isPaymentProofUuid("not-a-uuid"), false);
  assert.equal(isPaymentProofUuid(`${orderId}/receipt.jpg`), false);

  assert.equal(canUserUploadPaymentProof(userId, { userId, status: "pending" }), true);
  assert.equal(canUserUploadPaymentProof(userId, { userId, status: "confirmed" }), true);
  assert.equal(canUserUploadPaymentProof(userId, { userId, status: "cancelled" }), false);
  assert.equal(canUserUploadPaymentProof(userId, { userId: otherUser, status: "pending" }), false);
  assert.equal(canUserUploadPaymentProof(userId, { userId: null, status: "pending" }), false);
  assert.equal(canUserUploadPaymentProof("", { userId: "", status: "pending" }), false);
});

test("buildPaymentProofStoragePath يولّد مساراً خادمياً بأجزاء UUID صغيرة", () => {
  const userId = "AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA";
  const orderId = "BBBBBBBB-BBBB-4BBB-8BBB-BBBBBBBBBBBB";
  const fileId = "CCCCCCCC-CCCC-4CCC-8CCC-CCCCCCCCCCCC";

  assert.equal(
    buildPaymentProofStoragePath(userId, orderId, "jpg", fileId),
    `${userId.toLowerCase()}/${orderId.toLowerCase()}/${fileId.toLowerCase()}.jpg`,
  );
  assert.equal(
    buildPaymentProofStoragePath(userId, orderId, "webp", fileId)?.endsWith(".webp"),
    true,
  );
  assert.equal(buildPaymentProofStoragePath("not-uuid", orderId, "jpg", fileId), null);
  assert.equal(buildPaymentProofStoragePath(userId, "not-uuid", "jpg", fileId), null);
  assert.equal(buildPaymentProofStoragePath(userId, orderId, "jpg", "not-uuid"), null);
  assert.equal(
    buildPaymentProofStoragePath(userId, orderId, "pdf", fileId)?.endsWith(".pdf"),
    true,
  );
});
