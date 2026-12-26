"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AdminField,
  adminErrorInputClass,
  adminInputClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/form-field";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { createManualOrderAction } from "@/lib/admin/actions";
import { PAYMENT_METHOD_LABELS } from "@/lib/admin/order-status";
import type {
  AdminManualOrderProductOption,
  ManualOrderInput,
} from "@/lib/admin/types";
import { MANUAL_ORDER_LIMITS, parseManualOrderInput } from "@/lib/admin/validation";
import { cn, formatPrice } from "@/lib/utils";
import type { PaymentMethodDb } from "@/types/database";

type OrderLineDraft = {
  readonly key: number;
  readonly productId: string;
  readonly variantId: string;
  readonly quantity: string;
};

const PAYMENT_METHODS: readonly PaymentMethodDb[] = ["cod", "bank_transfer"];

type ManualOrderFormProps = {
  readonly products: readonly AdminManualOrderProductOption[];
};

export function ManualOrderForm({ products }: ManualOrderFormProps) {
  const router = useRouter();
  const nextKeyRef = useRef(2);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodDb>("cod");
  const [lines, setLines] = useState<OrderLineDraft[]>([
    { key: 1, productId: "", variantId: "", quantity: "1" },
  ]);
  const [fieldErrors, setFieldErrors] = useState<Readonly<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const clearErrors = (...keys: string[]) => {
    if (keys.length === 0) {
      return;
    }

    setFieldErrors((previous) => {
      let changed = false;
      const next = { ...previous };

      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }

      return changed ? next : previous;
    });
  };

  const updateLine = (index: number, patch: Partial<Omit<OrderLineDraft, "key">>) => {
    setLines((previous) =>
      previous.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line,
      ),
    );
  };

  const addLine = () => {
    if (lines.length >= MANUAL_ORDER_LIMITS.itemsMax) {
      return;
    }

    const key = nextKeyRef.current;
    nextKeyRef.current += 1;
    setLines((previous) => [...previous, { key, productId: "", variantId: "", quantity: "1" }]);
    clearErrors("items");
  };

  const removeLine = (index: number) => {
    if (lines.length <= 1) {
      return;
    }

    setLines((previous) => previous.filter((_, lineIndex) => lineIndex !== index));
    setFieldErrors({});
  };

  const subtotalPreview = lines.reduce((total, line) => {
    const product = productsById.get(line.productId);

    if (!product) {
      return total;
    }

    const variant = line.variantId
      ? product.variants.find((option) => option.id === line.variantId)
      : null;

    if (product.variants.length > 0 && !variant) {
      return total;
    }

    const quantity = Number.parseInt(line.quantity, 10);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return total;
    }

    return total + (product.price + (variant?.priceDelta ?? 0)) * quantity;
  }, 0);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setFormError(null);

    const payload: ManualOrderInput = {
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      city,
      notes,
      paymentMethod,
      items: lines.map((line) => ({
        productId: line.productId,
        variantId: line.variantId || null,
        quantity: line.quantity,
      })),
    };

    const parsed = parseManualOrderInput(payload);

    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors);
      setFormError("راجعي الحقول المحددة ثم أعيدي المحاولة.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await createManualOrderAction(payload);

      if (result.ok) {
        toast.success(result.message);
        router.push(`/admin/orders/${result.orderId}`);
        router.refresh();
        return;
      }

      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.message);
      toast.error(result.message);
    } catch {
      setFormError("تعذّر إنشاء الطلب حالياً. حاولي مجدداً بعد قليل.");
      toast.error("تعذّر إنشاء الطلب حالياً.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
            <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
            الطلبات
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink-950 sm:text-4xl">
            إنشاء طلب يدوي
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-ink-500">
            سجّلي طلب العميلة بعد الاتفاق معها. تُحسب الأسعار والشحن والإجماليات في الخادم من بيانات
            المنتجات، ولا يُخصم المخزون عند الإنشاء بل عند بدء التجهيز.
          </p>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="self-start gap-2 sm:self-auto"
          disabled={submitting}
        >
          {submitting ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-3.5" aria-hidden="true" />
          )}
          حفظ الطلب
        </Button>
      </header>

      {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
      {fieldErrors._form ? <FormAlert tone="error">{fieldErrors._form}</FormAlert> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="space-y-6">
          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink-950">بيانات العميلة والتوصيل</h2>
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField
                  id="manual-customer-name"
                  label="اسم العميلة"
                  required
                  error={fieldErrors.customerName}
                >
                  <input
                    id="manual-customer-name"
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value);
                      clearErrors("customerName");
                    }}
                    className={cn(
                      adminInputClass,
                      fieldErrors.customerName && adminErrorInputClass,
                    )}
                    maxLength={MANUAL_ORDER_LIMITS.customerName}
                    disabled={submitting}
                    aria-invalid={fieldErrors.customerName ? true : undefined}
                    aria-describedby={
                      fieldErrors.customerName ? "manual-customer-name-error" : undefined
                    }
                    required
                  />
                </AdminField>

                <AdminField
                  id="manual-customer-phone"
                  label="رقم الهاتف"
                  required
                  error={fieldErrors.customerPhone}
                >
                  <input
                    id="manual-customer-phone"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    value={customerPhone}
                    onChange={(event) => {
                      setCustomerPhone(event.target.value);
                      clearErrors("customerPhone");
                    }}
                    placeholder="7xxxxxxxx"
                    className={cn(
                      adminInputClass,
                      "text-left",
                      fieldErrors.customerPhone && adminErrorInputClass,
                    )}
                    maxLength={MANUAL_ORDER_LIMITS.customerPhone}
                    disabled={submitting}
                    aria-invalid={fieldErrors.customerPhone ? true : undefined}
                    aria-describedby={
                      fieldErrors.customerPhone ? "manual-customer-phone-error" : undefined
                    }
                    required
                  />
                </AdminField>
              </div>

              <AdminField
                id="manual-customer-email"
                label="البريد الإلكتروني"
                optional
                error={fieldErrors.customerEmail}
              >
                <input
                  id="manual-customer-email"
                  type="email"
                  dir="ltr"
                  value={customerEmail}
                  onChange={(event) => {
                    setCustomerEmail(event.target.value);
                    clearErrors("customerEmail");
                  }}
                  className={cn(
                    adminInputClass,
                    "text-left",
                    fieldErrors.customerEmail && adminErrorInputClass,
                  )}
                  maxLength={MANUAL_ORDER_LIMITS.customerEmail}
                  disabled={submitting}
                  aria-invalid={fieldErrors.customerEmail ? true : undefined}
                  aria-describedby={
                    fieldErrors.customerEmail ? "manual-customer-email-error" : undefined
                  }
                />
              </AdminField>

              <AdminField
                id="manual-shipping-address"
                label="عنوان التوصيل"
                required
                error={fieldErrors.shippingAddress}
              >
                <textarea
                  id="manual-shipping-address"
                  value={shippingAddress}
                  onChange={(event) => {
                    setShippingAddress(event.target.value);
                    clearErrors("shippingAddress");
                  }}
                  className={cn(
                    adminTextareaClass,
                    "min-h-24",
                    fieldErrors.shippingAddress && adminErrorInputClass,
                  )}
                  maxLength={MANUAL_ORDER_LIMITS.shippingAddress}
                  disabled={submitting}
                  aria-invalid={fieldErrors.shippingAddress ? true : undefined}
                  aria-describedby={
                    fieldErrors.shippingAddress ? "manual-shipping-address-error" : undefined
                  }
                  required
                />
              </AdminField>

              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField
                  id="manual-city"
                  label="المدينة"
                  optional
                  error={fieldErrors.city}
                >
                  <input
                    id="manual-city"
                    value={city}
                    onChange={(event) => {
                      setCity(event.target.value);
                      clearErrors("city");
                    }}
                    className={cn(adminInputClass, fieldErrors.city && adminErrorInputClass)}
                    maxLength={MANUAL_ORDER_LIMITS.city}
                    disabled={submitting}
                    aria-invalid={fieldErrors.city ? true : undefined}
                    aria-describedby={fieldErrors.city ? "manual-city-error" : undefined}
                  />
                </AdminField>

                <AdminField
                  id="manual-payment-method"
                  label="طريقة الدفع"
                  required
                  error={fieldErrors.paymentMethod}
                >
                  <select
                    id="manual-payment-method"
                    value={paymentMethod}
                    onChange={(event) => {
                      setPaymentMethod(event.target.value as PaymentMethodDb);
                      clearErrors("paymentMethod");
                    }}
                    className={cn(
                      adminSelectClass,
                      fieldErrors.paymentMethod && adminErrorInputClass,
                    )}
                    disabled={submitting}
                    aria-invalid={fieldErrors.paymentMethod ? true : undefined}
                    aria-describedby={
                      fieldErrors.paymentMethod ? "manual-payment-method-error" : undefined
                    }
                    required
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </option>
                    ))}
                  </select>
                </AdminField>
              </div>

              <AdminField id="manual-notes" label="ملاحظات الطلب" optional error={fieldErrors.notes}>
                <textarea
                  id="manual-notes"
                  value={notes}
                  onChange={(event) => {
                    setNotes(event.target.value);
                    clearErrors("notes");
                  }}
                  className={cn(adminTextareaClass, "min-h-24", fieldErrors.notes && adminErrorInputClass)}
                  maxLength={MANUAL_ORDER_LIMITS.notes}
                  disabled={submitting}
                  aria-invalid={fieldErrors.notes ? true : undefined}
                  aria-describedby={fieldErrors.notes ? "manual-notes-error" : undefined}
                />
              </AdminField>
            </div>
          </section>

          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-ink-950">عناصر الطلب</h2>
                <p className="mt-1 text-[11px] leading-5 text-ink-500">
                  اختاري المنتج والخيار المناسب والكمية المتفق عليها.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={addLine}
                disabled={submitting || lines.length >= MANUAL_ORDER_LIMITS.itemsMax}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                إضافة بند
              </Button>
            </div>

            {fieldErrors.items ? (
              <p role="alert" className="mt-3 text-[11px] font-semibold text-rose-600">
                {fieldErrors.items}
              </p>
            ) : null}

            <div className="mt-4 space-y-4">
              {lines.map((line, index) => {
                const product = productsById.get(line.productId) ?? null;
                const hasVariants = Boolean(product && product.variants.length > 0);
                const variant = product && line.variantId
                  ? product.variants.find((option) => option.id === line.variantId) ?? null
                  : null;
                const quantityNumber = Number.parseInt(line.quantity, 10);
                const quantity = Number.isInteger(quantityNumber) && quantityNumber > 0
                  ? quantityNumber
                  : 0;
                const unitPrice = product ? product.price + (variant?.priceDelta ?? 0) : 0;
                const availableStock = product
                  ? hasVariants
                    ? variant?.stockQuantity ?? null
                    : product.stockQuantity
                  : null;
                const productError = fieldErrors[`items.${index}.productId`];
                const variantError = fieldErrors[`items.${index}.variantId`];
                const quantityError = fieldErrors[`items.${index}.quantity`];

                return (
                  <div
                    key={line.key}
                    className="rounded-2xl border border-ink-900/10 bg-ivory-50/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs font-bold text-ink-800">البند {index + 1}</h3>
                      {lines.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 gap-1.5 px-3 text-[11px] text-rose-700 hover:text-rose-800"
                          onClick={() => removeLine(index)}
                          disabled={submitting}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          حذف البند
                        </Button>
                      ) : null}
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_7rem]">
                      <AdminField
                        id={`manual-item-${index}-product`}
                        label="المنتج"
                        required
                        error={productError}
                      >
                        <select
                          id={`manual-item-${index}-product`}
                          value={line.productId}
                          onChange={(event) => {
                            updateLine(index, {
                              productId: event.target.value,
                              variantId: "",
                            });
                            clearErrors(
                              `items.${index}.productId`,
                              `items.${index}.variantId`,
                              `items.${index}.quantity`,
                              "items",
                            );
                          }}
                          className={cn(
                            adminSelectClass,
                            productError && adminErrorInputClass,
                          )}
                          disabled={submitting}
                          aria-invalid={productError ? true : undefined}
                          aria-describedby={
                            productError ? `manual-item-${index}-product-error` : undefined
                          }
                          required
                        >
                          <option value="">اختاري منتجاً...</option>
                          {products.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.name} — {formatPrice(option.price)}
                            </option>
                          ))}
                        </select>
                      </AdminField>

                      <AdminField
                        id={`manual-item-${index}-variant`}
                        label="المقاس / اللون"
                        required={hasVariants}
                        optional={!hasVariants}
                        error={variantError}
                      >
                        {hasVariants && product ? (
                          <select
                            id={`manual-item-${index}-variant`}
                            value={line.variantId}
                            onChange={(event) => {
                              updateLine(index, { variantId: event.target.value });
                              clearErrors(
                                `items.${index}.variantId`,
                                `items.${index}.quantity`,
                                "items",
                              );
                            }}
                            className={cn(
                              adminSelectClass,
                              variantError && adminErrorInputClass,
                            )}
                            disabled={submitting}
                            aria-invalid={variantError ? true : undefined}
                            aria-describedby={
                              variantError ? `manual-item-${index}-variant-error` : undefined
                            }
                            required
                          >
                            <option value="">اختاري الخيار...</option>
                            {product.variants.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                                {option.priceDelta > 0
                                  ? ` (+${formatPrice(option.priceDelta)})`
                                  : ""}
                                {` — المتاح ${option.stockQuantity}`}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`manual-item-${index}-variant`}
                            value="لا يوجد خيارات لهذا المنتج"
                            readOnly
                            className={cn(adminInputClass, "text-ink-400")}
                            disabled
                          />
                        )}
                      </AdminField>

                      <AdminField
                        id={`manual-item-${index}-quantity`}
                        label="الكمية"
                        required
                        error={quantityError}
                      >
                        <input
                          id={`manual-item-${index}-quantity`}
                          inputMode="numeric"
                          value={line.quantity}
                          onChange={(event) => {
                            updateLine(index, {
                              quantity: event.target.value.replace(/[^\d]/g, "").slice(0, 2),
                            });
                            clearErrors(`items.${index}.quantity`, "items");
                          }}
                          className={cn(
                            adminInputClass,
                            "text-center",
                            quantityError && adminErrorInputClass,
                          )}
                          maxLength={2}
                          disabled={submitting}
                          aria-invalid={quantityError ? true : undefined}
                          aria-describedby={
                            quantityError ? `manual-item-${index}-quantity-error` : undefined
                          }
                          required
                        />
                      </AdminField>
                    </div>

                    {product ? (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink-900/5 pt-3 text-[11px]">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-500">
                          <span>
                            سعر الوحدة:{" "}
                            <span className="font-semibold text-ink-800">
                              {formatPrice(unitPrice)}
                            </span>
                          </span>
                          {availableStock !== null ? (
                            <span className={availableStock === 0 ? "text-rose-600" : undefined}>
                              المخزون الحالي: <span className="font-semibold">{availableStock}</span>
                            </span>
                          ) : null}
                        </div>
                        {hasVariants && !variant ? (
                          <span className="text-gold-700">اختاري الخيار لحساب إجمالي البند.</span>
                        ) : (
                          <span className="font-semibold text-ink-900">
                            إجمالي البند: {formatPrice(unitPrice * quantity)}
                          </span>
                        )}
                      </div>
                    ) : null}

                    {availableStock !== null && quantity > availableStock ? (
                      <p className="mt-2 rounded-xl border border-gold-300/60 bg-gold-100/50 px-3 py-2 text-[10px] leading-5 text-ink-700">
                        الكمية المطلوبة أكبر من المخزون الحالي. يمكن إنشاء الطلب كطلب معلّق، لكن يلزم
                        توفر المخزون عند الانتقال إلى «قيد التجهيز».
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink-950">ملخص الطلب</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">مجموع البنود (تقديري)</dt>
                <dd className="font-semibold text-ink-900">{formatPrice(subtotalPreview)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-ink-900/5 pt-3">
                <dt className="text-ink-500">الشحن</dt>
                <dd className="text-ink-500">يُحسب في الخادم</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-ink-900/5 pt-3">
                <dt className="text-ink-500">الإجمالي النهائي</dt>
                <dd className="text-ink-500">يُحسب في الخادم</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-xl border border-dashed border-ink-900/12 bg-ivory-50/60 px-4 py-3 text-[10px] leading-5 text-ink-500">
              يُسجَّل الطلب بحالة «بانتظار التأكيد» ودفع «غير مدفوع». لا يُخصم المخزون الآن؛ يُخصم مرة
              واحدة عند بدء التجهيز، ويُعاد مرة واحدة عند الإلغاء إن كان قد خُصم.
            </p>
          </section>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-ink-900/5 pt-5">
        <Button
          type="submit"
          variant="primary"
          size="md"
          className="gap-2"
          disabled={submitting}
        >
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          حفظ الطلب
        </Button>
      </div>
    </form>
  );
}
