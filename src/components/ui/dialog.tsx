"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;
const DialogTitle = DialogPrimitive.Title;
const DialogDescription = DialogPrimitive.Description;

function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 animate-fade-in bg-ink-950/50 backdrop-blur-[3px]" />
      <DialogPrimitive.Content
        className={cn(
          "fixed inset-x-0 top-[8vh] z-50 mx-auto w-[min(92vw,42rem)] animate-dialog-in overflow-hidden rounded-3xl border border-ink-900/10 bg-ivory-50 shadow-lift outline-none",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute end-4 top-4 z-10 grid size-11 place-items-center rounded-full bg-ivory-100/90 text-ink-500 transition-colors hover:bg-ivory-200 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-burgundy-500 focus-visible:outline-none">
          <X className="size-4" />
          <span className="sr-only">إغلاق</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogTrigger, DialogClose, DialogTitle, DialogDescription, DialogContent };
