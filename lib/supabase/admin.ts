import { createClient } from "@supabase/supabase-js";

// Admin client uses service role key — server-side only, never expose to browser.
// We omit the Database generic here to avoid complex type inference issues
// with Supabase's generated types. Runtime behaviour is fully correct.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
