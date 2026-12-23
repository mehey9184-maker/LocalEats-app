# Customer purpose refinement — 23 December 2026

**Goal:** each navigation destination has a distinct role; preserve LocalEats brand and pickup-only authority.

- Home: clear location recovery, consistent actionable pickup count, one-tap Settings.
- Discover: actual available menu items from the existing visible catalogue, local meal search and real categories, 12 initial cards, 320px image variants, no fake freshness, handpicked recommendations, duplicated map or checkout discounts.
- Map: actual shop locations, no broad rider profiles reads or rider realtime connection in pickup-only mode. Radius is not applied without verified location.
- Orders: Tracking and History tabs remain authoritative; remove redundant history button and shortcuts.
- Notifications: present a collected or inactive order as historical; link to History; no changes to order or payment. Do not overlay the mini tracker on focused account, map, menu or history screens.
- Profile: optional delivery address editor only mounts on interaction; saved values preserved, no map loads on profile open. Settings reachable from profile.
- Merchant portal: separate merchant dashboard link only for merchant/shop-owner profile; actual dashboard authentication still required.
- Shop: no placeholder phone, duplicate menu controls, unverified cash-on-delivery claim, or legacy exact-order-count request. Reviews load only when opened, reuse results while mounted, only retry on missing index or explicit request. QR codes resolve exact published shop IDs / LocalEats links; no promo code application.
- Support: existing support form and Facebook links preserved. Service area described as Ivory Park pickup pilot. Actual support message delivery not tested.

## Measured and expected cost impact
Same workspace/build configuration. Previous entry JS: 1,967,367 bytes raw / 516,399 gzip. Candidate: 1,926,856 bytes raw / 507,705 gzip. Reduction: 40,511 raw bytes (2.06%), 8,694 gzip bytes (1.68%). Discover itself is lazy loaded. These are build sizes, not measured app-wide load-time percentages.

Shop menu opens without review read or obsolete legacy order-count read; reviews are fetched only on Reviews. Pickup map opens without rider profile query or wildcard realtime subscription and future rider-change refreshes. Profile opens without optional address/map assets. Identical GPS coordinates do not restart catalogue fetch. No new database endpoints or scheduled requests; existing catalogue cache and authorized pickup gates unchanged.

## Verification
TypeScript clean, full build passed, 330 local test assertions passed (includes 7 local-only prior signup preview cases; 323 tracked after this change). Cloudflare fictional component rehearsal https://44a15ea3.localeats-ui-stress-preview.pages.dev/ demonstrated Discover search/category, sample menu navigation, collected notification and settings separation without live API access. Actual device Android push, real shop checkout/collection and support delivery remain separate unverified acceptance gates.
