import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "تعيين كلمة مرور جديدة",
  description: "اختاري كلمة مرور جديدة لحسابك في الصيني للعبايات.",
  robots: { index: false, follow: true },
};

export default function ResetPasswordPage() {
  return (
    <AuthCard
      eyebrow="حماية الحساب"
      title="كلمة مرور جديدة"
      description="افتحي هذه الصفحة من رابط الاستعادة المرسل إلى بريدك، ثم اختاري كلمة مرور جديدة."
      footer="بعد الحفظ ستُنقلين تلقائياً إلى صفحة حسابك."
    >
      <ResetPasswordForm configured={Boolean(publicEnv.supabase)} />
    </AuthCard>
  );
}
