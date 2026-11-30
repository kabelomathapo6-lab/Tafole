import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "@/lib/env";

/** Supabase client that carries the signed-in person's session (read from cookies) on the server. */
export async function createServerSupabase() {
  const { url, key } = getSupabaseEnv();
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) =>
            store.set(name, value, options),
          );
        } catch {
          // setting cookies is not allowed in some server contexts; the session still works
        }
      },
    },
  });
}
