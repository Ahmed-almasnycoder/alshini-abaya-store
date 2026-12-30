import "server-only";

import { connection, NextResponse, type NextRequest } from "next/server";

import { getAdminContext } from "@/lib/admin/auth";
import { PRODUCT_IMAGE_MAX_BYTES, PRODUCT_IMAGE_MIME_TYPES } from "@/lib/admin/image-validation";
import { uploadProductImageForAdmin } from "@/lib/admin/service";
import { logServerError } from "@/lib/supabase/errors";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
} as const;

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ ok: false, code, message }, { status, headers: NO_STORE_HEADERS });
}

function statusForCode(code: string): number {
  switch (code) {
    case "unauthenticated":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "limit_reached":
    case "conflict":
      return 409;
    case "invalid_file":
    case "invalid_input":
      return 400;
    case "storage_error":
      return 502;
    case "unavailable":
      return 503;
    default:
      return 500;
  }
}

/**
 * رفع صورة لمنتج — Route Handler خادمي:
 * - يتحقق من صلاحية الأدمن عبر الجلسة و`profiles.role` قبل قراءة الملف.
 * - حد الحجم والنوع يُفحص هنا أيضاً، والتحقق الكامل (بايتات سحرية ومسار التخزين) في الخدمة.
 * - يستخدم جلسة المستخدم (RLS) لرفع الكائن وإدراج الصف؛ لا يُستخدم أي مفتاح سري.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  await connection();

  const auth = await getAdminContext();

  if (!auth.ok) {
    return errorResponse(auth.code, auth.message, statusForCode(auth.code));
  }

  const contentLength = Number(request.headers.get("content-length") ?? "");

  if (Number.isFinite(contentLength) && contentLength > PRODUCT_IMAGE_MAX_BYTES + 512 * 1024) {
    return errorResponse("invalid_file", "حجم الصورة يتجاوز 5 ميجابايت.", 413);
  }

  const { id } = await context.params;

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch (error) {
    logServerError("admin:image-upload-formdata", error);
    return errorResponse("invalid_request", "تعذّر قراءة بيانات الصورة المرفوعة.", 400);
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return errorResponse("invalid_file", "لم يُرفق ملف صورة صالح.", 400);
  }

  if (file.size === 0) {
    return errorResponse("invalid_file", "الملف فارغ.", 400);
  }

  if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return errorResponse("invalid_file", "حجم الصورة يتجاوز 5 ميجابايت.", 413);
  }

  if (file.type && !(PRODUCT_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return errorResponse(
      "invalid_file",
      "صيغة الصورة غير مدعومة. المسموح: JPG أو PNG أو WebP.",
      415,
    );
  }

  let bytes: Uint8Array;

  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch (error) {
    logServerError("admin:image-upload-read", error);
    return errorResponse("invalid_file", "تعذّر قراءة ملف الصورة.", 400);
  }

  const colorNameRaw = formData.get("colorName");
  const colorHexRaw = formData.get("colorHex");

  const result = await uploadProductImageForAdmin(id, {
    bytes,
    fileName: file.name,
    declaredMimeType: file.type || undefined,
    isPrimary: formData.get("isPrimary") === "true",
    colorName: typeof colorNameRaw === "string" ? colorNameRaw : null,
    colorHex: typeof colorHexRaw === "string" ? colorHexRaw : null,
  });

  if (!result.ok) {
    return errorResponse(result.code, result.message, statusForCode(result.code));
  }

  return NextResponse.json(
    { ok: true, image: result.image },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
