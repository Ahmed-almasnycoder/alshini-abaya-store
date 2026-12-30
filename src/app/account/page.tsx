import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { AuthCard } from "@/components/auth/auth-card";
import { FormAlert } from "@/components/auth/auth-field";
import { ProfileForm } from "@/components/auth/profile-form";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/auth/actions";
import { getSupabaseServerClient, getCurrentUser } from "@/lib/supabase/server";
import { logServerError } from "@/lib/supabase/errors";
import { publicEnv } from "@/lib/env";
import type { ProfileRow } from "@/types/database";

export const metadata: Metadata = {
  title: "حسابي",
  description: "إدارة بيانات حسابك ومفضلتك في الصيني للعبايات.",
  robots: { index: false, follow: true },
};

function formatMemberSince(value: string): string {
  try {
    return new Intl.DateTimeFormat("ar-YE", { dateStyle: "long" }).format(new Date(value));
  } catch {
    return "";
  }
}

function metadataString(user: { user_metadata?: Record<string, unknown> }, key: string): string {
  const value = user.user_metadata?.[key];
  return typeof value === "string" ? value : "";
}

function AccountSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-4">
      <div className="h-11 rounded-2xl bg-ivory-100" />
      <div className="h-11 rounded-2xl bg-ivory-100" />
      <div className="h-11 w-36 rounded-full bg-ivory-200" />
    </div>
  );
}

async function AccountContent() {
  if (!publicEnv.supabase) {
    redirect("/login?error=unconfigured");
  }

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/account");
  }

  const supabase = await getSupabaseServerClient();
  let profile: Pick<ProfileRow, "full_name" | "phone" | "role" | "created_at"> | null = null;

  if (supabase) {
    const { data, error } = await supabase
      .from("profiles")
      .select("full_name, phone, role, created_at")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      logServerError("account:profile", error);
    } else {
      profile = data;
    }
  }

  const fullName = profile?.full_name ?? metadataString(user, "full_name");
  const phone = profile?.phone ?? metadataString(user, "phone");
  const role = profile?.role ?? "customer";
  const createdAt = profile?.created_at ?? user.created_at;
  const displayName = fullName.trim() || user.email?.split("@")[0] || "عميلة الصيني للعبايات";
  const initial = displayName.trim().charAt(0) || "أ";
  const memberSince = createdAt ? formatMemberSince(createdAt) : "";

  return (
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <aside className="space-y-5">
        <div className="rounded-[1.6rem] border border-ink-900/10 bg-white/75 p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-gold-100 font-display text-xl font-bold text-gold-700">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold text-ink-950">{displayName}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-500">
                <ShieldCheck className="size-3.5 text-gold-700" aria-hidden="true" />
                {role === "admin" ? "مديرة المتجر" : "عميلة"}
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-ink-900/10 pt-5 text-[11px]">
            <div className="flex items-center gap-2.5 text-ink-600">
              <Mail className="size-3.5 shrink-0 text-gold-700" aria-hidden="true" />
              <dt className="sr-only">البريد الإلكتروني</dt>
              <dd dir="ltr" className="truncate">
                {user.email}
              </dd>
            </div>
            {memberSince ? (
              <div className="flex items-center gap-2.5 text-ink-600">
                <CalendarDays className="size-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                <dt className="sr-only">تاريخ الانضمام</dt>
                <dd>عضو منذ {memberSince}</dd>
              </div>
            ) : null}
            <div className="flex items-center gap-2.5 text-ink-600">
              <Heart className="size-3.5 shrink-0 text-gold-700" aria-hidden="true" />
              <dt className="sr-only">المفضلة</dt>
              <dd>مفضلتك محفوظة على هذا الجهاز ويمكنك مزامنتها لاحقاً.</dd>
            </div>
          </dl>
        </div>

        {role === "admin" ? (
          <div className="rounded-[1.6rem] border border-gold-500/35 bg-gold-100/50 p-5">
            <p className="flex items-center gap-2 font-display text-sm font-bold text-ink-950">
              <LayoutDashboard className="size-4 text-gold-700" aria-hidden="true" />
              صلاحيات الإدارة
            </p>
            <p className="mt-2 text-[11px] leading-6 text-ink-500">
              يمكنك إدارة المنتجات وإضافة منتجات جديدة ورفع صورها من لوحة الإدارة.
            </p>
            <Button asChild variant="burgundy" size="sm" className="mt-4 w-full">
              <Link href="/admin/products">
                <LayoutDashboard className="size-4" aria-hidden="true" />
                إدارة المتجر
              </Link>
            </Button>
          </div>
        ) : null}

        <div className="rounded-[1.6rem] border border-ink-900/10 bg-ivory-100/60 p-5">
          <p className="text-[11px] leading-6 text-ink-500">
            طلباتك وسجلّ الشراء سيظهران هنا بعد تفعيل مرحلة الطلب والدفع. حالياً يمكنك متابعة التسوّق
            وإتمام الطلب كزائرة.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/">متابعة التسوّق</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/abayas">تصفّحي العبايات والدروع</Link>
            </Button>
          </div>
        </div>

        <form action={logoutAction}>
          <Button type="submit" variant="outline" className="w-full">
            <LogOut className="size-4" aria-hidden="true" />
            تسجيل الخروج
          </Button>
        </form>
      </aside>

      <div className="rounded-[1.6rem] border border-ink-900/10 bg-white/75 p-6 shadow-soft sm:p-8">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-950">
          <UserRound className="size-5 text-gold-700" aria-hidden="true" />
          بيانات الحساب
        </h2>
        <p className="mt-2 text-xs leading-6 text-ink-500">
          حدّثي اسمك ورقم هاتفك للتواصل معك بخصوص طلباتك. البريد الإلكتروني وكلمة المرور يُداران من
          إعدادات الحساب.
        </p>

        {profile ? (
          <div className="mt-6">
            <ProfileForm fullName={fullName} phone={phone} />
          </div>
        ) : (
          <FormAlert tone="info" className="mt-6">
            تعذّر تحميل الملف الشخصي حالياً. سجّلي الخروج ثم الدخول مجدداً، أو تواصلي معنا إن استمرت
            المشكلة.
          </FormAlert>
        )}
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <AuthCard
      eyebrow="مساحة العضوة"
      title="حسابي"
      description="بيانات حسابك ومفضلتك في مكان واحد."
      wide
    >
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </AuthCard>
  );
}
