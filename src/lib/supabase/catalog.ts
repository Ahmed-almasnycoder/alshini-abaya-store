import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

let catalogClient: SupabaseClient<Database> | null = null;

/**
 * عميل قراءة فقط للكتالوج العام — بلا جلسة أو cookies.
 *
 * الهدف: أن تبقى استعلامات الكتالوج قابلة للتخزين عبر `use cache`،
 * لأنها لا تعتمد على هوية الزائر. يعيد `null` إن لم يُضبط Supabase.
 */
export function getCatalogClient(): SupabaseClient<Database> | null {
  if (!publicEnv.supabase) {
    return null;
  }

  if (!catalogClient) {
    catalogClient = createClient<Database>(
      publicEnv.supabase.url,
      publicEnv.supabase.publishableKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
        global: {
          headers: { "x-client-info": "alsini-abayas-catalog" },
        },
      },
    );
  }

  return catalogClient;
}
