import { createFileRoute } from "@tanstack/react-router";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";

// Versione corrente del guscio desktop MailCripty.
// Incrementare a ogni nuovo pacchetto pubblicato, ricalcolando
// sha256 e firma Ed25519 di ogni pacchetto.
const DESKTOP_VERSION = "1.0.1";
const SITE = "https://mailcripty.lovable.app";

// Chiave pubblica Ed25519 (SPKI, base64) usata dall'app desktop
// per verificare la firma del manifest di aggiornamento.
const UPDATE_PUBLIC_KEY =
  "MCowBQYDK2VwAyEABbwabdej3HTWs8V8BDF3H7JxICUQtEV1f7lbMcePX4E=";

// Firma calcolata su `${version}|${platform}|${sha256}`
const PACKAGES = {
  win32: {
    url: SITE + winAsset.url,
    size: winAsset.size,
    sha256: "9ef1ef4853103a45e322de4bc5246bdfe2bea69b6ccae74690298ddb34fa0e67",
    signature:
      "hVEJkK0tOhQ4CUiFb4b8+pF7gf3vQ8WcWHyW/jrvveXdj+nN93CSB9LpSqQbFsTqH7iB9O+/p9CZRvpIbJpfCQ==",
  },
  darwin: {
    url: SITE + macAsset.url,
    size: macAsset.size,
    sha256: "1d5c50be182da7317b084844492049e3122ec2b3cd6b72ae6d0d90af94c911e6",
    signature:
      "rBWa/VYHkXOWiAL+7oJhLNWCedn6Nx6a1omaTkT4aDU1HZjUYlMD/MyKHMZG2xmxg8OXke1nDnkzQ8Qm2OCGBg==",
  },
  linux: {
    url: SITE + linuxAsset.url,
    size: linuxAsset.size,
    sha256: "bfc443950474f6f3b4c9ff9faaab3c952c3c046f26b2f238b51e8fff9c867290",
    signature:
      "mjNbhcTo9Err1Ye2xldybkH2D2UOtUyv0bncZxuPGXkw1jznoKOHnOm6/JhhfhMNhdCIzVgj1IcADIKyxOk8CA==",
  },
} as const;

type Pkg = { url: string; size: number; sha256: string; signature: string };

/** Release pubblicata manualmente dal pannello /admin/versioni (se presente). */
async function manualRelease(): Promise<{
  version: string;
  notes: string;
  packages: Record<string, Pkg>;
} | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("desktop_releases")
      .select("version, notes, desktop_packages(platform, object_path, size_bytes, sha256, signature)")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data) return null;
    const rows = (data.desktop_packages ?? []) as unknown as {
      platform: string;
      object_path: string;
      size_bytes: number;
      sha256: string;
      signature: string;
    }[];
    const packages: Record<string, Pkg> = {};
    for (const row of rows) {
      const { data: signed } = await supabaseAdmin.storage
        .from("desktop-releases")
        .createSignedUrl(row.object_path, 60 * 60 * 24 * 7);
      if (!signed?.signedUrl) continue;
      packages[row.platform] = {
        url: signed.signedUrl,
        size: Number(row.size_bytes ?? 0),
        sha256: row.sha256,
        signature: row.signature,
      };
    }
    if (!Object.keys(packages).length) return null;
    return { version: data.version, notes: data.notes ?? "", packages };
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/api/public/desktop-version")({
  server: {
    handlers: {
      GET: async () => {
        const manual = await manualRelease();
        const version = manual?.version ?? DESKTOP_VERSION;
        const packages = manual?.packages ?? (PACKAGES as unknown as Record<string, Pkg>);
        const notes =
          manual?.notes ||
          "Icona MailCripty su barra delle applicazioni e finestra (Windows).";

        return new Response(
          JSON.stringify({
            version,
            notes,
            signatureAlgorithm: "ed25519",
            publicKey: UPDATE_PUBLIC_KEY,
            packages,
            downloads: Object.fromEntries(
              Object.entries(packages).map(([k, v]) => [k, v.url]),
            ),
          }),
          {
            headers: {
              "content-type": "application/json",
              "cache-control": "no-store",
              "access-control-allow-origin": "*",
            },
          },
        );
      },
    },
  },
});
