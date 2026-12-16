import { createBrowserClient } from "@supabase/ssr";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

let browserClient: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * عميل Supabase للمتصفح — يستخدم المفتاح العام فقط.
 * يعيد `null` عندما لا يكون Supabase مضبوطاً، فتبقى الواجهة على بيانات المعاينة.
 */
export function getSupabaseBrowserClient() {
  if (!publicEnv.supabase) {
    return null;
  }

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(
      publicEnv.supabase.url,
      publicEnv.supabase.publishableKey,
    );
  }

  return browserClient;
}
