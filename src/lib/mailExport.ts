/**
 * Portabilità dei dati: esportazione dei messaggi decifrati in formato standard .eml
 * e backup della coppia di chiavi. Tutto avviene nel browser: nulla passa dal server.
 */

export type EmlMessage = {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  date: string;
  encrypted: boolean;
};

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array): number => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = crcTable[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Archivio ZIP senza compressione (metodo "store"): nessuna dipendenza esterna. */
export function createZip(files: { name: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  const u16 = (v: number) => new Uint8Array([v & 0xff, (v >> 8) & 0xff]);
  const u32 = (v: number) =>
    new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]);
  const concat = (parts: Uint8Array[]) => {
    const total = parts.reduce((n, p) => n + p.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return out;
  };

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const crc = crc32(data);

    const local = concat([
      u32(0x04034b50),
      u16(20),
      u16(0x0800), // nomi in UTF-8
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(nameBytes.length),
      u16(0),
      nameBytes,
      data,
    ]);
    chunks.push(local);

    central.push(
      concat([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0x0800),
        u16(0),
        u16(0),
        u16(0),
        u32(crc),
        u32(data.length),
        u32(data.length),
        u16(nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        nameBytes,
      ]),
    );
    offset += local.length;
  }

  const centralBytes = concat(central);
  const end = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(centralBytes.length),
    u32(offset),
    u16(0),
  ]);

  return new Blob([concat(chunks), centralBytes, end], { type: "application/zip" });
}

const encodeHeader = (value: string): string =>
  // eslint-disable-next-line no-control-regex
  /^[\x00-\x7F]*$/.test(value)
    ? value
    : `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(value)))}?=`;

/** Costruisce un file .eml conforme a RFC 5322, leggibile da Thunderbird, Outlook e Apple Mail. */
export function buildEml(message: EmlMessage): string {
  const bodyBytes = new TextEncoder().encode(message.body);
  let base64 = "";
  let binary = "";
  for (let i = 0; i < bodyBytes.length; i += 1) binary += String.fromCharCode(bodyBytes[i]!);
  base64 = btoa(binary);
  const wrapped = base64.match(/.{1,76}/g)?.join("\r\n") ?? base64;

  return [
    `Message-ID: <${message.id}@mailcripty.com>`,
    `Date: ${new Date(message.date).toUTCString()}`,
    `From: ${encodeHeader(message.from)}`,
    `To: ${encodeHeader(message.to)}`,
    `Subject: ${encodeHeader(message.subject || "(senza oggetto)")}`,
    `X-Mailcripty-Encrypted: ${message.encrypted ? "yes" : "no"}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapped,
    "",
  ].join("\r\n");
}

const safeName = (value: string) => value.replace(/[^a-zA-Z0-9-_]+/g, "-").slice(0, 60);

export function buildMailboxArchive(messages: EmlMessage[], keyBackup?: string): Blob {
  const files = messages.map((m, index) => ({
    name: `messaggi/${String(index + 1).padStart(4, "0")}-${safeName(m.subject || "senza-oggetto")}.eml`,
    content: buildEml(m),
  }));

  files.push({
    name: "LEGGIMI.txt",
    content: [
      "Esportazione MAILCRIPTY",
      `Data: ${new Date().toISOString()}`,
      `Messaggi esportati: ${messages.length}`,
      "",
      "I file .eml sono in formato standard: puoi importarli in Thunderbird, Outlook,",
      "Apple Mail o qualsiasi altro programma di posta, anche senza MAILCRIPTY.",
      "",
      keyBackup
        ? "chiavi.json contiene la tua chiave pubblica e la chiave privata ancora cifrata"
        : "Nessun backup delle chiavi incluso in questo archivio.",
      keyBackup
        ? "con la tua Master Password: senza quella password nessuno può usarla, nemmeno noi."
        : "",
    ].join("\n"),
  });

  if (keyBackup) files.push({ name: "chiavi.json", content: keyBackup });

  return createZip(files);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
