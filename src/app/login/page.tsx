import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { safeRedirectPath } from "@/lib/auth/validation";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  description: "سجّلي الدخول إلى حسابك في الصيني للعبايات لمتابعة مفضلتك وبياناتك.",
  robots: { index: false, follow: true },
};

const ERROR_NOTICES: Record<string, string> = {
  invalid_link:
    "رابط التأكيد أو الاستعادة غير صالح أو انتهت صلاحيته. اطلبي رابطاً جديداً وافتحيه في نفس المتصفح.",
  pkce_mismatch:
    "تم فتح رابط الاستعادة في متصفح مختلف عن الذي طلبتِ منه. اطلبي رابطاً جديداً وافتحيه في نفس المتصفح.",
  unconfigured: "خدمة الحسابات غير مهيأة بعد.",
};

async function LoginSection({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextParam = typeof params.next === "string" ? params.next : undefined;
  const errorParam = typeof params.error === "string" ? params.error : undefined;
  const next = safeRedirectPath(nextParam);
  const notice = errorParam
    ? (ERROR_NOTICES[errorParam] ?? "تعذّر إكمال العملية. حاولي مجدداً.")
    : undefined;

  return <LoginForm next={next} configured={Boolean(publicEnv.supabase)} notice={notice} />;
}

function LoginFormFallback() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-4">
      <div className="h-11 rounded-2xl bg-ivory-100" />
      <div className="h-11 rounded-2xl bg-ivory-100" />
      <div className="h-12 rounded-full bg-ivory-200" />
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      eyebrow="حسابك في الصيني للعبايات"
      title="تسجيل الدخول"
      description="ادخلي ببريدك وكلمة المرور لمتابعة حسابك ومفضلتك."
      footer="الحساب مخصص للعملاء فقط؛ لا يمكن ترقية الصلاحيات من هذه الصفحة."
    >
      <Suspense fallback={<LoginFormFallback />}>
        <LoginSection searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
