"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;
const SheetTitle = DialogPrimitive.Title;
const SheetDescription = DialogPrimitive.Description;

type SheetContentProps = React.ComponentProps<typeof DialogPrimitive.Content> & {
  side?: "start" | "end";
};

function SheetContent({ className, children, side = "end", ...props }: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 animate-fade-in bg-ink-950/45 backdrop-blur-[2px]" />
      <DialogPrimitive.Content
        className={cn(
          "fixed inset-y-0 z-50 flex h-full w-[min(92vw,27rem)] flex-col bg-ivory-50 shadow-lift outline-none",
          side === "end"
            ? "end-0 animate-sheet-in-end border-s border-ink-900/10"
            : "start-0 animate-sheet-in-start border-e border-ink-900/10",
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

export { Sheet, SheetTrigger, SheetClose, SheetTitle, SheetDescription, SheetContent };
