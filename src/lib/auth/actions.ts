"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { mergeGuestCartAfterAuth } from "@/lib/cart/merge";
import { publicEnv } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthErrorMessage, logServerError } from "@/lib/supabase/errors";
import type { AuthActionState } from "./types";
import {
  safeRedirectPath,
  validateConfirmPasswordField,
  validateEmailField,
  validateFullNameField,
  validatePasswordField,
  validatePhoneField,
} from "./validation";

const UNCONFIGURED_MESSAGE =
  "خدمة الحسابات غير مهيأة بعد. أضيفي مفاتيح Supabase لتشغيل التسجيل والدخول.";

function valueOf(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function authCallbackUrl(next: string): string {
  return `${publicEnv.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function loginAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = valueOf(formData, "email").trim().toLowerCase();
  const password = valueOf(formData, "password");
  const next = safeRedirectPath(valueOf(formData, "next"));

  const fieldErrors: Record<string, string> = {};
  const emailError = validateEmailField(email);
  const passwordError = validatePasswordField(password);

  if (emailError) fieldErrors.email = emailError;
  if (passwordError) fieldErrors.password = passwordError;

  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", fieldErrors, values: { email } };
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return { status: "error", message: UNCONFIGURED_MESSAGE, values: { email } };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { status: "error", message: getAuthErrorMessage(error), values: { email } };
  }

  await mergeGuestCartAfterAuth(data.user?.id);

  redirect(next);
}

export async function registerAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const fullName = valueOf(formData, "fullName").trim();
  const email = valueOf(formData, "email").trim().toLowerCase();
  const phone = valueOf(formData, "phone").trim();
  const password = valueOf(formData, "password");
  const confirmPassword = valueOf(formData, "confirmPassword");

  const fieldErrors: Record<string, string> = {};
  const fullNameError = validateFullNameField(fullName);
  const emailError = validateEmailField(email);
  const phoneError = validatePhoneField(phone);
  const passwordError = validatePasswordField(password);
  const confirmError = validateConfirmPasswordField(password, confirmPassword);

  if (fullNameError) fieldErrors.fullName = fullNameError;
  if (emailError) fieldErrors.email = emailError;
  if (phoneError) fieldErrors.phone = phoneError;
  if (passwordError) fieldErrors.password = passwordError;
  if (confirmError) fieldErrors.confirmPassword = confirmError;

  const values = { fullName, email, phone };

  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", fieldErrors, values };
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return { status: "error", message: UNCONFIGURED_MESSAGE, values };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: phone || null,
      },
      emailRedirectTo: authCallbackUrl("/account"),
    },
  });

  if (error) {
    return { status: "error", message: getAuthErrorMessage(error), values };
  }

  if (data.session) {
    await mergeGuestCartAfterAuth(data.session.user?.id ?? data.user?.id);
    redirect("/account");
  }

  return {
    status: "success",
    message: "أرسلنا رابط تأكيد إلى بريدك الإلكتروني. افتحي الرابط لتفعيل الحساب ثم سجّلي الدخول.",
  };
}

export async function forgotPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = valueOf(formData, "email").trim().toLowerCase();
  const emailError = validateEmailField(email);

  if (emailError) {
    return { status: "error", fieldErrors: { email: emailError }, values: { email } };
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return { status: "error", message: UNCONFIGURED_MESSAGE, values: { email } };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authCallbackUrl("/reset-password"),
  });

  if (error) {
    const mapped = getAuthErrorMessage(error);

    if (/كثير|rate/i.test(mapped) || error.status === 429) {
      return { status: "error", message: mapped };
    }

    logServerError("auth:forgot-password", error);
  }

  return {
    status: "success",
    message:
      "إن كان البريد مسجّلاً في المتجر فستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور خلال دقائق. تحققي من مجلد الرسائل غير المرغوب فيها أيضاً.",
  };
}

export async function resetPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = valueOf(formData, "password");
  const confirmPassword = valueOf(formData, "confirmPassword");

  const fieldErrors: Record<string, string> = {};
  const passwordError = validatePasswordField(password);
  const confirmError = validateConfirmPasswordField(password, confirmPassword);

  if (passwordError) fieldErrors.password = passwordError;
  if (confirmError) fieldErrors.confirmPassword = confirmError;

  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", fieldErrors };
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return { status: "error", message: UNCONFIGURED_MESSAGE };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return {
      status: "error",
      message: "انتهت صلاحية رابط الاستعادة أو لم يُفتح بشكل صحيح. اطلبي رابطاً جديداً.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { status: "error", message: getAuthErrorMessage(error) };
  }

  redirect("/account");
}

export async function updateProfileAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const fullName = valueOf(formData, "fullName").trim();
  const phone = valueOf(formData, "phone").trim();

  const fieldErrors: Record<string, string> = {};
  const fullNameError = validateFullNameField(fullName);
  const phoneError = validatePhoneField(phone);

  if (fullNameError) fieldErrors.fullName = fullNameError;
  if (phoneError) fieldErrors.phone = phoneError;

  const values = { fullName, phone };

  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", fieldErrors, values };
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return { status: "error", message: UNCONFIGURED_MESSAGE, values };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return { status: "error", message: "انتهت الجلسة. سجّلي الدخول مجدداً.", values };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone: phone || null })
    .eq("id", userData.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError("auth:update-profile", error);
    return {
      status: "error",
      message: "تعذّر تحديث بيانات الحساب. حاولي مجدداً.",
      values,
    };
  }

  if (!data) {
    return {
      status: "error",
      message: "لم يُعثر على الملف الشخصي. سجّلي الخروج ثم الدخول مجدداً.",
      values,
    };
  }

  revalidatePath("/account");

  return { status: "success", message: "تم تحديث بيانات الحساب." };
}

export async function logoutAction(): Promise<void> {
  const supabase = await getSupabaseServerClient();

  if (supabase) {
    const { error } = await supabase.auth.signOut();

    if (error) {
      logServerError("auth:logout", error);
    }
  }

  redirect("/");
}
