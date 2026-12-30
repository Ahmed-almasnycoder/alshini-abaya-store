"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, LoaderCircle, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { FormAlert } from "@/components/auth/auth-field";
import {
  AdminField,
  adminErrorInputClass,
  adminInputClass,
  adminTextareaClass,
} from "@/components/admin/form-field";
import { ProductArt } from "@/components/product/product-art";
import { Button } from "@/components/ui/button";
import {
  deleteCategoryImageAction,
  saveCategoryAction,
  uploadCategoryImageAction,
} from "@/lib/admin/actions";
import { CATEGORY_IMAGE_MAX_BYTES, PRODUCT_IMAGE_ACCEPT } from "@/lib/admin/image-validation";
import type { AdminCategory } from "@/lib/admin/types";
import { CATEGORY_LIMITS, parseCategoryWriteInput } from "@/lib/admin/validation";
import { defaultCategoryHref, resolveCategoryHref } from "@/lib/catalog/category-link";
import { cn } from "@/lib/utils";

type CategoryFormProps = {
  readonly mode: "create" | "edit";
  readonly category?: AdminCategory;
};

type CategoryFormState = {
  department: "abayas" | "daraa";
  name: string;
  slug: string;
  description: string;
  linkUrl: string;
  sortOrder: string;
  isActive: boolean;
};

const ROOT_CATEGORY_SLUGS = new Set(["abayas", "daraa"]);

export function CategoryForm({ mode, category }: CategoryFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(category?.imageUrl ?? null);
  const [imagePath, setImagePath] = useState<string | null>(category?.imagePath ?? null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<CategoryFormState>({
    department: category?.department === "daraa" ? "daraa" : "abayas",
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    linkUrl: category?.linkUrl ?? "",
    sortOrder: String(category?.sortOrder ?? 0),
    isActive: category?.isActive ?? true,
  });

  const setField = <K extends keyof CategoryFormState>(key: K, value: CategoryFormState[K]) => {
    setState((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || uploading) return;
    setFormError(null);

    const parsed = parseCategoryWriteInput(state);
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors);
      setFormError("راجعي الحقول المحددة ثم أعيدي المحاولة.");
      return;
    }

    setSaving(true);
    startTransition(async () => {
      try {
        const result = await saveCategoryAction({
          id: category?.id,
          department: parsed.data.department,
          name: parsed.data.name,
          slug: parsed.data.slug,
          description: parsed.data.description,
          linkUrl: parsed.data.linkUrl,
          sortOrder: parsed.data.sortOrder,
          isActive: parsed.data.isActive,
        });

        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          setFormError(result.message);
          toast.error(result.message);
          return;
        }

        toast.success(
          result.message,
          result.warning ? { description: result.warning } : undefined,
        );
        if (mode === "create") {
          router.push(`/admin/categories/${result.categoryId}/edit`);
        } else {
          router.refresh();
        }
      } catch {
        setFormError("تعذّر حفظ القسم حالياً.");
        toast.error("تعذّر حفظ القسم حالياً.");
      } finally {
        setSaving(false);
      }
    });
  };

  const onUpload = async (file: File | null) => {
    if (!file || !category?.id) return;
    if (file.size > CATEGORY_IMAGE_MAX_BYTES) {
      toast.error("حجم الصورة يتجاوز 5 ميجابايت.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("categoryId", category.id);
      fd.set("file", file);
      const result = await uploadCategoryImageAction(fd);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setImageUrl(result.imageUrl ?? null);
      setImagePath(result.imagePath ?? null);
      toast.success(
        result.message,
        result.warning ? { description: result.warning } : undefined,
      );
      router.refresh();
    } catch {
      toast.error("تعذّر رفع صورة القسم.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onDeleteImage = () => {
    if (!category?.id || uploading) return;
    setUploading(true);
    startTransition(async () => {
      try {
        const result = await deleteCategoryImageAction(category.id);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        setImageUrl(null);
        setImagePath(null);
        toast.success(
          result.message,
          result.warning ? { description: result.warning } : undefined,
        );
        router.refresh();
      } catch {
        toast.error("تعذّر حذف صورة القسم.");
      } finally {
        setUploading(false);
      }
    });
  };

  const busy = saving || pending || uploading;
  const isRoot = category ? ROOT_CATEGORY_SLUGS.has(category.slug) : false;
  const previewSlug = state.slug.trim() || "category-slug";
  const previewHref = resolveCategoryHref(previewSlug, state.linkUrl, state.department);
  const previewName = state.name.trim() || "اسم القسم";
  const previewDescription = state.description.trim();

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-gold-700">
            {mode === "create" ? "قسم جديد" : "تعديل قسم"}
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink-950 sm:text-3xl">
            {mode === "create" ? "إضافة قسم" : "تعديل بيانات القسم"}
          </h1>
          <p className="mt-2 text-xs leading-6 text-ink-500">
            {mode === "create"
              ? "أضيفي قسماً فرعياً ضمن العبايات أو الدروع."
              : "عدّلي بيانات القسم الظاهرة في الكتالوج. إخفاء القسم لا يحذف المنتجات ولا يغيّر تصنيفها."}
          </p>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="gap-2"
          disabled={busy || isRoot}
        >
          {saving ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-3.5" aria-hidden="true" />
          )}
          {mode === "create" ? "إنشاء القسم" : "حفظ التغييرات"}
        </Button>
      </div>

      {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
      {isRoot ? (
        <FormAlert tone="info">
          هذا تصنيف جذري تقني؛ لا يمكن تغيير رابطه ولا إخفاؤه ولا تعديل صورته.
        </FormAlert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-lg font-bold text-ink-950">بيانات القسم</h2>
          <div className="mt-5 space-y-4">
            <AdminField
              id="category-department"
              label="القسم الرئيسي"
              hint={
                mode === "edit"
                  ? "لا يمكن نقل القسم بين العبايات والدروع بعد الإنشاء."
                  : "اختاري القسم الرئيسي الذي ينتمي إليه هذا التصنيف."
              }
              error={fieldErrors.department}
              required
            >
              <select
                id="category-department"
                value={state.department}
                onChange={(event) =>
                  setField("department", event.target.value === "daraa" ? "daraa" : "abayas")
                }
                className={cn(adminInputClass, fieldErrors.department && adminErrorInputClass)}
                disabled={busy || isRoot || mode === "edit"}
              >
                <option value="abayas">العبايات</option>
                <option value="daraa">الدروع</option>
              </select>
            </AdminField>

            <AdminField
              id="category-name"
              label="اسم القسم"
              error={fieldErrors.name}
              required
            >
              <input
                id="category-name"
                value={state.name}
                onChange={(event) => setField("name", event.target.value)}
                className={cn(adminInputClass, fieldErrors.name && adminErrorInputClass)}
                maxLength={CATEGORY_LIMITS.name}
                disabled={busy || isRoot}
                aria-invalid={fieldErrors.name ? true : undefined}
                aria-describedby={fieldErrors.name ? "category-name-error" : undefined}
                required
              />
            </AdminField>

            <AdminField
              id="category-slug"
              label="الرابط المختصر (Slug)"
              hint="أحرف لاتينية صغيرة وأرقام وشرطات فقط."
              error={fieldErrors.slug}
              required
            >
              <input
                id="category-slug"
                dir="ltr"
                value={state.slug}
                onChange={(event) => setField("slug", event.target.value.toLowerCase())}
                className={cn(
                  adminInputClass,
                  "font-mono text-[13px]",
                  fieldErrors.slug && adminErrorInputClass,
                )}
                maxLength={CATEGORY_LIMITS.slug}
                disabled={busy || isRoot}
                aria-invalid={fieldErrors.slug ? true : undefined}
                aria-describedby={fieldErrors.slug ? "category-slug-error" : undefined}
                required
              />
            </AdminField>

            <AdminField
              id="category-description"
              label="وصف القسم"
              optional
              error={fieldErrors.description}
            >
              <textarea
                id="category-description"
                value={state.description}
                onChange={(event) => setField("description", event.target.value)}
                className={cn(
                  adminTextareaClass,
                  fieldErrors.description && adminErrorInputClass,
                )}
                maxLength={CATEGORY_LIMITS.description}
                disabled={busy || isRoot}
                aria-invalid={fieldErrors.description ? true : undefined}
                aria-describedby={
                  fieldErrors.description ? "category-description-error" : undefined
                }
              />
            </AdminField>

            <AdminField
              id="category-link-url"
              label="وجهة رابط القسم"
              optional
              hint={`اتركيه فارغاً لاستخدام الوجهة الافتراضية (${defaultCategoryHref(previewSlug, state.department)}). يُسمح بالمسارات الداخلية فقط.`}
              error={fieldErrors.linkUrl}
            >
              <input
                id="category-link-url"
                dir="ltr"
                value={state.linkUrl}
                onChange={(event) => setField("linkUrl", event.target.value)}
                placeholder={defaultCategoryHref(previewSlug, state.department)}
                className={cn(
                  adminInputClass,
                  "font-mono text-[13px]",
                  fieldErrors.linkUrl && adminErrorInputClass,
                )}
                maxLength={CATEGORY_LIMITS.linkUrl}
                disabled={busy || isRoot}
                aria-invalid={fieldErrors.linkUrl ? true : undefined}
                aria-describedby={fieldErrors.linkUrl ? "category-link-url-error" : undefined}
              />
            </AdminField>

            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField
                id="category-sort"
                label="ترتيب الظهور"
                error={fieldErrors.sortOrder}
              >
                <input
                  id="category-sort"
                  inputMode="numeric"
                  value={state.sortOrder}
                  onChange={(event) => setField("sortOrder", event.target.value)}
                  className={cn(adminInputClass, fieldErrors.sortOrder && adminErrorInputClass)}
                  disabled={busy || isRoot}
                  aria-invalid={fieldErrors.sortOrder ? true : undefined}
                  aria-describedby={fieldErrors.sortOrder ? "category-sort-error" : undefined}
                />
              </AdminField>
              <label className="flex items-center gap-3 self-end rounded-2xl border border-ink-900/10 bg-ivory-50/60 px-4 py-3 text-sm text-ink-800">
                <input
                  type="checkbox"
                  checked={state.isActive}
                  onChange={(event) => setField("isActive", event.target.checked)}
                  disabled={busy || isRoot}
                  className="size-4 accent-gold-700"
                />
                ظاهر في المتجر
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-lg font-bold text-ink-950">صورة القسم</h2>
          <p className="mt-2 text-xs leading-6 text-ink-500">
            اختيارية. تظهر حيثما يدعم العرض صورة القسم. الصيغ: JPG/PNG/WebP، حتى 5MB.
          </p>

          <div className="media-frame mt-5 aspect-[4/5] overflow-hidden rounded-2xl border border-ink-900/10 bg-ivory-100">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={state.name || "صورة القسم"}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="grid h-full place-items-center text-ink-300">
                <ImagePlus className="size-8" aria-hidden="true" />
              </div>
            )}
          </div>

          {mode === "edit" && category?.id ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <input
                ref={fileRef}
                type="file"
                accept={PRODUCT_IMAGE_ACCEPT}
                className="hidden"
                onChange={(event) => void onUpload(event.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2"
                disabled={busy || isRoot}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="size-3.5" aria-hidden="true" />
                )}
                {imagePath ? "استبدال الصورة" : "رفع صورة"}
              </Button>
              {imagePath ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-2 text-rose-700 hover:text-rose-800"
                  disabled={busy || isRoot}
                  onClick={onDeleteImage}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  حذف الصورة
                </Button>
              ) : null}
            </div>
          ) : (
          <p className="mt-4 rounded-xl border border-dashed border-ink-900/12 bg-ivory-50/60 px-4 py-3 text-[11px] leading-6 text-ink-500">
            احفظي القسم أولاً ثم أضيفي صورته من صفحة التعديل.
          </p>
        )}

          <div className="mt-6 border-t border-ink-900/10 pt-5">
            <h3 className="font-display text-sm font-bold text-ink-950">
              معاينة البطاقة قبل الحفظ
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-ink-500">
              تحاكي شكل ظهور القسم في الصفحة الرئيسية.
            </p>

            <div className="mt-4 max-w-[220px] rounded-[1.35rem]">
              <div className="relative aspect-[2/3] media-frame overflow-hidden rounded-[1.35rem] border border-ink-900/10 bg-ivory-100">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt={previewName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <ProductArt art={state.department === "daraa" ? "daraa" : "abaya"} tone="ink" />
                )}
              </div>
              <div className="flex items-center justify-between gap-2 px-1 pt-3">
                <p className="truncate font-display text-base font-bold text-ink-950">
                  {previewName}
                </p>
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-ink-900/10 text-ink-500">
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                </span>
              </div>
              {previewDescription ? (
                <p className="mt-1 line-clamp-2 px-1 text-[11px] leading-5 text-ink-500">
                  {previewDescription}
                </p>
              ) : null}
              <p
                dir="ltr"
                className="mt-1.5 truncate px-1 text-right font-mono text-[10px] text-ink-400"
              >
                {previewHref}
              </p>
            </div>
          </div>
        </section>
      </div>
    </form>
  );
}
