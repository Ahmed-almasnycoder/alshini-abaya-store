import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "إنشاء حساب",
  description: "أنشئي حساباً في الصيني للعبايات لحفظ مفضلتك ومتابعة بياناتك.",
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  return (
    <AuthCard
      eyebrow="انضمي إلى الصيني للعبايات"
      title="إنشاء حساب جديد"
      description="أنشئي حسابك لحفظ مفضلتك وتسهيل تواصلك معنا. السلة تبقى متاحة للزائرات أيضاً."
      footer="بإنشاء الحساب توافقين على استخدام بياناتك لإتمام طلباتك والتواصل معك."
    >
      <RegisterForm configured={Boolean(publicEnv.supabase)} />
    </AuthCard>
  );
}
