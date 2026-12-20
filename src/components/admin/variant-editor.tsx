"use client";

import { Plus, Trash2 } from "lucide-react";

import { adminErrorInputClass, adminInputClass } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import { PRODUCT_LIMITS } from "@/lib/admin/validation";
import { cn } from "@/lib/utils";

export type VariantDraft = {
  readonly key: string;
  readonly id?: string;
  readonly size: string;
  readonly colorName: string;
  readonly colorHex: string;
  readonly sku: string;
  readonly priceDelta: string;
  readonly stockQuantity: string;
  readonly isActive: boolean;
};

type VariantEditorProps = {
  readonly variants: readonly VariantDraft[];
  readonly fieldErrors: Readonly<Record<string, string>>;
  readonly disabled: boolean;
  readonly onChange: (key: string, patch: Partial<Omit<VariantDraft, "key">>) => void;
  readonly onAdd: () => void;
  readonly onRemove: (key: string) => void;
};

const COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

type VariantFieldProps = {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly className?: string;
  readonly children: React.ReactNode;
};

function VariantField({ id, label, error, className, children }: VariantFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="text-[10px] font-semibold text-ink-600">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[10px] leading-5 text-rose-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function VariantEditor({
  variants,
  fieldErrors,
  disabled,
  onChange,
  onAdd,
  onRemove,
}: VariantEditorProps) {
  return (
    <section
      aria-labelledby="product-variants-heading"
      className="rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="product-variants-heading" className="font-display text-lg font-bold text-ink-950">
            المقاسات والألوان <span className="text-xs font-normal text-ink-400">(المتغيرات)</span>
          </h2>
          <p className="mt-1 max-w-xl text-[11px] leading-6 text-ink-500">
            أضيفي مقاسات أو ألواناً فقط إذا كان المنتج متوفراً بأكثر من خيار. عند وجود متغيرات يُطلب من
            العميلة اختيار أحد الخيارات النشطة، ويُخصم المخزون من مخزون المتغير المختار. إن تركتِ
            القائمة فارغة فسيُباع المنتج بخيار واحد وفق مخزون المنتج أعلاه.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          disabled={disabled || variants.length >= PRODUCT_LIMITS.variantsMax}
          onClick={onAdd}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          إضافة مقاس / لون
        </Button>
      </div>

      {fieldErrors.variants ? (
        <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
          {fieldErrors.variants}
        </p>
      ) : null}

      {variants.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-ink-900/15 bg-ivory-50/70 px-4 py-6 text-center">
          <p className="text-xs font-semibold text-ink-600">لا توجد مقاسات أو ألوان مضافة</p>
          <p className="mt-1 text-[11px] leading-5 text-ink-400">
            المنتج حاليًا بخيار واحد. أضيفي صفاً لكل مقاس/لون تريدين إتاحته للعميلات.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {variants.map((variant, index) => {
            const idPrefix = `variant-${variant.key}`;

            return (
              <li
                key={variant.key}
                className="rounded-2xl border border-ink-900/10 bg-ivory-50/70 p-3.5 sm:p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-ink-500 shadow-soft">
                    خيار رقم {index + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-[11px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    disabled={disabled}
                    onClick={() => onRemove(variant.key)}
                    aria-label={`حذف الخيار رقم ${index + 1}`}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    حذف
                  </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <VariantField
                    id={`${idPrefix}-size`}
                    label="المقاس"
                    error={fieldErrors[`variants.${index}.size`]}
                  >
                    <input
                      id={`${idPrefix}-size`}
                      type="text"
                      value={variant.size}
                      maxLength={PRODUCT_LIMITS.variantAttribute}
                      disabled={disabled}
                      placeholder="مثال: 54 أو M"
                      aria-invalid={fieldErrors[`variants.${index}.size`] ? true : undefined}
                      aria-describedby={
                        fieldErrors[`variants.${index}.size`] ? `${idPrefix}-size-error` : undefined
                      }
                      onChange={(event) => onChange(variant.key, { size: event.target.value })}
                      className={cn(
                        adminInputClass,
                        "h-10 text-xs",
                        fieldErrors[`variants.${index}.size`] && adminErrorInputClass,
                      )}
                    />
                  </VariantField>

                  <VariantField
                    id={`${idPrefix}-color-name`}
                    label="اسم اللون"
                    error={fieldErrors[`variants.${index}.colorName`]}
                  >
                    <input
                      id={`${idPrefix}-color-name`}
                      type="text"
                      value={variant.colorName}
                      maxLength={PRODUCT_LIMITS.variantAttribute}
                      disabled={disabled}
                      placeholder="مثال: أسود"
                      aria-invalid={fieldErrors[`variants.${index}.colorName`] ? true : undefined}
                      aria-describedby={
                        fieldErrors[`variants.${index}.colorName`]
                          ? `${idPrefix}-color-name-error`
                          : undefined
                      }
                      onChange={(event) => onChange(variant.key, { colorName: event.target.value })}
                      className={cn(
                        adminInputClass,
                        "h-10 text-xs",
                        fieldErrors[`variants.${index}.colorName`] && adminErrorInputClass,
                      )}
                    />
                  </VariantField>

                  <VariantField
                    id={`${idPrefix}-color-hex`}
                    label="كود اللون"
                    error={fieldErrors[`variants.${index}.colorHex`]}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        aria-label="اختيار اللون بصرياً"
                        value={
                          COLOR_HEX_PATTERN.test(variant.colorHex)
                            ? variant.colorHex.toLowerCase()
                            : "#1c1712"
                        }
                        disabled={disabled}
                        onChange={(event) =>
                          onChange(variant.key, { colorHex: event.target.value })
                        }
                        className="size-10 shrink-0 cursor-pointer rounded-xl border border-ink-900/15 bg-white p-1 disabled:cursor-not-allowed disabled:opacity-60"
                      />
                      <input
                        id={`${idPrefix}-color-hex`}
                        type="text"
                        dir="ltr"
                        value={variant.colorHex}
                        maxLength={7}
                        disabled={disabled}
                        placeholder="#000000"
                        aria-invalid={fieldErrors[`variants.${index}.colorHex`] ? true : undefined}
                        aria-describedby={
                          fieldErrors[`variants.${index}.colorHex`]
                            ? `${idPrefix}-color-hex-error`
                            : undefined
                        }
                        onChange={(event) =>
                          onChange(variant.key, { colorHex: event.target.value })
                        }
                        className={cn(
                          adminInputClass,
                          "h-10 text-xs",
                          fieldErrors[`variants.${index}.colorHex`] && adminErrorInputClass,
                        )}
                      />
                    </div>
                  </VariantField>

                  <VariantField
                    id={`${idPrefix}-sku`}
                    label="رمز SKU"
                    error={fieldErrors[`variants.${index}.sku`]}
                  >
                    <input
                      id={`${idPrefix}-sku`}
                      type="text"
                      dir="ltr"
                      value={variant.sku}
                      maxLength={PRODUCT_LIMITS.sku}
                      disabled={disabled}
                      placeholder="ABAYA-BLK-54"
                      aria-invalid={fieldErrors[`variants.${index}.sku`] ? true : undefined}
                      aria-describedby={
                        fieldErrors[`variants.${index}.sku`] ? `${idPrefix}-sku-error` : undefined
                      }
                      onChange={(event) => onChange(variant.key, { sku: event.target.value })}
                      className={cn(
                        adminInputClass,
                        "h-10 text-xs",
                        fieldErrors[`variants.${index}.sku`] && adminErrorInputClass,
                      )}
                    />
                  </VariantField>

                  <VariantField
                    id={`${idPrefix}-stock`}
                    label="كمية المخزون"
                    error={fieldErrors[`variants.${index}.stockQuantity`]}
                  >
                    <input
                      id={`${idPrefix}-stock`}
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={variant.stockQuantity}
                      disabled={disabled}
                      placeholder="0"
                      aria-invalid={
                        fieldErrors[`variants.${index}.stockQuantity`] ? true : undefined
                      }
                      aria-describedby={
                        fieldErrors[`variants.${index}.stockQuantity`]
                          ? `${idPrefix}-stock-error`
                          : undefined
                      }
                      onChange={(event) =>
                        onChange(variant.key, { stockQuantity: event.target.value })
                      }
                      className={cn(
                        adminInputClass,
                        "h-10 text-xs",
                        fieldErrors[`variants.${index}.stockQuantity`] && adminErrorInputClass,
                      )}
                    />
                  </VariantField>

                  <VariantField
                    id={`${idPrefix}-price-delta`}
                    label="فرق السعر (ر.ي)"
                    error={fieldErrors[`variants.${index}.priceDelta`]}
                  >
                    <input
                      id={`${idPrefix}-price-delta`}
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={variant.priceDelta}
                      disabled={disabled}
                      placeholder="0"
                      aria-invalid={fieldErrors[`variants.${index}.priceDelta`] ? true : undefined}
                      aria-describedby={
                        fieldErrors[`variants.${index}.priceDelta`]
                          ? `${idPrefix}-price-delta-error`
                          : undefined
                      }
                      onChange={(event) =>
                        onChange(variant.key, { priceDelta: event.target.value })
                      }
                      className={cn(
                        adminInputClass,
                        "h-10 text-xs",
                        fieldErrors[`variants.${index}.priceDelta`] && adminErrorInputClass,
                      )}
                    />
                  </VariantField>

                  <div className="flex items-end sm:col-span-2 lg:col-span-2">
                    <label className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-2xl border border-ink-900/10 bg-white/70 px-3.5 text-[11px] font-semibold text-ink-700">
                      <input
                        type="checkbox"
                        checked={variant.isActive}
                        disabled={disabled}
                        onChange={(event) =>
                          onChange(variant.key, { isActive: event.target.checked })
                        }
                        className="size-4 accent-gold-600"
                      />
                      متاح للبيع في المتجر
                    </label>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
