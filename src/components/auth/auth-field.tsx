import { AlertCircle, CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AuthActionState } from "@/lib/auth/types";

export const authInputClassName =
  "h-11 w-full rounded-2xl border border-ink-900/15 bg-white/85 px-4 text-sm text-ink-900 transition-colors placeholder:text-ink-400 hover:border-ink-900/25 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

type AuthFieldProps = {
  id: string;
  name: string;
  label: string;
  type?: React.ComponentProps<"input">["type"];
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  error?: string;
  dir?: "rtl" | "ltr";
  inputMode?: React.ComponentProps<"input">["inputMode"];
  minLength?: number;
  maxLength?: number;
};

export function AuthField({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  placeholder,
  required = true,
  defaultValue,
  error,
  dir,
  inputMode,
  minLength,
  maxLength,
}: AuthFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[11px] font-semibold text-ink-600">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        dir={dir}
        required={required}
        autoComplete={autoComplete}
        placeholder={placeholder}
        defaultValue={defaultValue}
        inputMode={inputMode}
        minLength={minLength}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(authInputClassName, error && "border-rose-400 focus-visible:border-rose-500")}
      />
      {error ? (
        <p id={errorId} className="text-[11px] leading-5 text-rose-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type FormAlertProps = {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
  className?: string;
};

export function FormAlert({ tone, children, className }: FormAlertProps) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[11px] leading-6",
        tone === "error" && "border-rose-200 bg-rose-50/80 text-rose-700",
        tone === "success" && "border-sage-200 bg-sage-100/70 text-ink-800",
        tone === "info" && "border-gold-300/60 bg-gold-100/50 text-ink-700",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function ActionMessage({ state }: { state: AuthActionState }) {
  if (!state.message) {
    return null;
  }

  return (
    <FormAlert tone={state.status === "success" ? "success" : "error"}>{state.message}</FormAlert>
  );
}
