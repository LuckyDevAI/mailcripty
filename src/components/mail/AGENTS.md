# Mail composition

- Replies start with 30 message rows, including attachment previews; without a preview, leave native textarea height untouched on text updates so manual resizing persists.
- Capture the textarea's inline height once on entering single-attachment preview mode and restore it on exit, so removing a file or adding a second restores rows-based or manual sizing without retaining the fitted height.

- Keep composer previews local, inside the shared message-field border, and resize the text area to its content so the preview follows text without changing the serialized body or encrypted attachment delivery.
- Revoke preview object URLs on file replacement or unmount and render only raster image types; provide download-only links for active formats so local HTML/SVG cannot execute in the app.- Resolve inbound cid: images only from the message's own decrypted raster attachments as data URLs (CSP allows data: only then); size the sandboxed iframe by measuring the same sanitized body in a hidden shadow root, since the opaque-origin frame cannot be read.
