/// <reference lib="webworker" />
// Argon2id (64 MiB) fuori dal thread della pagina: lo sblocco non congela la schermata.
import { argon2id } from "hash-wasm";

type Request = { password: string; salt: Uint8Array; m: number; t: number; p: number };

self.onmessage = async (event: MessageEvent<Request>) => {
  const { password, salt, m, t, p } = event.data;
  try {
    const hash = await argon2id({
      password,
      salt,
      parallelism: p,
      iterations: t,
      memorySize: m,
      hashLength: 32,
      outputType: "binary",
    });
    self.postMessage({ hash });
  } catch {
    self.postMessage({});
  }
};
