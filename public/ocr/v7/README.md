# Local mail OCR

Tesseract.js 7.0.0 and Tesseract.js-core 7.0.0 are served from the application origin. No CDN fallbacks are used. The engine JS files include their WebAssembly binaries.

The compact `4.0.0_best_int` language models are from the official `@tesseract.js-data/*` npm packages at 1.0.0. Their sources and SHA-256 hashes are recorded in `sources.json`. These models are based on the Tesseract tessdata project; see https://github.com/tesseract-ocr/tessdata for the upstream Apache-2.0 license. Engine licenses are included alongside the assets.

Run `bun scripts/sync-ocr-assets.mjs` to reproduce these files. The script rejects changed upstream hashes and refuses an unreviewed engine upgrade.

The app downloads the worker and the selected model files only after enabling image translation and pressing Translate. Language data can be cached in IndexedDB; recognized image content and translations remain transient in memory, are not persisted, and are not sent to a service.
