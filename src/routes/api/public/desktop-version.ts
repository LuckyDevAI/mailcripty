import { createFileRoute } from "@tanstack/react-router";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";
import { DESKTOP_CHECKSUMS, DESKTOP_VERSION } from "@/lib/desktop-checksums";

// Versione corrente del guscio desktop MailCripty.
// Incrementare a ogni nuovo pacchetto pubblicato, ricalcolando
// sha256 (src/lib/desktop-checksums.ts) e firma Ed25519 di ogni pacchetto.
const SITE = "https://mailcripty.lovable.app";


// Chiave pubblica Ed25519 (SPKI, base64) usata dall'app desktop
// per verificare la firma del manifest di aggiornamento.
const UPDATE_PUBLIC_KEY =
  "MCowBQYDK2VwAyEA7tyugearnlerT0RYfx2i+uyRxu2X4jISBPHJKKFUhEk=";

// Firma calcolata su `${version}|${platform}|${sha256}`
const PACKAGES = {
  win32: {
    url: SITE + winAsset.url,
    size: winAsset.size,
    sha256: DESKTOP_CHECKSUMS.win32,
    signature:
      "fZXcem635GnxVKFrZ0BBXBC/CTr0gUiX+n6nDUcmGhf5Ieab46N9hfBnx/hV9ozrn5uB/nJf6eMgAYgUHsSKBg==",
    signatures: ["fZXcem635GnxVKFrZ0BBXBC/CTr0gUiX+n6nDUcmGhf5Ieab46N9hfBnx/hV9ozrn5uB/nJf6eMgAYgUHsSKBg=="],
  },
  darwin: {
    url: SITE + macAsset.url,
    size: macAsset.size,
    sha256: DESKTOP_CHECKSUMS.darwin,
    signature:
      "V0pzCRt4vkoQ+82d50jc3FPfBCaacp7AwQnc3vvfLeaYbFAXXKfQgao277dES7x1m9plkZu149/+aQRx53SqCA==",
    signatures: ["V0pzCRt4vkoQ+82d50jc3FPfBCaacp7AwQnc3vvfLeaYbFAXXKfQgao277dES7x1m9plkZu149/+aQRx53SqCA=="],
  },
  linux: {
    url: SITE + linuxAsset.url,
    size: linuxAsset.size,
    sha256: DESKTOP_CHECKSUMS.linux,
    signature:
      "Q4pWfsF1/aAl9XQlOnu2BRFQWsf7rW1SyjzkIbIUK8cshesIqwY3BblIV5k0hWKylOeQ3puwlOyJqrbaRnFAAw==",
    signatures: ["Q4pWfsF1/aAl9XQlOnu2BRFQWsf7rW1SyjzkIbIUK8cshesIqwY3BblIV5k0hWKylOeQ3puwlOyJqrbaRnFAAw=="],
  },

} as const;

type Pkg = {
  url: string;
  size: number;
  sha256: string;
  /** Firma con la chiave corrente (compatibilità con i client precedenti). */
  signature: string;
  /**
   * Tutte le firme valide dello stesso payload, una per ogni chiave ancora
   * fidata dai client installati. Durante una rotazione va popolata anche con
   * la firma della chiave precedente, così le app già installate riescono
   * comunque a verificare l'aggiornamento.
   */
  signatures: string[];
};

// Link di download brevi: una versione ritirata smette di essere scaricabile entro un'ora.
const SIGNED_URL_SECONDS = 60 * 60;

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
        .createSignedUrl(row.object_path, SIGNED_URL_SECONDS);
      if (!signed?.signedUrl) continue;
      const extra = Array.isArray((row as { signatures?: unknown }).signatures)
        ? ((row as { signatures?: string[] }).signatures ?? [])
        : [];
      packages[row.platform] = {
        url: signed.signedUrl,
        size: Number(row.size_bytes ?? 0),
        sha256: row.sha256,
        signature: row.signature,
        signatures: [...new Set([row.signature, ...extra].filter(Boolean))],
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
            publicKeys: [UPDATE_PUBLIC_KEY],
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
