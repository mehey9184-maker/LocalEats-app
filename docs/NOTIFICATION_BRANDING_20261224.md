# LocalEats notification identity — isolated candidate

The app icon is the existing LocalEats flame/spoon mark from LocalEatsLogo, not the older portrait artwork or burger icon. Square 192/512 PNGs and a small transparent monochrome 96px system badge support the installed web app and browser notifications. No manifest identity, scope, domain, sign-out, order, payment or permission behavior changes.

Ready alert: "LocalEats · Ready for pickup"; a public shop name and short pay-at-shop guidance, optional shop-owned cover only on compatible clients. Only the approved versioned local Cloudinary account and the existing 400px optimized transform are accepted. Missing image, rejected image or Data Saver falls back to text. The app stores a single device Data Saver boolean in CacheStorage, no server request, and honors browser Save-Data. No customer details, private location, order contents, or payload-supplied navigation URL appear on the lock screen. Existing data-only message type and idempotent notification tag remain.

Older API/SQL still works (generic text). Rich shop context on Ready requires separately verified Merchant/API and SQL draft deployment; not activated. Android/Windows control the system sender name, and Chrome may still be displayed for browser notifications. Install/update the PWA and verify actual minimized/closed-tab alerts on a test phone before claiming native-style attribution. Local mock tests are not physical OS evidence.

Tests: existing Customer worker/identity, plus new branding, unsafe URL, data saver and rejected-image cases; full Customer source suite, types, production-style build. No notification sent, no real order or payment, no production change.
