# Workflows

## App iOS
- The iOS shell loads the published site like Android and is generated/built only on GitHub macOS runners (`.github/workflows/ios.yml`), because no local Xcode exists; native IAP is loaded dynamically from `src/lib/ios-iap.ts` so web/desktop/Android never import it.
