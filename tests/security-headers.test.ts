import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ONNX_RUNTIME_VERSION, applySecurityHeaders, buildContentSecurityPolicy, isPublicSiteHost } from "../src/lib/security-headers";
import { parseCspReports } from "../src/lib/csp-report";

const csp = (host: string) => buildContentSecurityPolicy({ isDev: false, host });
const directive = (policy: string, name: string) => policy.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("Content Security Policy", () => {
  it("sui siti pubblici non autorizza origini della piattaforma, font o bandiere esterne", () => {
    for (const host of ["mailcripty.com", "www.mailcripty.eu", "mailcripty.app", "mailcripty.lovable.app"]) {
      expect(csp(host)).not.toMatch(/\*\.lovable|gateway\.lovable|fonts\.g|flagcdn/);
      expect(directive(csp(host), "frame-ancestors")).toBe("frame-ancestors 'self'");
    }
  });
  it("mantiene pagamenti, anti-robot, traduttore e immagini delle email", () => {
    const policy = csp("mailcripty.com");
    for (const name of ["script-src", "connect-src", "frame-src"]) {
      expect(directive(policy, name)).toContain("https://*.paddle.com");
      expect(directive(policy, name)).toContain("https://challenges.cloudflare.com");
    }
    expect(directive(policy, "script-src")).toContain("'wasm-unsafe-eval' blob:");
    expect(directive(policy, "connect-src")).toContain("https://huggingface.co");
    expect(directive(policy, "img-src")).toContain("https:");
  });
  it("autorizza il backend configurato", () => {
    expect(directive(csp("mailcripty.com"), "connect-src")).toContain(new URL(import.meta.env["VITE_SUPABASE_URL"] as string).origin);
  });
  it("autorizza lo stile del pagamento ma non i tracciatori", () => {
    const policy = csp("mailcripty.com");
    expect(directive(policy, "style-src")).toContain("https://cdn.paddle.com");
    expect(policy).not.toContain("profitwell");
  });
  it("autorizza del CDN solo il motore di traduzione installato", () => {
    const require = createRequire(import.meta.url);
    const dist = require.resolve("onnxruntime-web");
    const pkg = JSON.parse(readFileSync(`${dist.slice(0, dist.lastIndexOf("/dist/"))}/package.json`, "utf8")) as { version: string };
    expect(ONNX_RUNTIME_VERSION).toBe(pkg.version);
    expect(directive(csp("mailcripty.com"), "script-src")).not.toMatch(/jsdelivr\.net(\s|$)/);
  });
  it("lascia funzionare l'editor solo sulle anteprime e non accetta host simili", () => {
    expect(directive(csp("id-preview--x.lovable.app"), "frame-ancestors")).toContain("https://lovable.dev");
    expect(isPublicSiteHost("mailcripty.com.evil.example")).toBe(false);
  });
  it("isola le risorse e attiva le segnalazioni sul sito pubblico", () => {
    const response = applySecurityHeaders(new Response("", { headers: { "content-type": "text/html" } }), { isDev: false, host: "mailcripty.com" });
    expect(response.headers.get("cross-origin-resource-policy")).toBe("same-origin");
    expect(response.headers.get("reporting-endpoints")).toBe('csp="/api/public/csp-report"');
  });
});

describe("Segnalazioni CSP", () => {
  it("non conserva codici segreti, parametri o indirizzi completi", () => {
    const body = { effectiveDirective: "img-src", blockedURL: "https://track.example/p.gif?u=mario", documentURL: "https://mailcripty.com/sicuro/CODICE?x=1" };
    expect(parseCspReports([{ type: "csp-violation", body }])).toEqual([{ directive: "img-src", blocked: "https://track.example", page: "/sicuro" }]);
    expect(parseCspReports({ "csp-report": { "violated-directive": "script-src 'self'", "blocked-uri": "inline", "document-uri": "https://mailcripty.com/" } }))
      .toEqual([{ directive: "script-src", blocked: "inline", page: "/" }]);
  });
  it("scarta contenuti non validi", () => {
    expect(parseCspReports([null, 3, { type: "altro" }, { "csp-report": { "effective-directive": "x\ny" } }])).toEqual([]);
  });
});
