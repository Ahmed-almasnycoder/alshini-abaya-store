"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  ImageOff,
  ImagePlus,
  LoaderCircle,
  Palette,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MAX_PRODUCT_IMAGES,
  PRODUCT_IMAGE_ACCEPT,
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/admin/image-validation";
import type { AdminProductImage } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

export type PendingProductImage = {
  readonly key: string;
  readonly file: File;
  readonly previewUrl: string;
  readonly progress: number;
  readonly status: "ready" | "uploading" | "failed";
  readonly error: string | null;
  readonly isPrimary: boolean;
  readonly colorName?: string | null;
  readonly colorHex?: string | null;
};

export type ImageColorOption = {
  readonly name: string;
  readonly hex: string | null;
};

export type ReplacingImageState = {
  readonly imageId: string;
  readonly percent: number;
};

type ProductImageManagerProps = {
  readonly productName: string;
  readonly existingImages: readonly AdminProductImage[];
  readonly pendingImages: readonly PendingProductImage[];
  readonly availableColors?: readonly ImageColorOption[];
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly replacing: ReplacingImageState | null;
  readonly onAddFiles: (files: readonly File[]) => void;
  readonly onRemovePending: (key: string) => void;
  readonly onMovePending: (key: string, direction: -1 | 1) => void;
  readonly onSetPendingPrimary: (key: string) => void;
  readonly onDeleteExisting: (imageId: string) => Promise<void> | void;
  readonly onSetExistingPrimary: (imageId: string) => Promise<void> | void;
  readonly onMoveExisting: (imageId: string, direction: -1 | 1) => Promise<void> | void;
  readonly onReplaceExisting: (imageId: string, file: File) => Promise<void> | void;
  readonly onUpdateExistingColor?: (
    imageId: string,
    colorName: string | null,
    colorHex: string | null,
  ) => Promise<void> | void;
  readonly onUpdatePendingColor?: (
    key: string,
    colorName: string | null,
    colorHex: string | null,
  ) => void;
};

const maxMegabytes = Math.round(PRODUCT_IMAGE_MAX_BYTES / (1024 * 1024));

function PrimaryBadge({ label, tone = "gold" }: { label: string; tone?: "gold" | "soft" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-soft",
        tone === "gold" ? "bg-gold-500 text-ink-950" : "bg-white/90 text-ink-700",
      )}
    >
      <Star className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function ImageColorControl({
  colorName,
  colorHex,
  availableColors,
  disabled,
  onSave,
}: {
  readonly colorName: string | null;
  readonly colorHex: string | null;
  readonly availableColors: readonly ImageColorOption[];
  readonly disabled: boolean;
  readonly onSave: (colorName: string | null, colorHex: string | null) => Promise<void> | void;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const [draftName, setDraftName] = useState(colorName ?? "");
  const [draftHex, setDraftHex] = useState(colorHex ?? "#5b1f2c");

  const mergedOptions = [...availableColors];
  if (colorName && !mergedOptions.some((c) => c.name === colorName)) {
    mergedOptions.push({ name: colorName, hex: colorHex });
  }

  return (
    <div className="space-y-1.5 rounded-xl border border-ink-900/8 bg-ivory-50/70 p-2">
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink-600">
          <Palette className="size-3 text-gold-700" aria-hidden="true" />
          لون الصورة
        </span>
        {colorName ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-800 shadow-xs">
            <span
              className="size-2.5 rounded-full border border-black/15"
              style={{ backgroundColor: colorHex ?? "#d8c8b8" }}
            />
            {colorName}
          </span>
        ) : null}
      </div>

      <select
        aria-label="ربط الصورة بلون"
        value={customOpen ? "__custom__" : (colorName ?? "")}
        disabled={disabled}
        onChange={(event) => {
          const val = event.target.value;
          if (val === "__custom__") {
            setDraftName(colorName ?? "");
            setDraftHex(colorHex && HEX_COLOR_RE.test(colorHex) ? colorHex : "#5b1f2c");
            setCustomOpen(true);
            return;
          }
          setCustomOpen(false);
          if (!val) {
            void onSave(null, null);
            return;
          }
          const matched = mergedOptions.find((item) => item.name === val);
          void onSave(val, matched?.hex ?? null);
        }}
        className="h-8 w-full rounded-lg border border-ink-900/12 bg-white px-2 text-[11px] font-medium text-ink-800 outline-none focus:border-gold-600 disabled:opacity-60"
      >
        <option value="">بدون ربط بلون</option>
        {mergedOptions.map((option) => (
          <option key={option.name} value={option.name}>
            {option.name}
          </option>
        ))}
        <option value="__custom__">+ لون مخصص...</option>
      </select>

      {customOpen ? (
        <div className="flex items-center gap-1 pt-0.5">
          <input
            type="color"
            aria-label="اختيار درجة اللون"
            value={HEX_COLOR_RE.test(draftHex) ? draftHex : "#5b1f2c"}
            disabled={disabled}
            onChange={(event) => setDraftHex(event.target.value)}
            className="size-8 shrink-0 cursor-pointer rounded-lg border border-ink-900/12 bg-white p-0.5"
          />
          <input
            type="text"
            value={draftName}
            maxLength={40}
            disabled={disabled}
            placeholder="اسم اللون"
            onChange={(event) => setDraftName(event.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border border-ink-900/12 bg-white px-2 text-[11px] outline-none focus:border-gold-600"
          />
          <Button
            type="button"
            size="icon"
            variant="gold"
            className="size-8 shrink-0"
            disabled={disabled || !draftName.trim()}
            aria-label="حفظ لون الصورة"
            onClick={() => {
              const trimmed = draftName.trim();
              if (!trimmed) return;
              setCustomOpen(false);
              void onSave(trimmed, HEX_COLOR_RE.test(draftHex) ? draftHex : null);
            }}
          >
            <Check className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ProductImageManager({
  productName,
  existingImages,
  pendingImages,
  availableColors = [],
  disabled,
  busy,
  replacing,
  onAddFiles,
  onRemovePending,
  onMovePending,
  onSetPendingPrimary,
  onDeleteExisting,
  onSetExistingPrimary,
  onMoveExisting,
  onReplaceExisting,
  onUpdateExistingColor,
  onUpdatePendingColor,
}: ProductImageManagerProps) {
  const addInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductImage | null>(null);

  const totalImages = existingImages.length + pendingImages.length;
  const remaining = Math.max(0, MAX_PRODUCT_IMAGES - totalImages);
  const limitReached = remaining === 0;
  const controlsDisabled = disabled || busy;
  const pendingPrimaryKey = pendingImages.find((image) => image.isPrimary)?.key ?? null;

  const handleAddFiles = (files: readonly File[]) => {
    if (controlsDisabled || files.length === 0) {
      return;
    }

    onAddFiles(files);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);

    if (controlsDisabled) {
      return;
    }

    const dropped = Array.from(event.dataTransfer.files ?? []);
    handleAddFiles(dropped);
  };

  const openReplacer = (imageId: string) => {
    if (controlsDisabled) {
      return;
    }

    replaceTargetRef.current = imageId;
    setReplaceTargetId(imageId);
    replaceInputRef.current?.click();
  };

  return (
    <section
      aria-labelledby="product-images-heading"
      className="rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="product-images-heading" className="font-display text-lg font-bold text-ink-950">
            صور المنتج
          </h2>
          <p className="mt-1 max-w-2xl text-[11px] leading-6 text-ink-500">
            أضيفي حتى {MAX_PRODUCT_IMAGES} صور بصيغة JPG أو PNG أو WebP، وبحجم أقصى {maxMegabytes}MB
            للصورة. تُعرض الصور كاملةً دون قصّ، وتُضغط تلقائياً قبل الرفع مع الحفاظ على الجودة. اختاري
            الصورة الرئيسية ورتّبي الصور كما تريدين ظهورها في صفحة المنتج.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-ink-900/10 bg-ivory-100 px-3 py-1.5 text-[10px] font-semibold text-ink-600">
          <ImagePlus className="size-3.5 text-gold-700" aria-hidden="true" />
          {totalImages} / {MAX_PRODUCT_IMAGES} صورة
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!controlsDisabled) {
            setDragActive(true);
          }
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          "mt-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-6 text-center transition-colors",
          dragActive
            ? "border-gold-500 bg-gold-100/50"
            : "border-ink-900/15 bg-ivory-50/70 hover:border-gold-500/60",
          (controlsDisabled || limitReached) && "opacity-70",
        )}
      >
        <span className="grid size-11 place-items-center rounded-full bg-gold-100 text-gold-700">
          <ImagePlus className="size-5" aria-hidden="true" />
        </span>
        <p className="text-xs font-semibold text-ink-800">
          {limitReached
            ? `بلغتِ الحد الأقصى (${MAX_PRODUCT_IMAGES} صورة). احذفي صورة لإضافة غيرها.`
            : "اسحبي الصور وأفلتيها هنا، أو اختاريها من جهازك"}
        </p>
        <p className="text-[10px] leading-5 text-ink-400">
          المعاينة فورية قبل الرفع، ويُرفع كل ملف عند حفظ المنتج.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={controlsDisabled || limitReached}
          onClick={() => addInputRef.current?.click()}
        >
          <ImagePlus className="size-3.5" aria-hidden="true" />
          اختيار صور
        </Button>
      </div>

      <input
        ref={addInputRef}
        type="file"
        accept={PRODUCT_IMAGE_ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          handleAddFiles(files);
        }}
      />

      {totalImages === 0 ? (
        <div className="mt-5 rounded-2xl border border-ink-900/5 bg-ivory-50/60 px-4 py-8 text-center">
          <ImageOff className="mx-auto size-7 text-ink-300" aria-hidden="true" />
          <p className="mt-2 text-xs font-semibold text-ink-600">لا توجد صور للمنتج بعد</p>
          <p className="mt-1 text-[11px] text-ink-400">
            أضيفي صورة واحدة على الأقل ليظهر المنتج بشكل جذاب في المتجر.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {existingImages.map((image, index) => {
            const isReplacing = replacing?.imageId === image.id;
            const showPrimaryBadge = image.isPrimary;

            return (
              <article
                key={image.id}
                className={cn(
                  "overflow-hidden rounded-2xl border bg-white shadow-soft transition-colors",
                  showPrimaryBadge && !pendingPrimaryKey
                    ? "border-gold-500/70"
                    : "border-ink-900/10",
                )}
              >
                <div className="relative aspect-[4/5] media-frame">
                  {image.url ? (
                    <img src={image.url} alt={image.altText || productName} loading="lazy" />
                  ) : (
                    <span className="grid h-full place-items-center text-ink-300">
                      <ImageOff className="size-6" aria-hidden="true" />
                    </span>
                  )}

                  {showPrimaryBadge ? (
                    <div className="absolute start-2 top-2">
                      <PrimaryBadge
                        label={pendingPrimaryKey ? "رئيسية حالياً" : "الرئيسية"}
                        tone={pendingPrimaryKey ? "soft" : "gold"}
                      />
                    </div>
                  ) : null}

                  {isReplacing ? (
                    <div className="absolute inset-0 grid place-items-center bg-ink-950/55 text-ivory-50">
                      <div className="flex flex-col items-center gap-2 text-xs font-semibold">
                        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                        جارٍ استبدال الصورة... {replacing.percent}%
                      </div>
                    </div>
                  ) : null}

                  <span className="absolute end-2 top-2 rounded-full bg-ink-950/70 px-2 py-0.5 text-[10px] font-bold text-ivory-50">
                    {index + 1}
                  </span>
                </div>

                <div className="space-y-2 p-2.5">
                  {onUpdateExistingColor ? (
                    <ImageColorControl
                      colorName={image.colorName}
                      colorHex={image.colorHex}
                      availableColors={availableColors}
                      disabled={controlsDisabled || isReplacing}
                      onSave={(nextName, nextHex) =>
                        onUpdateExistingColor(image.id, nextName, nextHex)
                      }
                    />
                  ) : null}

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={showPrimaryBadge && !pendingPrimaryKey ? "gold" : "ghost"}
                      className="h-8 flex-1 px-2 text-[11px]"
                      disabled={controlsDisabled || (showPrimaryBadge && !pendingPrimaryKey)}
                      onClick={() => {
                        void onSetExistingPrimary(image.id);
                      }}
                    >
                      <Star className="size-3.5" aria-hidden="true" />
                      {showPrimaryBadge && !pendingPrimaryKey ? "رئيسية" : "تعيين رئيسية"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-ink-500"
                      aria-label={`تقديم الصورة ${index + 1}`}
                      title="تقديم"
                      disabled={controlsDisabled || index === 0}
                      onClick={() => {
                        void onMoveExisting(image.id, -1);
                      }}
                    >
                      <ChevronUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-ink-500"
                      aria-label={`تأخير الصورة ${index + 1}`}
                      title="تأخير"
                      disabled={controlsDisabled || index === existingImages.length - 1}
                      onClick={() => {
                        void onMoveExisting(image.id, 1);
                      }}
                    >
                      <ChevronDown className="size-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 flex-1 px-2 text-[11px]"
                      disabled={controlsDisabled || isReplacing}
                      onClick={() => openReplacer(image.id)}
                    >
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                      {replaceTargetId === image.id && isReplacing ? "جارٍ الاستبدال" : "استبدال"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-[11px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      disabled={controlsDisabled || isReplacing}
                      onClick={() => setDeleteTarget(image)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      حذف
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}

          {pendingImages.map((pending, index) => {
            const isUploading = pending.status === "uploading";
            const showPrimaryBadge = pendingPrimaryKey === pending.key;

            return (
              <article
                key={pending.key}
                className={cn(
                  "overflow-hidden rounded-2xl border bg-white shadow-soft transition-colors",
                  showPrimaryBadge ? "border-gold-500/70" : "border-ink-900/10",
                  pending.status === "failed" && "border-rose-300",
                )}
              >
                <div className="relative aspect-[4/5] media-frame">
                  <img src={pending.previewUrl} alt={`معاينة ${pending.file.name}`} />

                  {showPrimaryBadge ? (
                    <div className="absolute start-2 top-2">
                      <PrimaryBadge label="الرئيسية بعد الحفظ" />
                    </div>
                  ) : null}

                  {isUploading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink-950/55 px-4 text-ivory-50">
                      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                      <span className="text-[11px] font-semibold">
                        جارٍ الرفع... {pending.progress}%
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                        <div
                          className="h-full rounded-full bg-gold-400 transition-all"
                          style={{ width: `${pending.progress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}

                  <span className="absolute end-2 top-2 rounded-full bg-ink-950/70 px-2 py-0.5 text-[10px] font-bold text-ivory-50">
                    جديد
                  </span>
                </div>

                <div className="space-y-2 p-2.5">
                  <p
                    className="truncate text-[11px] font-semibold text-ink-700"
                    title={pending.file.name}
                  >
                    {pending.file.name}
                  </p>
                  <p className="text-[10px] text-ink-400">
                    {(pending.file.size / (1024 * 1024)).toFixed(2)}MB · ستُرفع عند الحفظ
                  </p>

                  {pending.error ? (
                    <p className="flex items-start gap-1.5 rounded-xl bg-rose-50 px-2.5 py-2 text-[10px] leading-5 text-rose-700">
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      <span>{pending.error}</span>
                    </p>
                  ) : null}

                  {onUpdatePendingColor ? (
                    <ImageColorControl
                      colorName={pending.colorName ?? null}
                      colorHex={pending.colorHex ?? null}
                      availableColors={availableColors}
                      disabled={controlsDisabled || isUploading}
                      onSave={(nextName, nextHex) =>
                        onUpdatePendingColor(pending.key, nextName, nextHex)
                      }
                    />
                  ) : null}

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={showPrimaryBadge ? "gold" : "ghost"}
                      className="h-8 flex-1 px-2 text-[11px]"
                      disabled={controlsDisabled || isUploading || showPrimaryBadge}
                      onClick={() => onSetPendingPrimary(pending.key)}
                    >
                      <Star className="size-3.5" aria-hidden="true" />
                      {showPrimaryBadge ? "الرئيسية" : "تعيين رئيسية"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-ink-500"
                      aria-label="تقديم الصورة الجديدة"
                      title="تقديم"
                      disabled={controlsDisabled || isUploading || index === 0}
                      onClick={() => onMovePending(pending.key, -1)}
                    >
                      <ChevronUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-ink-500"
                      aria-label="تأخير الصورة الجديدة"
                      title="تأخير"
                      disabled={
                        controlsDisabled || isUploading || index === pendingImages.length - 1
                      }
                      onClick={() => onMovePending(pending.key, 1)}
                    >
                      <ChevronDown className="size-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 w-full px-2 text-[11px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    disabled={controlsDisabled || isUploading}
                    onClick={() => onRemovePending(pending.key)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    إزالة من القائمة
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <input
        ref={replaceInputRef}
        type="file"
        accept={PRODUCT_IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          const targetId = replaceTargetRef.current;
          event.target.value = "";
          replaceTargetRef.current = null;
          setReplaceTargetId(null);

          if (file && targetId) {
            void onReplaceExisting(targetId, file);
          }
        }}
      />

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setDeleteTarget(null);
          }
        }}
      >
        <DialogContent>
          <div className="p-6 sm:p-7">
            <DialogTitle className="font-display text-lg font-bold text-ink-950">
              حذف الصورة نهائياً؟
            </DialogTitle>
            <DialogDescription className="mt-2.5 text-xs leading-6 text-ink-500">
              ستُحذف الصورة من المنتج ومن التخزين ولا يمكن استعادتها. إن كانت الصورة الرئيسية فستُعيَّن
              أول صورة متبقية رئيسية تلقائياً.
            </DialogDescription>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline" size="sm" disabled={busy}>
                  إلغاء
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="rose"
                size="sm"
                disabled={busy}
                aria-busy={busy}
                onClick={() => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  if (target) {
                    void onDeleteExisting(target.id);
                  }
                }}
              >
                {busy ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
                تأكيد حذف الصورة
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
