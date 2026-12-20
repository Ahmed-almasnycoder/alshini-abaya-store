import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const adminInputClass =
  "h-11 w-full rounded-2xl border border-ink-900/15 bg-white/85 px-4 text-sm text-ink-900 transition-colors placeholder:text-ink-400 hover:border-ink-900/25 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60";

export const adminTextareaClass = cn(adminInputClass, "h-auto min-h-32 py-3 leading-7");

export const adminSelectClass = cn(adminInputClass, "appearance-none");

export const adminErrorInputClass =
  "border-rose-400 focus-visible:border-rose-500 focus-visible:ring-rose-500/25";

type AdminFieldProps = {
  readonly id: string;
  readonly label: string;
  readonly required?: boolean;
  readonly optional?: boolean;
  readonly hint?: string;
  readonly error?: string;
  readonly className?: string;
  readonly children: ReactNode;
};

/** حقل نموذج إداري بعنوان واضح وتمييز للحقول الإلزامية ورسالة خطأ مرتبطة بالحقل. */
export function AdminField({
  id,
  label,
  required = false,
  optional = false,
  hint,
  error,
  className,
  children,
}: AdminFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={id}
        className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink-700"
      >
        <span>{label}</span>
        {required ? (
          <span className="text-rose-500" aria-hidden="true">
            *
          </span>
        ) : null}
        {optional ? <span className="text-[10px] font-normal text-ink-400">(اختياري)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[11px] leading-5 text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[10px] leading-5 text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}
