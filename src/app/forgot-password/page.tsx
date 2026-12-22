import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور",
  description: "اطلبي رابطاً لإعادة تعيين كلمة مرور حسابك في الصيني للعبايات.",
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      eyebrow="استعادة الحساب"
      title="نسيتِ كلمة المرور؟"
      description="أدخلي بريدك المسجّل وسنرسل لك رابطاً لإعادة تعيين كلمة المرور."
      footer="لأسباب أمنية نعرض نفس الرسالة سواء كان البريد مسجلاً أم لا."
    >
      <ForgotPasswordForm configured={Boolean(publicEnv.supabase)} />
    </AuthCard>
  );
}
