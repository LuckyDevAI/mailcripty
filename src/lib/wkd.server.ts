import { createClient } from "@supabase/supabase-js";
import { wkdResponse, type WkdLookup } from "./mail-interoperability";
import { validateWkdKey } from "./openpgp-validation";

/** Public single-key reads use the publishable key and a narrowly scoped RPC. */
export async function serveWkdKey(request: Request): Promise<Response> {
  return wkdResponse(request, async (input: WkdLookup) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Public directory unavailable");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (target, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(target, { ...init, headers });
      } },
    });
    const { data, error } = await client.rpc("lookup_wkd_key", {
      _domain: input.domain, _hash: input.hash, _local: input.local,
    });
    if (error) throw new Error("Public directory unavailable");
    const row = (data as Array<{ address: string; public_key_base64: string }> | null)?.[0];
    return row ?? null;
  }, validateWkdKey);
}