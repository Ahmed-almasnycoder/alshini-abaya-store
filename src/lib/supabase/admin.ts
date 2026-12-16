import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseServerEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

let adminClient: SupabaseClient<Database> | null = null;

/**
 * عميل الخادم بمفتاح سري — لعمليات لا يجوز أن يقوم بها العميل:
 * إنشاء الطلبات، تعديل حالات الدفع، قراءة الإيصالات الخاصة، وإدارة الأدوار.
 *
 * لا يُستورد من أي Client Component أو Server Action يُعاد ناتجه للعميل.
 */
export function getSupabaseAdminClient(): SupabaseClient<Database> {
  if (!adminClient) {
    const env = getSupabaseServerEnv();

    adminClient = createClient<Database>(env.url, env.secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  return adminClient;
}
