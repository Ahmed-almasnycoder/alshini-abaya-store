"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, FolderTree, Package, Settings, Store } from "lucide-react";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin/products", label: "المنتجات", icon: Package },
  { href: "/admin/categories", label: "الأقسام", icon: FolderTree },
  { href: "/admin/orders", label: "الطلبات", icon: ClipboardList },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings },
] as const;

export function AdminNavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="تنقل الإدارة" className="flex flex-wrap items-center gap-1.5 text-[11px]">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const isActive =
          pathname === href ||
          pathname.startsWith(`${href}/`) ||
          (href === "/admin/products" && pathname === "/admin");

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-2 transition-colors",
              isActive
                ? "bg-white/15 font-semibold text-white"
                : "text-white/75 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Store className="size-3.5" aria-hidden="true" />
        عرض المتجر
      </Link>
    </nav>
  );
}
