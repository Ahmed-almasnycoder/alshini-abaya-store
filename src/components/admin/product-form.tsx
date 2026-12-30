"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ImagePlus, LoaderCircle, Palette, Save } from "lucide-react";
import { toast } from "sonner";

import { DeleteProductButton } from "@/components/admin/delete-product-button";
import {
  AdminField,
  adminErrorInputClass,
  adminInputClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/form-field";
import {
  ProductImageManager,
  type ImageColorOption,
  type PendingProductImage,
  type ReplacingImageState,
} from "@/components/admin/product-image-manager";
import { VariantEditor, type VariantDraft } from "@/components/admin/variant-editor";
import { FormAlert } from "@/components/auth/auth-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  deleteProductImageAction,
  reorderProductImagesAction,
  saveProductAction,
  setPrimaryProductImageAction,
  updateProductImageColorAction,
} from "@/lib/admin/actions";
import {
  optimizeImageForUpload,
  uploadProductImageWithProgress,
  validateSelectedImageFile,
} from "@/lib/admin/client-upload";
import { MAX_PRODUCT_IMAGES, PRODUCT_IMAGE_ACCEPT } from "@/lib/admin/image-validation";
import type {
  AdminCategory,
  AdminProductDetail,
  AdminProductImage,
  ProductWriteInput,
} from "@/lib/admin/types";
import {
  PRODUCT_BADGE_LABELS,
  PRODUCT_BADGE_VALUES,
  PRODUCT_LIMITS,
  parseProductWriteInput,
} from "@/lib/admin/validation";
import { cn } from "@/lib/utils";

type ProductFormProps =
  | {
      readonly mode: "create";
      readonly categories: readonly AdminCategory[];
      readonly product?: undefined;
    }
  | {
      readonly mode: "edit";
      readonly categories: readonly AdminCategory[];
      readonly product: AdminProductDetail;
    };

const DEPARTMENT_LABELS: Record<string, string> = {
  abayas: "العبايات",
  daraa: "الدروع",
};

function makeKey(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createInitialVariants(product?: AdminProductDetail): VariantDraft[] {
  if (!product) {
    return [];
  }

  return product.variants.map((variant, index) => ({
    key: variant.id || makeKey(`variant-${index}`),
    id: variant.id,
    size: variant.size ?? "",
    colorName: variant.colorName ?? "",
    colorHex: variant.colorHex ?? "",
    sku: variant.sku ?? "",
    priceDelta: String(variant.priceDelta),
    stockQuantity: String(variant.stockQuantity),
    isActive: variant.isActive,
  }));
}

export function ProductForm({ mode, categories, product }: ProductFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && product !== undefined;

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [subtitle, setSubtitle] = useState(product?.subtitle ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice !== null && product?.compareAtPrice !== undefined
      ? String(product.compareAtPrice)
      : "",
  );
  const [stockQuantity, setStockQuantity] = useState(product ? String(product.stockQuantity) : "0");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [modelNumber, setModelNumber] = useState(product?.modelNumber ?? "");
  const [fabric, setFabric] = useState(product?.fabric ?? "");
  const [cut, setCut] = useState(product?.cut ?? "");
  const [sleeve, setSleeve] = useState(product?.sleeve ?? "");
  const [tarha, setTarha] = useState(product?.tarha ?? "");
  const [sortOrder, setSortOrder] = useState(product ? String(product.sortOrder) : "0");
  const [badge, setBadge] = useState<string>(product?.badge ?? "");
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isPublished, setIsPublished] = useState(product?.isPublished ?? false);
  const [variants, setVariants] = useState<VariantDraft[]>(() => createInitialVariants(product));

  const [existingImages, setExistingImages] = useState<AdminProductImage[]>(() => [
    ...(product?.images ?? []),
  ]);
  const [pendingImages, setPendingImages] = useState<PendingProductImage[]>([]);
  const [savedProductId, setSavedProductId] = useState<string | null>(product?.id ?? null);
  const [currentSlug, setCurrentSlug] = useState(product?.slug ?? "");

  const [fieldErrors, setFieldErrors] = useState<Readonly<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [replacing, setReplacing] = useState<ReplacingImageState | null>(null);
  const [quickColorName, setQuickColorName] = useState("");
  const [quickColorHex, setQuickColorHex] = useState("#5b1f2c");
  const [autoCreateColorVariants, setAutoCreateColorVariants] = useState(true);
  const colorUploadInputRef = useRef<HTMLInputElement>(null);
  const colorUploadTargetRef = useRef<{ name: string; hex: string | null } | null>(null);

  const pendingImagesRef = useRef<PendingProductImage[]>([]);

  const selectedCategory = categories.find((item) => item.id === categoryId);
  const isDaraaProduct = selectedCategory?.department === "daraa";

  const availableColors = useMemo<ImageColorOption[]>(() => {
    const map = new Map<string, string | null>();
    for (const variant of variants) {
      const cName = variant.colorName.trim();
      if (cName && !map.has(cName)) {
        map.set(cName, variant.colorHex.trim() || null);
      }
    }
    for (const img of existingImages) {
      const cName = img.colorName?.trim();
      if (cName && !map.has(cName)) {
        map.set(cName, img.colorHex ?? null);
      }
    }
    for (const img of pendingImages) {
      const cName = img.colorName?.trim();
      if (cName && !map.has(cName)) {
        map.set(cName, img.colorHex ?? null);
      }
    }
    return Array.from(map.entries()).map(([colorLabel, hex]) => ({ name: colorLabel, hex }));
  }, [variants, existingImages, pendingImages]);

  useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);

  useEffect(() => {
    return () => {
      for (const item of pendingImagesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const controlsBusy = isSaving || imageBusy;

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!(key in prev)) {
        return prev;
      }

      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updatePending = (key: string, patch: Partial<PendingProductImage>) => {
    setPendingImages((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  };

  const handleAddFiles = (files: readonly File[]) => {
    if (controlsBusy || files.length === 0) {
      return;
    }

    const available = Math.max(
      0,
      MAX_PRODUCT_IMAGES - existingImages.length - pendingImages.length,
    );

    if (available === 0) {
      toast.error(`الحد الأقصى ${MAX_PRODUCT_IMAGES} صورة للمنتج الواحد. احذفي صورة لإضافة غيرها.`);
      return;
    }

    let hasPrimary =
      existingImages.some((image) => image.isPrimary) ||
      pendingImages.some((image) => image.isPrimary);
    const accepted: PendingProductImage[] = [];
    const rejected: string[] = [];
    let overflowed = false;

    for (const file of files) {
      if (accepted.length >= available) {
        overflowed = true;
        continue;
      }

      const validationError = validateSelectedImageFile(file);

      if (validationError) {
        rejected.push(validationError);
        continue;
      }

      const isPrimary = !hasPrimary;
      if (isPrimary) {
        hasPrimary = true;
      }

      accepted.push({
        key: makeKey("pending-image"),
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: "ready",
        error: null,
        isPrimary,
      });
    }

    if (accepted.length > 0) {
      setPendingImages((prev) => [...prev, ...accepted]);
    }

    if (overflowed) {
      toast.error(
        `الحد الأقصى ${MAX_PRODUCT_IMAGES} صورة للمنتج الواحد؛ لم تُضف بعض الملفات الزائدة.`,
      );
    }

    if (rejected.length > 0) {
      rejected.slice(0, 3).forEach((message) => toast.error(message));
      if (rejected.length > 3) {
        toast.error(`و${rejected.length - 3} ملفات أخرى مرفوضة.`);
      }
    }
  };

  const handleRemovePending = (key: string) => {
    if (controlsBusy) {
      return;
    }

    const target = pendingImages.find((item) => item.key === key);

    if (!target || target.status === "uploading") {
      return;
    }

    URL.revokeObjectURL(target.previewUrl);
    setPendingImages((prev) => {
      const remaining = prev.filter((item) => item.key !== key);
      const hasPrimary =
        existingImages.some((image) => image.isPrimary) ||
        remaining.some((image) => image.isPrimary);

      if (!hasPrimary && remaining.length > 0 && existingImages.length === 0) {
        return remaining.map((item, index) => (index === 0 ? { ...item, isPrimary: true } : item));
      }

      return remaining;
    });
  };

  const handleMovePending = (key: string, direction: -1 | 1) => {
    if (controlsBusy) {
      return;
    }

    setPendingImages((prev) => {
      const index = prev.findIndex((item) => item.key === key);
      const targetIndex = index + direction;

      if (index < 0 || targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }

      if (prev[index]?.status === "uploading" || prev[targetIndex]?.status === "uploading") {
        return prev;
      }

      const next = [...prev];
      const [moved] = next.splice(index, 1);
      if (!moved) {
        return prev;
      }
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleSetPendingPrimary = (key: string) => {
    if (controlsBusy) {
      return;
    }

    setPendingImages((prev) => prev.map((item) => ({ ...item, isPrimary: item.key === key })));
  };

  const handleSetExistingPrimary = async (imageId: string) => {
    const productId = savedProductId;

    if (!productId || controlsBusy) {
      return;
    }

    setImageBusy(true);

    try {
      const result = await setPrimaryProductImageAction(productId, imageId);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      setExistingImages((prev) =>
        prev.map((image) => ({ ...image, isPrimary: image.id === imageId })),
      );
      setPendingImages((prev) => prev.map((item) => ({ ...item, isPrimary: false })));
      toast.success(result.message);
    } catch {
      toast.error("تعذّر تحديث الصورة الرئيسية. حاولي مجدداً.");
    } finally {
      setImageBusy(false);
    }
  };

  const handleMoveExisting = async (imageId: string, direction: -1 | 1) => {
    const productId = savedProductId;

    if (!productId || controlsBusy) {
      return;
    }

    const index = existingImages.findIndex((image) => image.id === imageId);
    const targetIndex = index + direction;

    if (index < 0 || targetIndex < 0 || targetIndex >= existingImages.length) {
      return;
    }

    const reordered = [...existingImages];
    const [moved] = reordered.splice(index, 1);

    if (!moved) {
      return;
    }

    reordered.splice(targetIndex, 0, moved);
    setImageBusy(true);

    try {
      const result = await reorderProductImagesAction(
        productId,
        reordered.map((image) => image.id),
      );

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      setExistingImages(reordered.map((image, order) => ({ ...image, sortOrder: order })));
      toast.success(result.message);
    } catch {
      toast.error("تعذّر تحديث ترتيب الصور. حاولي مجدداً.");
    } finally {
      setImageBusy(false);
    }
  };

  const handleDeleteExisting = async (imageId: string) => {
    const productId = savedProductId;

    if (!productId || controlsBusy) {
      return;
    }

    setImageBusy(true);

    try {
      const result = await deleteProductImageAction(productId, imageId);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      setExistingImages((prev) => {
        const removed = prev.find((image) => image.id === imageId);
        const remaining = prev.filter((image) => image.id !== imageId);

        if (
          removed?.isPrimary &&
          remaining.length > 0 &&
          !remaining.some((image) => image.isPrimary)
        ) {
          return remaining.map((image, index) =>
            index === 0 ? { ...image, isPrimary: true } : image,
          );
        }

        return remaining;
      });

      toast.success(result.message, result.warning ? { description: result.warning } : undefined);
    } catch {
      toast.error("تعذّر حذف الصورة. حاولي مجدداً.");
    } finally {
      setImageBusy(false);
    }
  };

  const handleReplaceExisting = async (imageId: string, file: File) => {
    const productId = savedProductId;

    if (!productId || controlsBusy) {
      return;
    }

    const validationError = validateSelectedImageFile(file);

    if (validationError) {
      toast.error(validationError);
      return;
    }

    const target = existingImages.find((image) => image.id === imageId);

    if (!target) {
      return;
    }

    setImageBusy(true);
    setReplacing({ imageId, percent: 0 });

    try {
      const optimized = await optimizeImageForUpload(file);
      const uploadResult = await uploadProductImageWithProgress({
        productId,
        file: optimized,
        isPrimary: target.isPrimary,
        colorName: target.colorName,
        colorHex: target.colorHex,
        onProgress: (percent) => setReplacing({ imageId, percent }),
      });

      if (!uploadResult.ok) {
        toast.error(uploadResult.message);
        return;
      }

      const newImage = uploadResult.image;
      const deleteResult = await deleteProductImageAction(productId, imageId);

      if (!deleteResult.ok) {
        setExistingImages((prev) => {
          const cleared = newImage.isPrimary
            ? prev.map((image) => ({ ...image, isPrimary: false }))
            : prev;
          return [...cleared, newImage];
        });
        setReplacing(null);
        toast.error(
          "رُفعت الصورة الجديدة بنجاح، لكن تعذّر حذف الصورة القديمة. احذفي القديمة يدوياً ثم راجعي الترتيب.",
        );
        return;
      }

      const desiredIds = existingImages.map((image) =>
        image.id === imageId ? newImage.id : image.id,
      );
      const reorderResult = await reorderProductImagesAction(productId, desiredIds);

      setExistingImages((prev) => {
        const cleared = newImage.isPrimary
          ? prev.map((image) => ({ ...image, isPrimary: false }))
          : prev;
        const withoutOld = cleared.filter((image) => image.id !== imageId);
        const oldIndex = prev.findIndex((image) => image.id === imageId);
        const next = [...withoutOld];

        if (oldIndex >= 0 && oldIndex <= next.length) {
          next.splice(oldIndex, 0, newImage);
        } else {
          next.push(newImage);
        }

        return next.map((image, order) => ({ ...image, sortOrder: order }));
      });

      if (reorderResult.ok) {
        toast.success("تم استبدال الصورة بنجاح.");
      } else {
        toast.warning("تم استبدال الصورة، لكن تعذّر تثبيت ترتيبها الجديد. حدّثي الصفحة لاحقاً.");
      }
    } catch {
      toast.error("تعذّر استبدال الصورة. حاولي مجدداً.");
    } finally {
      setReplacing(null);
      setImageBusy(false);
    }
  };

  const handleUpdateExistingColor = async (
    imageId: string,
    colorName: string | null,
    colorHex: string | null,
  ) => {
    const productId = savedProductId;
    if (!productId || controlsBusy) {
      return;
    }

    setImageBusy(true);
    try {
      const result = await updateProductImageColorAction(productId, imageId, {
        colorName,
        colorHex,
      });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setExistingImages((prev) =>
        prev.map((image) =>
          image.id === imageId
            ? { ...image, colorName: result.colorName ?? null, colorHex: result.colorHex ?? null }
            : image,
        ),
      );
      toast.success(result.message);
    } catch {
      toast.error("تعذّر تحديث لون الصورة.");
    } finally {
      setImageBusy(false);
    }
  };

  const handleUpdatePendingColor = (
    key: string,
    colorName: string | null,
    colorHex: string | null,
  ) => {
    if (controlsBusy) {
      return;
    }
    updatePending(key, { colorName, colorHex });
  };

  const handleUploadColorPhoto = async (
    targetColor: { name: string; hex: string | null },
    file: File,
  ) => {
    if (controlsBusy) {
      return;
    }

    const totalImages = existingImages.length + pendingImages.length;
    if (totalImages >= MAX_PRODUCT_IMAGES) {
      toast.error(`الحد الأقصى ${MAX_PRODUCT_IMAGES} صورة للمنتج الواحد.`);
      return;
    }

    const validationError = validateSelectedImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const maybeCreateVariantsForColor = () => {
      if (!autoCreateColorVariants) return;
      const normalizedTarget = targetColor.name.trim().toLowerCase();
      const alreadyHasColor = variants.some(
        (v) => v.colorName.trim().toLowerCase() === normalizedTarget,
      );
      if (alreadyHasColor) return;

      const defaultSizes = isDaraaProduct ? ["S", "M", "L", "XL"] : ["52", "54", "56", "58"];
      const remainingSlots = Math.max(0, PRODUCT_LIMITS.variantsMax - variants.length);
      const sizesToAdd = defaultSizes.slice(0, remainingSlots);
      if (sizesToAdd.length === 0) return;

      setVariants((prev) => [
        ...prev,
        ...sizesToAdd.map((size) => ({
          key: makeKey(`variant-${size}`),
          size,
          colorName: targetColor.name.trim(),
          colorHex: targetColor.hex ?? "",
          sku: "",
          priceDelta: "0",
          stockQuantity: "5",
          isActive: true,
        })),
      ]);
      toast.info(
        `أُضيفت مقاسات (${sizesToAdd.join("، ")}) للون «${targetColor.name}» تلقائياً — اضغطي «حفظ المنتج» لتثبيتها.`,
      );
    };

    if (savedProductId) {
      setImageBusy(true);
      try {
        const optimized = await optimizeImageForUpload(file);
        const makePrimary = existingImages.length === 0 && pendingImages.length === 0;
        const result = await uploadProductImageWithProgress({
          productId: savedProductId,
          file: optimized,
          isPrimary: makePrimary,
          colorName: targetColor.name,
          colorHex: targetColor.hex,
        });
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        setExistingImages((prev) => [...prev, result.image]);
        maybeCreateVariantsForColor();
        toast.success(`تم رفع صورة للون «${targetColor.name}».`);
      } catch {
        toast.error("تعذّر رفع صورة اللون. حاولي مجدداً.");
      } finally {
        setImageBusy(false);
      }
      return;
    }

    const hasPrimary =
      existingImages.some((image) => image.isPrimary) ||
      pendingImages.some((image) => image.isPrimary);

    setPendingImages((prev) => [
      ...prev,
      {
        key: makeKey("pending-color-image"),
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: "ready",
        error: null,
        isPrimary: !hasPrimary,
        colorName: targetColor.name,
        colorHex: targetColor.hex,
      },
    ]);
    maybeCreateVariantsForColor();
    toast.success(`أُضيفت صورة اللون «${targetColor.name}» وستُرفع عند حفظ المنتج.`);
  };

  const handleAddVariant = () => {
    if (variants.length >= PRODUCT_LIMITS.variantsMax) {
      toast.error(`لا يمكن إضافة أكثر من ${PRODUCT_LIMITS.variantsMax} متغيراً للمنتج.`);
      return;
    }

    setVariants((prev) => [
      ...prev,
      {
        key: makeKey("variant"),
        size: "",
        colorName: "",
        colorHex: "",
        sku: "",
        priceDelta: "0",
        stockQuantity: "0",
        isActive: true,
      },
    ]);
    clearFieldError("variants");
  };

  const handleRemoveVariant = (key: string) => {
    if (controlsBusy) {
      return;
    }

    setVariants((prev) => prev.filter((variant) => variant.key !== key));
    setFieldErrors((prev) => {
      const next: Record<string, string> = {};

      for (const [field, message] of Object.entries(prev)) {
        if (!field.startsWith("variants")) {
          next[field] = message;
        }
      }

      return next;
    });
  };

  const handleVariantChange = (key: string, patch: Partial<Omit<VariantDraft, "key">>) => {
    const index = variants.findIndex((variant) => variant.key === key);

    setVariants((prev) =>
      prev.map((variant) => (variant.key === key ? { ...variant, ...patch } : variant)),
    );

    if (index < 0) {
      return;
    }

    const isAttributeChange =
      patch.size !== undefined || patch.colorName !== undefined || patch.colorHex !== undefined;
    const keysToClear = new Set(Object.keys(patch).map((field) => `variants.${index}.${field}`));

    if (isAttributeChange) {
      keysToClear.add(`variants.${index}.size`);
      keysToClear.add(`variants.${index}.colorName`);
      keysToClear.add(`variants.${index}.colorHex`);
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      let changed = false;

      for (const errorKey of keysToClear) {
        if (errorKey in next) {
          delete next[errorKey];
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (controlsBusy) {
      return;
    }

    setFormError(null);
    setSavedNotice(null);

    const input: ProductWriteInput = {
      id: savedProductId ?? undefined,
      name,
      slug,
      subtitle,
      description,
      modelNumber: modelNumber.trim() === "" ? null : modelNumber,
      fabric: fabric.trim() === "" ? null : fabric,
      cut: cut.trim() === "" ? null : cut,
      sleeve: sleeve.trim() === "" ? null : sleeve,
      tarha: tarha.trim() === "" ? null : tarha,
      categoryId,
      price,
      compareAtPrice: compareAtPrice.trim() === "" ? null : compareAtPrice,
      badge: badge.trim() === "" ? null : badge,
      stockQuantity,
      sku: sku.trim() === "" ? null : sku,
      sortOrder: sortOrder.trim() === "" ? "0" : sortOrder,
      isFeatured,
      isPublished,
      variants: variants.map((variant) => ({
        id: variant.id,
        size: variant.size,
        colorName: variant.colorName,
        colorHex: variant.colorHex,
        sku: variant.sku,
        priceDelta: variant.priceDelta,
        stockQuantity: variant.stockQuantity,
        isActive: variant.isActive,
      })),
    };

    const validation = parseProductWriteInput(input);

    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setFormError("راجعي الحقول المطلوبة والمحددة أدناه قبل الحفظ.");
      toast.error("تحققي من الحقول المطلوبة قبل الحفظ.");
      requestAnimationFrame(() => {
        const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid?.focus({ preventScroll: true });
      });
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const saveResult = await saveProductAction(input);

      if (!saveResult.ok) {
        setFormError(saveResult.message);

        if (saveResult.fieldErrors) {
          setFieldErrors(saveResult.fieldErrors);
        }

        toast.error(saveResult.message);
        return;
      }

      const productId = saveResult.productId;
      setSavedProductId(productId);
      setCurrentSlug(saveResult.slug);

      const queue = [...pendingImages];
      let uploadFailures = 0;
      let uploadedCount = 0;

      for (const pending of queue) {
        updatePending(pending.key, { status: "uploading", progress: 0, error: null });

        let uploadResult: Awaited<ReturnType<typeof uploadProductImageWithProgress>>;

        try {
          const optimized = await optimizeImageForUpload(pending.file);
          uploadResult = await uploadProductImageWithProgress({
            productId,
            file: optimized,
            isPrimary: pending.isPrimary,
            colorName: pending.colorName,
            colorHex: pending.colorHex,
            onProgress: (percent) => updatePending(pending.key, { progress: percent }),
          });
        } catch {
          uploadResult = {
            ok: false,
            code: "upload_failed",
            message: "تعذّر رفع الصورة. حاولي مجدداً.",
          };
        }

        if (uploadResult.ok) {
          uploadedCount += 1;
          const uploaded = uploadResult.image;

          setExistingImages((prev) => {
            const cleared = uploaded.isPrimary
              ? prev.map((image) => ({ ...image, isPrimary: false }))
              : prev;
            return [...cleared, uploaded];
          });

          URL.revokeObjectURL(pending.previewUrl);
          setPendingImages((prev) => prev.filter((item) => item.key !== pending.key));
        } else {
          uploadFailures += 1;
          updatePending(pending.key, { status: "failed", error: uploadResult.message });
        }
      }

      if (uploadFailures > 0) {
        const message = `تم حفظ بيانات المنتج، لكن تعذّر رفع ${uploadFailures} صورة. راجعي الصور المتبقية وأعيدي المحاولة.`;
        setFormError(message);
        setSavedNotice("بيانات المنتج محفوظة الآن. اضغطي «حفظ المنتج» مجدداً لرفع الصور المتبقية.");
        toast.error(message);

        if (saveResult.created) {
          window.history.replaceState(null, "", `/admin/products/${productId}/edit`);
        }

        return;
      }

      const uploadedNote = uploadedCount > 0 ? ` رُفعت ${uploadedCount} صورة جديدة.` : "";
      toast.success(`${saveResult.message}${uploadedNote}`);
      setSavedNotice(`${saveResult.message}${uploadedNote}`);

      if (saveResult.created) {
        router.push(`/admin/products/${productId}/edit`);
      } else {
        router.refresh();
      }
    } catch {
      const message = "تعذّر الاتصال بالخادم أثناء الحفظ. تحققي من الشبكة وحاولي مجدداً.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
            <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
            {isEdit ? "تعديل منتج" : "منتج جديد"}
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink-950 sm:text-4xl">
            {isEdit ? "تعديل بيانات المنتج" : "إضافة منتج جديد"}
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-ink-500">
            الحقول المعلّمة بـ <span className="font-semibold text-rose-600">*</span> إلزامية. تُحفظ
            بيانات المنتج أولاً ثم تُرفع الصور الجديدة تلقائياً، ويظهر المنتج في المتجر فور نشره.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant={isPublished ? "gold" : "outline"}>
              {isPublished ? "منشور" : "مسودة"}
            </Badge>
            {currentSlug ? (
              <span dir="ltr" className="max-w-56 truncate text-[10px] text-ink-400">
                /{currentSlug}
              </span>
            ) : null}
            {product && isPublished && currentSlug ? (
              <Link
                href={`/products/${currentSlug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-700 transition-colors hover:text-gold-800"
              >
                عرض في المتجر
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <Button asChild variant="outline" size="md">
            <Link href="/admin/products">إلغاء</Link>
          </Button>
          <Button
            type="submit"
            variant="gold"
            size="md"
            disabled={controlsBusy}
            aria-busy={isSaving}
          >
            {isSaving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isSaving ? "جارٍ الحفظ..." : "حفظ المنتج"}
          </Button>
        </div>
      </header>

      {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
      {savedNotice ? <FormAlert tone="success">{savedNotice}</FormAlert> : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section
            aria-labelledby="product-basic-heading"
            className="rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6"
          >
            <h2 id="product-basic-heading" className="font-display text-lg font-bold text-ink-950">
              البيانات الأساسية
            </h2>
            <p className="mt-1 text-[11px] leading-6 text-ink-500">
              الاسم والوصف والتصنيف التي ستظهر للعميلة في المتجر.
            </p>

            <div className="mt-4 space-y-4">
              <AdminField
                id="product-name"
                label="اسم المنتج"
                required
                error={fieldErrors.name}
                hint={`${name.length} / ${PRODUCT_LIMITS.name} حرفاً`}
              >
                <input
                  id="product-name"
                  type="text"
                  value={name}
                  required
                  maxLength={PRODUCT_LIMITS.name}
                  disabled={controlsBusy}
                  placeholder="مثال: عباية حرير مطرزة"
                  aria-invalid={fieldErrors.name ? true : undefined}
                  aria-describedby={fieldErrors.name ? "product-name-error" : undefined}
                  onChange={(event) => {
                    setName(event.target.value);
                    clearFieldError("name");
                  }}
                  className={cn(adminInputClass, fieldErrors.name && adminErrorInputClass)}
                />
              </AdminField>

              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField
                  id="product-category"
                  label="التصنيف"
                  required
                  error={fieldErrors.categoryId}
                >
                  <select
                    id="product-category"
                    value={categoryId}
                    required
                    disabled={controlsBusy}
                    aria-invalid={fieldErrors.categoryId ? true : undefined}
                    aria-describedby={fieldErrors.categoryId ? "product-category-error" : undefined}
                    onChange={(event) => {
                      setCategoryId(event.target.value);
                      clearFieldError("categoryId");
                    }}
                    className={cn(adminSelectClass, fieldErrors.categoryId && adminErrorInputClass)}
                  >
                    <option value="" disabled>
                      اختاري التصنيف
                    </option>
                    {categories.map((category) => {
                      const departmentLabel =
                        DEPARTMENT_LABELS[category.department] ?? category.department;

                      return (
                        <option key={category.id} value={category.id}>
                          {category.name} — {departmentLabel}
                          {!category.isActive ? " (غير نشط)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </AdminField>

                <AdminField
                  id="product-slug"
                  label="الرابط المختصر (Slug)"
                  optional
                  error={fieldErrors.slug}
                  hint="اتركيه فارغاً لتوليده تلقائياً من الاسم اللاتيني؛ إن كان الاسم عربياً فسيُولَّد رابط فريد."
                >
                  <input
                    id="product-slug"
                    type="text"
                    dir="ltr"
                    value={slug}
                    maxLength={PRODUCT_LIMITS.slug}
                    disabled={controlsBusy}
                    placeholder="abaya-silk"
                    aria-invalid={fieldErrors.slug ? true : undefined}
                    aria-describedby={fieldErrors.slug ? "product-slug-error" : undefined}
                    onChange={(event) => {
                      setSlug(event.target.value);
                      clearFieldError("slug");
                    }}
                    className={cn(adminInputClass, fieldErrors.slug && adminErrorInputClass)}
                  />
                </AdminField>
              </div>

              <AdminField
                id="product-subtitle"
                label="الوصف المختصر"
                optional
                error={fieldErrors.subtitle}
                hint="سطر تعريفي قصير يظهر تحت اسم المنتج."
              >
                <input
                  id="product-subtitle"
                  type="text"
                  value={subtitle}
                  maxLength={PRODUCT_LIMITS.subtitle}
                  disabled={controlsBusy}
                  placeholder="مثال: حرير طبيعي بتطريز يدوي فاخر"
                  aria-invalid={fieldErrors.subtitle ? true : undefined}
                  aria-describedby={fieldErrors.subtitle ? "product-subtitle-error" : undefined}
                  onChange={(event) => {
                    setSubtitle(event.target.value);
                    clearFieldError("subtitle");
                  }}
                  className={cn(adminInputClass, fieldErrors.subtitle && adminErrorInputClass)}
                />
              </AdminField>

              <AdminField
                id="product-description"
                label="وصف المنتج"
                optional
                error={fieldErrors.description}
                hint={`${description.length} / ${PRODUCT_LIMITS.description} حرفاً — يظهر في صفحة تفاصيل المنتج.`}
              >
                <textarea
                  id="product-description"
                  value={description}
                  rows={5}
                  maxLength={PRODUCT_LIMITS.description}
                  disabled={controlsBusy}
                  placeholder="اكتبي تفاصيل الخامة والمقاسات وطريقة العناية بالمنتج..."
                  aria-invalid={fieldErrors.description ? true : undefined}
                  aria-describedby={
                    fieldErrors.description ? "product-description-error" : undefined
                  }
                  onChange={(event) => {
                    setDescription(event.target.value);
                    clearFieldError("description");
                  }}
                  className={cn(
                    adminTextareaClass,
                    fieldErrors.description && adminErrorInputClass,
                  )}
                />
              </AdminField>
            </div>
          </section>

          <section
            aria-labelledby="product-pricing-heading"
            className="rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6"
          >
            <h2
              id="product-pricing-heading"
              className="font-display text-lg font-bold text-ink-950"
            >
              السعر والمخزون
            </h2>
            <p className="mt-1 text-[11px] leading-6 text-ink-500">
              جميع المبالغ بالريال اليمني وتُدخل كأرقام صحيحة بدون كسور. تُحقق الأسعار والمخزون خادمياً
              قبل الحفظ.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <AdminField
                id="product-price"
                label="السعر الحالي"
                required
                error={fieldErrors.price}
                hint="بالريال اليمني — مثال: 25000"
              >
                <input
                  id="product-price"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={price}
                  required
                  disabled={controlsBusy}
                  placeholder="25000"
                  aria-invalid={fieldErrors.price ? true : undefined}
                  aria-describedby={fieldErrors.price ? "product-price-error" : undefined}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    clearFieldError("price");
                  }}
                  className={cn(adminInputClass, fieldErrors.price && adminErrorInputClass)}
                />
              </AdminField>

              <AdminField
                id="product-compare-at-price"
                label="السعر السابق"
                optional
                error={fieldErrors.compareAtPrice}
                hint="يظهر مشطوباً بجانب السعر الحالي عند إدخاله، ويجب أن يكون أكبر من السعر الحالي."
              >
                <input
                  id="product-compare-at-price"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={compareAtPrice}
                  disabled={controlsBusy}
                  placeholder="30000"
                  aria-invalid={fieldErrors.compareAtPrice ? true : undefined}
                  aria-describedby={
                    fieldErrors.compareAtPrice ? "product-compare-at-price-error" : undefined
                  }
                  onChange={(event) => {
                    setCompareAtPrice(event.target.value);
                    clearFieldError("compareAtPrice");
                  }}
                  className={cn(
                    adminInputClass,
                    fieldErrors.compareAtPrice && adminErrorInputClass,
                  )}
                />
              </AdminField>

              <AdminField
                id="product-stock"
                label="كمية المخزون"
                required
                error={fieldErrors.stockQuantity}
                hint="عدد القطع المتاحة للبيع. عند وجود متغيرات يُعتمد مخزون كل متغير عند اختياره."
              >
                <input
                  id="product-stock"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={stockQuantity}
                  required
                  disabled={controlsBusy}
                  placeholder="0"
                  aria-invalid={fieldErrors.stockQuantity ? true : undefined}
                  aria-describedby={fieldErrors.stockQuantity ? "product-stock-error" : undefined}
                  onChange={(event) => {
                    setStockQuantity(event.target.value);
                    clearFieldError("stockQuantity");
                  }}
                  className={cn(adminInputClass, fieldErrors.stockQuantity && adminErrorInputClass)}
                />
              </AdminField>

              <AdminField
                id="product-sku"
                label="رمز SKU للمنتج"
                optional
                error={fieldErrors.sku}
                hint="أحرف لاتينية وأرقام ورموز . _ - فقط، ويجب أن يكون فريداً."
              >
                <input
                  id="product-sku"
                  type="text"
                  dir="ltr"
                  value={sku}
                  maxLength={PRODUCT_LIMITS.sku}
                  disabled={controlsBusy}
                  placeholder="ABAYA-001"
                  aria-invalid={fieldErrors.sku ? true : undefined}
                  aria-describedby={fieldErrors.sku ? "product-sku-error" : undefined}
                  onChange={(event) => {
                    setSku(event.target.value);
                    clearFieldError("sku");
                  }}
                  className={cn(adminInputClass, fieldErrors.sku && adminErrorInputClass)}
                />
              </AdminField>
            </div>
          </section>

          <section
            aria-labelledby="product-specs-heading"
            className="rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6"
          >
            <h2 id="product-specs-heading" className="font-display text-lg font-bold text-ink-950">
              {isDaraaProduct ? "مواصفات الدرع" : "المواصفات"}
            </h2>
            <p className="mt-1 text-[11px] leading-6 text-ink-500">
              حقول اختيارية تظهر في صفحة المنتج وتساعد في البحث، ولا تؤثر على المنتجات الحالية.
              ويمكنكِ ربط صور بألوان {isDaraaProduct ? "الدرع" : "القطعة"} مباشرةً أدناه أو من قسم الصور.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <AdminField
                id="product-model-number"
                label="رقم الموديل"
                optional
                error={fieldErrors.modelNumber}
                hint="معروض للعميلة وقابل للبحث (يختلف عن رمز SKU الداخلي)."
              >
                <input
                  id="product-model-number"
                  type="text"
                  dir="ltr"
                  value={modelNumber}
                  maxLength={PRODUCT_LIMITS.modelNumber}
                  disabled={controlsBusy}
                  placeholder="مثال: SN-204"
                  aria-invalid={fieldErrors.modelNumber ? true : undefined}
                  aria-describedby={
                    fieldErrors.modelNumber ? "product-model-number-error" : undefined
                  }
                  onChange={(event) => {
                    setModelNumber(event.target.value);
                    clearFieldError("modelNumber");
                  }}
                  className={cn(adminInputClass, fieldErrors.modelNumber && adminErrorInputClass)}
                />
              </AdminField>

              <AdminField
                id="product-fabric"
                label="القماش"
                optional
                error={fieldErrors.fabric}
                hint="مثال: كريب ياباني، شيفون، حرير."
              >
                <input
                  id="product-fabric"
                  type="text"
                  value={fabric}
                  maxLength={PRODUCT_LIMITS.fabric}
                  disabled={controlsBusy}
                  placeholder="كريب ياباني فاخر"
                  aria-invalid={fieldErrors.fabric ? true : undefined}
                  aria-describedby={fieldErrors.fabric ? "product-fabric-error" : undefined}
                  onChange={(event) => {
                    setFabric(event.target.value);
                    clearFieldError("fabric");
                  }}
                  className={cn(adminInputClass, fieldErrors.fabric && adminErrorInputClass)}
                />
              </AdminField>

              <AdminField
                id="product-cut"
                label={isDaraaProduct ? "الطراز / التفصيل" : "القصة"}
                optional
                error={fieldErrors.cut}
                hint={
                  isDaraaProduct
                    ? "مثال: درع عدني منسدل، قصّة صنعانية، قصّة ملكية."
                    : "مثال: مستقيمة، كلوش، واسعة، بشت."
                }
              >
                <input
                  id="product-cut"
                  type="text"
                  value={cut}
                  maxLength={PRODUCT_LIMITS.cut}
                  disabled={controlsBusy}
                  placeholder={isDaraaProduct ? "درع عدني منسدل" : "كلوش"}
                  aria-invalid={fieldErrors.cut ? true : undefined}
                  aria-describedby={fieldErrors.cut ? "product-cut-error" : undefined}
                  onChange={(event) => {
                    setCut(event.target.value);
                    clearFieldError("cut");
                  }}
                  className={cn(adminInputClass, fieldErrors.cut && adminErrorInputClass)}
                />
              </AdminField>

              <AdminField
                id="product-sleeve"
                label={isDaraaProduct ? "الكم / التطريز" : "الكم"}
                optional
                error={fieldErrors.sleeve}
                hint="مثال: واسع، ضيق، فراشة، مطرز."
              >
                <input
                  id="product-sleeve"
                  type="text"
                  value={sleeve}
                  maxLength={PRODUCT_LIMITS.sleeve}
                  disabled={controlsBusy}
                  placeholder="واسع بحاشية مطرزة"
                  aria-invalid={fieldErrors.sleeve ? true : undefined}
                  aria-describedby={fieldErrors.sleeve ? "product-sleeve-error" : undefined}
                  onChange={(event) => {
                    setSleeve(event.target.value);
                    clearFieldError("sleeve");
                  }}
                  className={cn(adminInputClass, fieldErrors.sleeve && adminErrorInputClass)}
                />
              </AdminField>

              <div className="sm:col-span-2">
                <AdminField
                  id="product-tarha"
                  label={isDaraaProduct ? "الشال / المرفقات" : "الطرحة"}
                  optional
                  error={fieldErrors.tarha}
                  hint={
                    isDaraaProduct
                      ? "مثال: يشمل شالاً حريرياً متناسقاً، أو مبطن بالكامل."
                      : "مثال: طرحة شيفون سوداء مرفقة بنفس التطريز، أو بدون طرحة."
                  }
                >
                  <input
                    id="product-tarha"
                    type="text"
                    value={tarha}
                    maxLength={PRODUCT_LIMITS.tarha}
                    disabled={controlsBusy}
                    placeholder={isDaraaProduct ? "مبطن بالكامل / شال متناسق" : "طرحة مرفقة"}
                    aria-invalid={fieldErrors.tarha ? true : undefined}
                    aria-describedby={fieldErrors.tarha ? "product-tarha-error" : undefined}
                    onChange={(event) => {
                      setTarha(event.target.value);
                      clearFieldError("tarha");
                    }}
                    className={cn(adminInputClass, fieldErrors.tarha && adminErrorInputClass)}
                  />
                </AdminField>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-ink-900/10 bg-ivory-50/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Palette className="size-4 text-gold-700" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-ink-950">
                    {isDaraaProduct ? "صور ألوان الدرع" : "صور ألوان القطعة"}
                  </h3>
                </div>
                <span className="text-[10px] font-medium text-ink-500">
                  تظهر في مواصفات {isDaraaProduct ? "الدرع" : "القطعة"} وتبدّل الصورة عند اختيار اللون
                </span>
              </div>

              {availableColors.length > 0 ? (
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {availableColors.map((color) => {
                    const matchedExisting = existingImages.find(
                      (img) => img.colorName === color.name,
                    );
                    const matchedPending = pendingImages.find(
                      (img) => img.colorName === color.name,
                    );
                    const thumbUrl = matchedExisting?.url ?? matchedPending?.previewUrl ?? null;

                    return (
                      <li
                        key={color.name}
                        className="flex items-center justify-between gap-3 rounded-xl border border-ink-900/10 bg-white p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-ink-900/10 bg-ivory-100">
                            {thumbUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumbUrl}
                                alt={color.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: color.hex ?? "#e8dfd3" }}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-xs font-bold text-ink-900">
                              <span
                                className="size-2.5 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: color.hex ?? "#d8c8b8" }}
                              />
                              {color.name}
                            </p>
                            <p className="text-[10px] text-ink-500">
                              {thumbUrl ? "مرتبط بصورة" : "لا توجد صورة لهذا اللون"}
                            </p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 shrink-0 px-2.5 text-[11px]"
                          disabled={
                            controlsBusy ||
                            existingImages.length + pendingImages.length >= MAX_PRODUCT_IMAGES
                          }
                          onClick={() => {
                            colorUploadTargetRef.current = color;
                            colorUploadInputRef.current?.click();
                          }}
                        >
                          <ImagePlus className="size-3.5" aria-hidden="true" />
                          {thumbUrl ? "صورة إضافية" : "إضافة صورة"}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              <div className="mt-3 space-y-2.5 border-t border-ink-900/8 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    aria-label="اختيار درجة اللون الجديد"
                    value={quickColorHex}
                    disabled={controlsBusy}
                    onChange={(event) => setQuickColorHex(event.target.value)}
                    className="size-9 shrink-0 cursor-pointer rounded-xl border border-ink-900/15 bg-white p-1"
                  />
                  <input
                    type="text"
                    value={quickColorName}
                    maxLength={PRODUCT_LIMITS.variantAttribute}
                    disabled={controlsBusy}
                    placeholder="أضيفي لوناً جديداً للدرع (مثال: زمردي)..."
                    onChange={(event) => setQuickColorName(event.target.value)}
                    className={cn(adminInputClass, "h-9 min-w-[180px] flex-1 text-xs")}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="gold"
                    className="h-9 shrink-0 gap-1.5 text-xs"
                    disabled={
                      controlsBusy ||
                      !quickColorName.trim() ||
                      existingImages.length + pendingImages.length >= MAX_PRODUCT_IMAGES
                    }
                    onClick={() => {
                      const trimmed = quickColorName.trim();
                      if (!trimmed) return;
                      colorUploadTargetRef.current = { name: trimmed, hex: quickColorHex };
                      colorUploadInputRef.current?.click();
                    }}
                  >
                    <ImagePlus className="size-3.5" aria-hidden="true" />
                    اختيار صورة للون
                  </Button>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-ink-600">
                  <input
                    type="checkbox"
                    checked={autoCreateColorVariants}
                    disabled={controlsBusy}
                    onChange={(event) => setAutoCreateColorVariants(event.target.checked)}
                    className="size-3.5 accent-gold-600"
                  />
                  إضافة مقاسات هذا اللون تلقائياً ({isDaraaProduct ? "S، M، L، XL" : "52، 54، 56، 58"}) في قسم المتغيرات عند رفع الصورة
                </label>
              </div>

              <input
                ref={colorUploadInputRef}
                type="file"
                accept={PRODUCT_IMAGE_ACCEPT}
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  const target = colorUploadTargetRef.current;
                  event.target.value = "";
                  colorUploadTargetRef.current = null;
                  if (file && target) {
                    if (quickColorName.trim() === target.name) {
                      setQuickColorName("");
                    }
                    void handleUploadColorPhoto(target, file);
                  }
                }}
              />
            </div>
          </section>

          <VariantEditor
            variants={variants}
            fieldErrors={fieldErrors}
            disabled={controlsBusy}
            onChange={handleVariantChange}
            onAdd={handleAddVariant}
            onRemove={handleRemoveVariant}
          />
        </div>

        <aside className="space-y-5">
          <section
            aria-labelledby="product-status-heading"
            className="rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="product-status-heading"
                className="font-display text-base font-bold text-ink-950"
              >
                حالة النشر
              </h2>
              <Badge variant={isPublished ? "gold" : "outline"}>
                {isPublished ? "منشور" : "مسودة"}
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
                  isPublished
                    ? "border-gold-500/60 bg-gold-100/40"
                    : "border-ink-900/10 bg-ivory-50/70",
                )}
              >
                <input
                  type="checkbox"
                  checked={isPublished}
                  disabled={controlsBusy}
                  onChange={(event) => setIsPublished(event.target.checked)}
                  className="mt-1 size-4 accent-gold-600"
                />
                <span>
                  <span className="block text-xs font-semibold text-ink-800">
                    نشر المنتج في المتجر
                  </span>
                  <span className="mt-1 block text-[11px] leading-5 text-ink-500">
                    عند الإيقاف يبقى المنتج مسودة محفوظة لدى الإدارة فقط ولا يظهر للزوار.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink-900/10 bg-ivory-50/70 p-3.5">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  disabled={controlsBusy}
                  onChange={(event) => setIsFeatured(event.target.checked)}
                  className="mt-1 size-4 accent-gold-600"
                />
                <span>
                  <span className="block text-xs font-semibold text-ink-800">
                    إبراز ضمن المنتجات المختارة
                  </span>
                  <span className="mt-1 block text-[11px] leading-5 text-ink-500">
                    يظهر في قسم المختارات بالصفحة الرئيسية عند نشره.
                  </span>
                </span>
              </label>

              <AdminField
                id="product-badge"
                label="شارة العرض"
                optional
                error={fieldErrors.badge}
                hint="تظهر كشريحة صغيرة على بطاقة المنتج."
              >
                <select
                  id="product-badge"
                  value={badge}
                  disabled={controlsBusy}
                  aria-invalid={fieldErrors.badge ? true : undefined}
                  aria-describedby={fieldErrors.badge ? "product-badge-error" : undefined}
                  onChange={(event) => {
                    setBadge(event.target.value);
                    clearFieldError("badge");
                  }}
                  className={cn(adminSelectClass, fieldErrors.badge && adminErrorInputClass)}
                >
                  <option value="">بدون شارة</option>
                  {PRODUCT_BADGE_VALUES.map((value) => (
                    <option key={value} value={value}>
                      {PRODUCT_BADGE_LABELS[value]}
                    </option>
                  ))}
                </select>
              </AdminField>

              <AdminField
                id="product-sort-order"
                label="ترتيب الظهور"
                optional
                error={fieldErrors.sortOrder}
                hint="الأصغر يظهر أولاً في القوائم. القيمة الافتراضية 0."
              >
                <input
                  id="product-sort-order"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={sortOrder}
                  maxLength={6}
                  disabled={controlsBusy}
                  placeholder="0"
                  aria-invalid={fieldErrors.sortOrder ? true : undefined}
                  aria-describedby={fieldErrors.sortOrder ? "product-sort-order-error" : undefined}
                  onChange={(event) => {
                    setSortOrder(event.target.value);
                    clearFieldError("sortOrder");
                  }}
                  className={cn(adminInputClass, fieldErrors.sortOrder && adminErrorInputClass)}
                />
              </AdminField>
            </div>
          </section>

          {isEdit && product ? (
            <section
              aria-labelledby="product-danger-heading"
              className="rounded-[1.6rem] border border-rose-200 bg-rose-50/50 p-5 shadow-soft"
            >
              <h2
                id="product-danger-heading"
                className="font-display text-base font-bold text-ink-950"
              >
                منطقة الحذف
              </h2>
              <p className="mt-1.5 text-[11px] leading-6 text-ink-500">
                الحذف نهائي ولا يمكن التراجع عنه. إذا كان المنتج مرتبطاً بطلبات سابقة فسيُرفض الحذف
                تلقائياً حفاظاً على سجل الطلبات.
              </p>
              <div className="mt-4">
                <DeleteProductButton
                  productId={product.id}
                  productName={product.name}
                  redirectTo="/admin/products"
                  label="حذف المنتج نهائياً"
                  className="w-full justify-center border border-rose-200 bg-white/70"
                />
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      <ProductImageManager
        productName={name.trim() || "المنتج"}
        existingImages={existingImages}
        pendingImages={pendingImages}
        availableColors={availableColors}
        disabled={isSaving}
        busy={imageBusy}
        replacing={replacing}
        onAddFiles={handleAddFiles}
        onRemovePending={handleRemovePending}
        onMovePending={handleMovePending}
        onSetPendingPrimary={handleSetPendingPrimary}
        onDeleteExisting={handleDeleteExisting}
        onSetExistingPrimary={handleSetExistingPrimary}
        onMoveExisting={handleMoveExisting}
        onReplaceExisting={handleReplaceExisting}
        onUpdateExistingColor={handleUpdateExistingColor}
        onUpdatePendingColor={handleUpdatePendingColor}
      />

      <div className="flex flex-col gap-3 rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-[11px] leading-6 text-ink-500">
          الحقول المعلّمة بـ <span className="font-semibold text-rose-600">*</span> إلزامية. يُحدَّث كاش
          المتجر تلقائياً بعد الحفظ لتظهر التغييرات للزوار مباشرةً.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="md">
            <Link href="/admin/products">إلغاء</Link>
          </Button>
          <Button
            type="submit"
            variant="gold"
            size="md"
            disabled={controlsBusy}
            aria-busy={isSaving}
          >
            {isSaving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isSaving ? "جارٍ الحفظ..." : "حفظ المنتج"}
          </Button>
        </div>
      </div>
    </form>
  );
}
