"use client";

import * as React from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function NewsletterForm({ className }: { className?: string }) {
  const [email, setEmail] = React.useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();

    if (!EMAIL_PATTERN.test(value)) {
      toast.error("تحقّقي من البريد الإلكتروني", {
        description: "أدخلي بريداً صالحاً للاشتراك في النشرة.",
      });
      return;
    }

    toast.success("أهلاً بك في نشرة الصيني للعبايات", {
      description: "سنرسل لك الجديد والخصومات أولاً — هذه نسخة تجريبية.",
    });
    setEmail("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("flex w-full flex-col gap-3 sm:flex-row", className)}
    >
      <div className="relative flex-1">
        <Mail
          className="pointer-events-none absolute start-5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <Input
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="بريدك الإلكتروني"
          aria-label="البريد الإلكتروني"
          autoComplete="email"
          className="h-12 border-ink-900/15 bg-white ps-12"
          required
        />
      </div>
      <Button type="submit" size="lg" variant="burgundy" className="shrink-0">
        اشتركي
        <ArrowLeft className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
