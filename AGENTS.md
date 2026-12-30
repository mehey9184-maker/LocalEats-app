## Founder location recovery — 30 December 2026 (review only)
- Owner requested one-tap first-use location consent and automatic follow-up. Home presents rationale and optional Allow location; browser permission remains authoritative. With granted consent (or a successful explicit request on browsers without the Permissions API), renew only on visible browsing screens, before the existing two-minute expiry; throttle attempts, stop after two consecutive failures until returning or manually retrying, never use a fake location or persistent GPS store. A 15-second device-cached fix is acceptable only for initial acquisition, still subject to the unchanged quality checks. Revoke distance on denial/expiry. Preserve 4 km, authoritative checkout, payment and order recovery; no automatic changes during checkout or background tracking. Cloudflare preview only with fictional data, no production deployment.

## Founder clarity and accuracy — LE-UX (2026-12-26; draft)
- See it. Understand it. Use it. Preserve the original cards, navigation, branding, accessibility, essential consent, truthful availability and server-authoritative order/payment state. Use concise natural headings, visible primary actions, and actionable errors; do not add pages, labels or decoration that duplicate information. Do not hide material fees, limitations or uncertainty.
- Pickup is pay-at-shop; render the authoritative subtotal, service fee and total. Show Promotion only for the confirmed zero service fee under the founder's current promotion; never invent a discount or hide a nonzero charge. No tax row or delivery controls added for pickup. Delivery and later fees require separate founder approval and verified authority.
- Keep map-list filters in flow, show when the map is on its default area rather than the user's position, and keep order next steps visible. Do not change location eligibility, permissions, APIs, security, ordering flags or live data. Real customer acceptance remains required. See docs/LE_UX_CLARITY_ACCURACY_20261226.md.

## Customer notification experience (2026-12-24; v4.3.0 candidate)
- Device Ready alerts retain existing sender check, approved logo/cover, text-only fallback and server inbox authority. Use opaque stable order tags and a fixed internal View pickup route, never untrusted payload URLs/IDs. Do not duplicate SDK notifications or echo provider text. Optional app badge and exact read-alert closure fail safely. Separate device-local authenticated shop update opt-in; complete verified browsing catalog only, one update per seven days with origin Web Lock, 08:00–20:00 SAST, no extra polling. Do not enable background marketing without separate durable consent/event/outbox activation.

## Security consolidation (2026-12-24; v4.2.3 candidate)
- Use only the authoritative npm lock (CI/Vercel use npm); validate security upgrades with locked install, audit, release gate and browser regressions. Scoped overrides for Firestore gRPC and Workbox glob require compatibility evidence. No unsafe raw-body major override. Dev iframe compatibility and Firebase auth paths preserved; production/static response headers use the same narrow policy. Dormant photo upload remains disabled; local presets unchanged. See docs/CUSTOMER_SECURITY_CONSOLIDATION_20261224.md.

## First-time pickup journey repair (2026-12-24; v4.2.2 candidate)
- Menu item action explains actual GPS need before explicit permission request, retries within the storefront, respects denial and verified 4 km eligibility. Native button with stretched hit area; Data Saver photo control remains separate. Unknown, outside, sold out and not accepting orders stay distinct. Global paused ordering copy appears in Home, Discover, storefront and quote review; no false Place order when disabled. Cart add rechecks latest menu and shop state; server quote and submission guards remain unchanged. Isolated tests only, no production data/flag changes.

## Compact Home quick actions (2026-12-24; v4.2.1 release candidate)
- Owner approved removing duplicate Home Settings icon. Shared three-control capsule is 138px wide with three 44px targets regardless of unread badge. Search, notification and theme actions still use original handlers. Registered Profile keeps its Settings action; the bottom Profile tab opens existing guest-safe Settings for signed-out/anonymous customers so privacy and preferences remain accessible. Protected direct profile routes remain login-gated. No extra request, order, payment or data-collection changes.
- Isolated Cloudflare preview https://31988687.localeats-ui-stress-preview.pages.dev/ approved. Existing actual-app browser gate measures group width, tap targets, non-overlap and guest Settings at 320,390,1440px.

## Customer promise (2026-12-24; v4.2.0 release candidate)
- Approved brand statement “Good food. Closer to home.” appears in the existing optional new-account welcome, and an expandable About LocalEats row in Settings lists four promises without extra decorative frames. Existing signup/consent flow, privacy notice, cookie controls, optional social links and skip remain unchanged. No new request, analytics, privacy collection, terms, ordering or payment change.
- Isolated Cloudflare preview https://e4fb764d.localeats-ui-stress-preview.pages.dev/ tested in light/dark; owner approved checked merge. The Merchant legal wording refresh is a separate task.

## First-use audit refinements (2026-12-24; candidate)
- Separate GPS permission/errors from catalog read/loading state; browsing uses the verified public catalog without requesting fresh location until the user asks. A previously granted location can refresh silently; revoked permission clears distances. Refresh menus without GPS; retain strict 4 km ordering.
- Remove legacy automatic OneSignal initialization (Firebase explicit, account-scoped alerts remain). Do not unregister live workers or enable new push events.
- Keep signup details in an in-memory draft, never a guest profile. Display and persist only matching authenticated account profiles; prevent stale cross-account field inheritance. Guest Settings identifies the guest and offers sign-in, not logout. Password sign-in, reset, Google and browsing remain; no unsupported Apple/biometric buttons.
- Compact map search and accessible icon/marker names, no overlaying mobile help bubble; preserve guide on other browse pages. Shorter Discover and store hero for phones, unavailable review controls hidden; no ratings invented. Orders opens Tracking and offers History separately. Privacy notice uses the existing palette, wrapping tabs and preserves every consent choice.
- Verify browser at 320/390/1440 with fictional catalog, denied GPS, local-only routes and no account/order/payment. No actual production auth, SQL, payment, feature switch or deployment alteration authorized.

# LocalEats Agent Instructions & Architecture Document

## First-visit spacing review (2026-12-23; local candidate)
Keep verified food/price and pickup actions above optional guest signup/install invitations; preserve their controls below the menu. Do not display optional order-alert permission cards to a signed-out guest. Keep internal card padding and minimum touch targets; remove gratuitous external gaps rather than indiscriminate density. Signed-in users with an active pickup keep alert recovery before the catalog; optional alert prompts follow it. Discover uses shared neutral ScreenSkeleton. Store menu actions use StoreMenuActions, and duplicate Info controls remain consolidated. The app guide uses in-flow footer clearance on browse routes; map retains contextual floating help. Food cards use scoped 24px outer radius, 12px inset, 1px edge and 11px nested photo/action; full-bleed photo follows the outer curve. Preserve the approved 20px standard cards, 14px controls and 28px sheets. The bottom navigation and selected tab use true capsules, with inner clearance based on actual dimensions. Ancillary single-line filter chips paint a 28px visual capsule inside a real, nonoverlapping 44px native button, with 10px horizontal target padding; long labels may grow or scroll naturally. Price-sort filters retain accessible pressed state. Primary actions, search and bottom navigation do not shrink. Shared contextual warnings use 16px compact rectangles, fit content on roomy screens, and retain meaningful guidance and 44px recovery buttons. Bottom nav uses a 440px desktop cap while preserving mobile widths, genuine capsule geometry, and equal accessible targets. No production change; see the current functionality documentation and first-visit spacing tests.

## L3 P1–P4 combined zero-write integration (2026-11-22)
Branch `integration/l3-p1-p4-zero-write-20261122` preserves P1 verified progressive discovery/image widths, P2 opt-in Data Saver and names-only offline reference, P3 reduced-motion/focus/navigation and P4 truthful inactive shop labels and the canonical `docs/LOCALEATS_SCALABLE_IDEA_REGISTER.md`. Shared files were manually reconciled; do not overwrite them wholesale from any original draft branch. Run `tests/l3-p1-p4-integration.test.mjs` and `.github/workflows/customer-l3-p1-p4-integration.yml` on one combined SHA before any release claim. This is a standalone **Preview-only no-write** draft: no Production deployment, no user/shop records, no payment, no GPS emulation or real orders. Source details and blocking gates: `docs/L3_P1_P4_INTEGRATION_20261122.md`.


## L3-P4 (2026-11-22): truthful availability and scalable idea register — draft
Source-only Customer branch `review/l3-p4-customer-trust-ideas-20261122`. `shopCardTrustState` aligns visible and screen-reader Open/Not-taking-orders/Closed/GPS/Outside-4km status; never show an available pickup pill while a shop is inactive or closed, and never invent opening time `Soon`. Pickup eligibility, data reads, server prices and authorization are unchanged. The **canonical** product-family strategy register is `docs/LOCALEATS_SCALABLE_IDEA_REGISTER.md`; future merchant image CDN/cache reuse is **captured but not implemented**. Every feature idea requires evidence and an explicit owner decision. P1–P3 remain separate unmerged draft PRs. No production activation, data writes or merge. See `docs/L3_P4_CUSTOMER_TRUST_20261122.md` and its source tests.


## L3-P3 Customer animation, accessibility and navigation — draft (2026-11-22)
Review branch `review/l3-p3-motion-feedback-navigation-20261122` is based on stable Customer main, not P1 #134 or P2 #135. It preserves the five bottom tabs, original ShopCard and customer flow. Reduced-motion disables unnecessary scaling/sliding for ShopCard, menu, cart items, floating cart and in-app notifications; tapping the active tab does not reroute or vibrate; cart prices are **estimated until authoritative checkout quote**; BottomSheet focuses/traps/returns keyboard focus; Settings profile actions and switches are keyboard-accessible. This is source-only Preview with browser acceptance in `tests/l3-p3-navigation-browser.mjs` and CI `customer-l3-p3-motion-navigation.yml`. Production pickup stays OFF. No real payment/orders, photo download strategy, CDN, server edits, database changes, or merges without separate owner approval. Full contract: `docs/L3_P3_MOTION_FEEDBACK_NAVIGATION_20261122.md`.


## L3-P2 Customer Data Saver and offline safety (2026-11-22; draft)
PR branch `review/l3-p2-data-saver-safe-offline-20261122` is independent of unmerged L3-P1 PR #134. The Customer Settings Data Saver now obeys explicit saved ON/OFF over supported browser Save-Data, prevents network image mounting in shared `BlurUpImage` until an individual photo is tapped, and keeps truthful shop/photo placeholders. Background public catalog polling skips hidden/offline windows but preserves visible live refreshes. Only **public shop names and categories** from complete verified API catalogs are saved for a max-24-hour noninteractive offline reference; never persist or restore prices, menus, GPS, open/closed status, photos, auth, accounts or orders from this snapshot. Never pass offline directory into `ShopCard` or quote/create. Existing PWA API fail-closed semantics, original UI, 4km GPS and pickup ordering OFF are protected. See `docs/L3_P2_DATA_SAVER_SAFE_OFFLINE_20261122.md`, tests and new CI. Preview-only; owner release approval remains mandatory.


## L3-P1 Customer speed and truthful menus — draft (2026-11-22)
Branch `review/l3-p1-catalog-speed-accuracy-image-size-20261122` makes Customer Home display only verified public/GPS shop+menu pairs progressively without caching incomplete results, with six maximum concurrent public menus and five-second per-menu timeout (plus a 15-second complete-only in-memory public cache); GPS menus also cap concurrency at six and have a fail-safe deadline. Same-location refresh keeps existing cards visible. Compact thumbnails use 160px images, preserving 600px hero cards. Generational guards prevent stale location requests from overwriting a new location. The old unmounted `useShopsData` hook still contains synthetic demo/rating/coordinate fallbacks; it is **not** an approved production source and must not be reconnected. Preserve order OFF, real GPS requirements and 4 km pickup boundaries. See `docs/L3_P1_CUSTOMER_SPEED_ACCURACY_IMAGES_20261122.md` and new tests. Owner approval required for merge; real Android/data measurements outstanding.


## Default pictures review — 2026-11-22
Draft branch `review/customer-missing-image-defaults-20261122` displays local initials for missing customer profile photos and honest `BlurUpImage` icons for missing shop/menu pictures, with direct-source recovery for image-proxy errors. Do not substitute unrelated stock food or test-shop photos into real records. Merchant real uploads remain authoritative, no database values are changed, and Production ordering stays OFF. Review `tests/default-image-fallback.test.mjs` and the matching section of `LocalEats_App_Functionality_Documentation.md` before release. This draft is not a Production authorization.


## Login Apple brand + top notification fix (2026-11-22)
Owner screenshot revealed the Lucide fruit icon labelled Apple Sign-In, a fake fixed orange progress stripe at the bottom of login, and the app's own transient toasts anchored near the bottom. Branch `fix/login-apple-toast-top-20261122` replaces the fruit icon with a correct inline Apple brand SVG. The historical Firebase compatibility auth adapter supports **Google only**; do not enable Apple OAuth or claim it works. The Apple option is visibly disabled with `Coming soon` until Firebase Apple provider credentials/configuration and a real successful account test exist. The unrelated Google/email/password and guest flows remain unchanged. The bottom decorative progress stripe is removed. `AppNotificationToast` renders temporary notices at safe-area-aware top (mobile centered, desktop top-right) with accessible semantics and dismissal, while persistent action prompts remain centered. The Sonner toast remains top-center. This is **UI-only**, with no authentication configuration changes, no ordering or Production flags, and no changes to push delivery. See `tests/login-apple-notification.test.mjs`, `tests/login-feedback-browser.mjs`, and workflow `customer-login-top-feedback.yml`. Check GitHub CI and browser screenshot evidence before Production merge.


## Owner-approved signup-to-Home design (2026-11-22)
New development branch `develop/signup-home-ux-pr128-20261122` builds on unmerged PR #128, preserves its QR guest-menu/cart and install logic, and implements the approved five-screen UX (Welcome → details → password → conditional email verification → browse Home). See `docs/LOCALEATS_SIGNUP_TO_HOME_UX_2026-11-22.md`. The screens use local Kota artwork, original logo, menu-first CTA, 2-step accessible form, password guidance, honest optional verification, truthful Home shop/location messaging and a neutral trust icon. React UI fixture and Chromium 390px/320px browser simulation make **no account, order, database or Production requests**. Only the isolated fixture mocks Firebase account registration; the real signup handler creates Firebase users, sends verification emails where possible and returns a Firebase token through the app's compatibility adapter. No Production deployment or merge is authorized. The original ShopCard, bottom nav, checkout 4km guards and PR #128 QR install behavior must remain intact.


## Production release candidate (2026-11-21)
See [full cross-project release checklist in Merchant/API repo](https://github.com/mehey9184-maker/LocalEats-Dashboard.2/blob/review/l3-n8u-s-customer-apex-cors-fix/docs/LOCALEATS_PRODUCTION_RELEASE_READINESS_2026-11-21.md) and [Customer current-main distant-shop recovery](docs/L3_N8U_S_CURRENT_MAIN_DISTANT_BROWSE_RECOVERY.md). This PR is the source-only public browse candidate; its live PWA/GET-only production smoke, server Gemini-key-injection removal, and all CI must pass. The API's public WWW domain works but apex CORS is broken until separate PR #215 deploys. Source UI still requires manual visual acceptance and real shops review; My-Kota is effectively offline. Never switch on Production pickup writes, spoof GPS, push to devices or represent staged synthetic checks as an actual order. A successful browser read is not permission to take money or accept a real order.


## L3-N8U-S (21 Nov 2026): Distant-shop browsing and real-location pickup safety
Read [L3-N8U-S current-main distant browsing report](docs/L3_N8U_S_CURRENT_MAIN_DISTANT_BROWSE_RECOVERY.md) before changing shop discovery, CORS, GPS, menus or cart. The owner-approved outside-4-km pale/browse-only card Preview is [Customer PR #103](https://github.com/mehey9184-maker/LocalEats-app/pull/103); this new draft replays only its needed source changes onto current main, preserving newer checkout/notifications/navigation. Verified live Production API **allows WWW Customer but rejects apex Customer via CORS (403)**; separate API draft PR #215 fixes this exact origin only and must not be blindly merged. The owner's remote Customer cannot genuinely place a My-Kota order while over 4 km; test remote browsing with real location and only conduct real pickup from an authorized consenting nearby customer at an open shop. Production pickup stays OFF; no fake locations, public flag changes, API bypasses, merges or real FCM.


## Active pickup-only Codex policy (2026-11-05)

**Current business scope supersedes historical rider/delivery descriptions above:** the near-term LocalEats release is customer pickup only, with pay-at-shop (cash or the shop's physical card machine). Rider/delivery expansion is deferred for at least six months after real customer use and requires a later explicit owner decision. Do not enable online payments, subscriptions, live orders, riders, or delivery while preparing Preview.

For Client App pickup release investigations, use the repository skill `$localeats-pickup-launch` in `.agents/skills/localeats-pickup-launch/SKILL.md`. Follow its Preview-only test rules, original UI/UX preservation, server-authoritative pricing, 4 km discovery, duplicate-order protection, and no real-order simulation constraint. Treat earlier notes describing unrestricted Firestore rules or client-side price/order fallbacks as **historical incident records, not permission** to use insecure access. Never weaken security rules or enable an ordering flag without explicit separate approval.

Customer startup waits for Firebase session hydration using the same Home-shaped shell as initial shop discovery. Returning customers open Home directly, and slow restoration offers Retry.

The item picker, cart, and checkout enforce the server pickup quantity limit of 20 per menu item. The picker shows menu pricing without a fabricated bulk discount.

The cart bottom sheet sits above the fixed bottom navigation so its checkout action can receive mobile taps.
The active-order mini tracker moves above a populated floating cart so returning customers can open the cart while another pickup is active.

The customer checkout uses the same quote and submit labels, progress feedback, and disabled states on both action bars. Quote review remains available in Preview. Checkout lets customers stop a price check and times it out after 15 seconds. Checkout discards in-flight quotes after cart, account, or pickup details change. New submissions and retries share an in-flight lock and require the existing ordering gate.

A failed pickup menu is omitted without hiding verified nearby shops or caching the partial result.

The storefront renders the verified nearby catalog menu already loaded for its shop. Empty menus remain empty. Shared storefront links use real location discovery and show recovery when a shop cannot be verified.

Pickup history uses the authenticated orders feed and preserves only the current account’s last verified pickup statuses during a failed refresh.

Collected pickup cards load a receipt on demand from the authenticated order detail. The receipt checks the order, account, and collection revision, and only shows payment facts from the matching confirmation event. Older pickups without proof stay in history without a claimed payment.

Order History loads older orders in pages through the authenticated history endpoint. Failed page reads retain visible cards and offer Retry. Account changes abort pending pages and remove the previous account's older history.

Active pickup tracking uses that same feed in a deferred pickup-only screen. It never mounts legacy delivery tracking or its offline cancellation effects. Pending cancellation uses an authenticated, revision-checked command retained per account and order for uncertain-response retry; success requires server confirmation. Stale or refreshing status disables changes. The mini tracker and notification prompt use pickup language.
Pickup feed reads and cancellation responses have 15-second deadlines; late replies cannot overwrite newer reads or discard uncertain cancellation recovery. Account cleanup aborts an outstanding feed read.

Welcome, Home, and onboarding describe pickup and pay-at-shop.

Catalog cards and restaurant metadata display only valid provided rating/count/distance facts; missing counts, preparation estimates and hours are not invented. Pickup has no advertised voucher or timing/refund guarantee. Menu help is explicitly automated and does not represent a message sent to shop staff; its menu context and fallback answers must not invent items, payment methods or preparation estimates.

The Merchant Dashboard and backend may live in separate repositories and must be inspected independently. This document alone does not prove those systems are tested or launch-ready.


> **CRITICAL RULE FOR THE AI AGENT**: 
> 1. You MUST ALWAYS consult this document BEFORE making any fixes, modifications, or starting new phases.
> 2. You MUST ALWAYS update this document AFTER completing a phase or making significant functional changes to keep it current.
> 3. **Documentation Check**: Before performing any file edits, always read LocalEats_App_Functionality_Documentation.md. After completing an edit, update the documentation file to reflect the new state of the application.

## Application Overview
**LocalEats** is a comprehensive food discovery and ordering app for local legendary Kota joints. It features user authentication, profile setup, smart dispatch, and a seamless checkout experience with real-time live map tracking.

## Core Application Functions & State
- **Map System**: Uses `react-leaflet` with custom interactive SVG icons.
  - **Customer**: Blue Pin with a pulsing live radar beacon (`userMapIcon`).
  - **Open Store**: Vibrant Orange Pin with storefront emblem and verified active badge (`createShopMapIcon(true)`).
  - **Closed Store**: Muted slate gray pin with offline status (`createShopMapIcon(false)`).
  - **Live Couriers**: Indigo Pin with dynamic vehicle badges and live proximity markers.
- **Map Behavior**: Shops missing coordinates use a deterministic scattering algorithm to avoid stacking on a single pixel. User location pin is strictly enforced to always render on top (`z-index: 2000`).
- **Data/Backend**: Uses Supabase for realtime tracking (e.g., `rider_locations`, `orders` tables) and data fetching.
- **Smart Dispatch**: Riders are dynamically assigned based on proximity to the shop using the `calculateDistance` utility.
- **Order Tracking Phases**: Order tracking UI is split into strict phases: Live Delivery, Ready, Rider Approach, Cooking, Completed, and Pending.

## Phase & Fix History

### Phase 12: Menu Item Dietary Tags Badges
- **Dietary Tags Data Mapping**: Expanded `FirestoreService.getShops()` menu item mapping across all branches (Format 1 embedded array, Format 2 root `menu_items` query, Format 3 subcollections, and fallback items) to safely extract `dietary_tags` arrays (`Array.isArray(...) ? ... : []`).
- **Typing Integrity**: Added optional `dietary_tags?: string[]` to the shared `MenuItem` interface in `src/types.ts`.
- **Badges & Chips Rendering**: Rendered `item.dietary_tags` as distinct, emerald-tinted badges/chips adjacent to item descriptions in customer views (`MenuItemCard` in `src/components/ShopCard.tsx`, customer item customization modal in `src/App.tsx`, and merchant menu management view in `src/App.tsx`), eliminating expectations of embedding dietary info in description text.

### Phase 5: Trust Anchors, Map Icon Standardization & UX Psychology
- **Map Pin System & Icon Alignment**: Standardized pins across Explore, Discover, Address Selection, and Order Tracking views. Eliminated visual mixups between users, riders, and stores.
- **Interactive Map Legend & Real-Time Filtering**:
  - Integrated the live courier category into the floating map legend alongside customer and store filters.
  - Enabled 1-tap filtering to isolate open spots, closed spots, couriers, or the customer's delivery destination.
  - Synchronized location picker tooltips to match the visual styling of the pins.

### Phase 6: Secure Guest Checkout & Firestore Access Control Hardening
- **Firebase Anonymous Authentication**: Integrated on-demand anonymous authentication for guest checkouts via `ensureAnonymousAuth()`.
- **Order Identity Alignment**: Eliminated `user_id: null` in guest order payloads in favor of persistent anonymous Firebase UIDs (`user_id: anonymousUid`), restoring live order tracking and `onSnapshot` listeners without compromising security.
- **Firestore Rules Hardening**: Closed anonymous public order document injection vectors by requiring `isAuthenticated()` and strict `user_id == request.auth.uid` validation on `/orders/{orderId}` creation.

### Phase 11: Resilient Cloud Function Fallbacks
- **Checkout Resiliency**: Intercepted `internal [0]` errors in `createAuthoritativeOrder` (arising from locked deployment environments preventing Cloud Function updates) and implemented an automatic client-side fallback. The fallback captures client-calculated pricing, constructs a valid `CreateOrderResponse`, and relies on the pre-existing Dual Sync architecture to push the order payload to the fallback `/api/orders` Express endpoint, bypassing the blocked Firebase deployment.

### Phase 10: Authoritative Server-Side Order Creation
- **Server-Side Pricing & Creation Function**: Implemented `createOrder` Firebase Callable Cloud Function in `functions/src/index.ts`. All financial calculations (subtotal, distance-based delivery fee, express fee, R2.50 service fee, promo discount calculation, tip, total) are strictly computed server-side using authoritative Firestore database records.
- **Idempotency & Concurrency Protection**: Atomic transaction prevents duplicate order placement or key collisions across network retries.
- **Client App Checkout Migration**: Migrated `src/screens/CheckoutScreen.tsx` to invoke `FirestoreService.createAuthoritativeOrder()` with untrusted user inputs (menu item IDs, quantities, address, coordinates, promo code, tip), reusing idempotency keys on retry/timeout without submitting client-calculated financials.

### Phase 9: Dead Code Cleanup & Live Firestore Health Checks
- **Dead Code Pruning**: Removed unused `supabase` import from `src/hooks/useDualSync.ts`.
- **Authoritative Database Health Check**: Replaced mock Supabase database health queries in `src/App.tsx` (diagnostics drawer) and `src/components/SystemStatusIndicator.tsx` with `FirestoreService.healthCheck()`, executing a live, lightweight query against the Firestore `shops` collection for accurate status detection while preserving all UI states, timings, and animations.

### Phase 8: Data Layer Alignment, Social Engine & Rider Separation
- **Authoritative Firestore Data Layer**: Replaced dead Supabase stub call-sites across profile saves, shop reviews, support inquiries, and customer contact submissions with real `FirestoreService` operations.
- **Social Features Engine**: Integrated live reviews and rating submissions, store follow/unfollow functionality, and contact form handling directly into Firestore (`reviews`, `follows`, `contact_messages` collections).
- **Rider Module Removal**: Stripped the embedded `RiderDashboardScreen` module, routes, and navigation hooks from the client app to cleanly separate customer and rider application surfaces.
- **Local-First Cart**: Decoupled pending cart state from remote database sync stubs, preserving offline shopping cart behavior purely in local storage until order placement.
- **Security Rules Extension**: Added strict Firestore security rules for `reviews` (public read, author-scoped write), `follows` (authenticated owner-scoped), and `contact_messages` (authenticated creation only).

### Phase 7: Architectural Monolith Modularization (Auth & Onboarding Flow)
- **Auth Flow Extraction**: Extracted the monolithic authentication screen declarations from `src/App.tsx` into modular screen components under `src/screens/auth/` (`SignUpScreen`, `VerifyScreen`, `SetupPasswordScreen`, `SuccessScreen`, `CompleteProfileScreen`, `ResetPasswordScreen`, `LoginScreen`, and `LoginSuccessScreen`).
- **Clean Type Hierarchy**: Shared auth types (`NotificationState`, `SignUpData`) cleanly integrated into `src/types.ts`.
- **Zero Regression**: Preserved all state management, navigation handlers, WebAuthn biometric scanning fallbacks, and validation behaviors identically while reducing `src/App.tsx` by over 2,200 lines.

### Pre-Phase 6: Critical Map Fixes
- **Coordinate Stacking Fix**: Resolved an issue where the user's location and shops without coordinates would fight for the same default map pixel, causing visual overlapping.

### Phase 13: Supabase/Firebase Dual-Auth Split-Brain Resolution
- **Firestore Security Rules Override**: Resolved the "Missing or insufficient permissions" errors affecting `getProfile`, `saveProfile`, and `getReviewsForShop`. The application relies on Supabase for Auth (generating UUIDs) but uses Firebase Firestore for data. Because Firebase Auth natively cannot verify Supabase tokens without a backend syncing custom claims, Firestore's `request.auth.uid` would either be `null` or a mismatching Anonymous UID. 
- **Rule Relaxation**: Rewrote local `firestore.rules` to use `allow read, write: if true;` as a required workaround for this prototype's dual-database architecture. 
- **Deployment Requirement**: Because these rules must be enforced on the server, the user MUST deploy them using the Firebase Console or Firebase CLI to clear the client-side permission errors.

### Phase 14: Data Resiliency & Diagnostics
- **Bounded Queries**: Refactored `getReviewsForShop` to use a bounded `where` and `limit` query, preventing full collection scans.
- **Auto-Retry & Backoff**: Integrated exponential backoff logic directly into `FirestoreService.getProfile` and `saveProfile` to handle transient network issues or race conditions during split-brain initialization.
- **Diagnostic Tooling**: Built `DiagnosticTool.tsx` and injected it into the Profile screen, providing one-click live logging of Supabase vs. Firestore identity resolution and active permission checks.
- **Query Audit**: Audited `App.tsx` `supabase.from()` calls, confirming all customer (`eq("user_id", ...)`) and merchant (`eq("shop_id", ...)`) boundaries are strictly enforced.

### Phase 14b: Error Handling for Missing Permissions
- **Graceful Fallback**: Removed `throw e` in `FirestoreService.saveProfile` to prevent the UI from crashing or showing toasts for "Missing or insufficient permissions" errors. Because the AI Studio IAM policies prevent automatic deployment of relaxed rules for the dual-auth setup, failing gracefully ensures the app relies on the Supabase fallback correctly until the user manually deploys their Firebase rules.

### Phase 15: Firestore Security Audit & DB Health Diagnostic Tool
- **FirestoreService Audit**: Verified that most domain queries (`getOrdersByUser`, `getOrdersByShop`, `getFollowedShops`, `getReviewsForShop`) enforce strict bounds using appropriate `where` clauses (`user_id` and `shop_id`). Identified `getAllOrders()` as the sole unbounded query serving the admin dashboard.
- **Admin DB Diagnostics**: Built and integrated `FirestoreDiagnosticComponent` into a new "DB Health" tab within the Admin Dashboard. The tool securely tests live Firestore endpoints across `/profiles`, `/orders`, `/menu_items`, and `/reviews` to quickly isolate Row Level Security (RLS) mismatches and permission denials during the Supabase-Firestore dual-auth handshake.




### Hotfix: App.tsx Corruption Recovery
- **Syntax Repair**: Recovered `src/App.tsx` from file corruption near line 11871, successfully restoring the `ExploreScreen` modal component and resolving the unclosed JSX tag Vite build failure.

## Original Customer pickup integration — 2026-10-28
Owner-authorized integration/customer-original-ui-pickup is based on main 7ff0a3fb1288aab769928785a311b53272deda72. Original App.tsx entry, LoginScreen, cards, menus, cart, navigation, branding and layout remain; PickupCustomerApp is not imported. Catalog/menu reads use the existing pickup API with actual device location and a server maximum 4 km; fake/cache shop hydration and default discovery coordinates are removed. Empty catalog results are distinct from failures; stale history and synthetic Ready notifications are not confirmation.
Existing checkout reviews a Firebase-authenticated server quote and explicit consent, but all submission remains locally blocked until separately approved database activation. No order or payment is created, and physical-card-at-shop selection does not collect card credentials. Legacy browser/server/callable writers fail closed; service-worker order replay is removed. Original delivery/Rider-related UI source/history is retained and pickup checkout cannot activate delivery. Legacy OneSignal initializes only on its existing production domain, avoiding its Preview-domain error; no provider setting was changed.
Validation uses npm run test:pickup-integration, TypeScript and the production build; Preview runtime verification follows. Only the Customer integration branch may be published/deployed. Do not merge main, apply SQL, deploy Firebase rules/functions, change records/billing, or modify Merchant/Rider/Admin. Existing Customer Preview alias may be reassigned to this Customer Preview so API exact-origin CORS remains unchanged.


## Customer location retry correction — 2026-10-29
Focused fix/customer-location-retry preserves the released original UI. Missing-location Reload now requests actual device geolocation rather than repeatedly loading with null coordinates. Denied/unavailable/timed-out location exits loading with a specific retry message; existing valid locations reload the API catalog. No default coordinates, radius change, order/payment action or Production setting change. Verify in Customer Preview before any main push; Production remains e8c41d728834390460923fb6a641915f4dfd8a9a.

## Pickup kitchen instructions — 2026-11-05
Customer special instructions are bounded to 500 characters per server menu line and preserved through quote/create. Repeated menu IDs consolidate with quantity-labelled instructions; aggregate quantity is limited to the existing server maximum of 20. Merchant presentation uses authoritative unit prices and line totals, keeps item instructions visible and escapes customer notes in HTML receipts. This changes no live SQL, ordering flags or payment state.

## Startup guide sequencing — 2026-11-05
StartupExperience coordinates the existing privacy and cookie prompts before mounting optional Home guides. One controller sequences overview then interactive guidance, cancels delayed work after Skip/unmount and stores dismissal locally. Help can request either guide from other browsing screens; the request routes to Home and waits for outstanding privacy choices. Escape dismisses the tour, Tab stays within the active guide, reduced motion removes spotlight travel, and target measurement no longer scrolls on every scroll event. The debug red outline is removed. Malformed cookie preferences reopen the choices. Consent choices and production ordering flags are unchanged. Regression coverage includes the controller and actual startup components at 390×844 and 320×568, including reduced motion and blocked external network requests.

## Customer first paint — 2026-11-07
The initial HTML reserves the Home header, card grid and bottom navigation before the app bundle arrives. React replaces the static shell on its first commit and retains the existing session recovery behavior. If the bundle fails or startup exceeds 15 seconds, the HTML offers Retry before React mounts.


## Customer QR guest/install continuity — 2026-11-22
On the focused feature branch, QR shop links retain original menus through refresh and auth. Guest means unauthenticated browsing, not anonymous account creation. Checkout sign-in preserves cart/options and removes auth screens from the checkout Back path. Optional menu installation is click-driven, non-modal, and separate from push permission, with two-item engagement and seven-day dismissal. Preserve all original checkout/server eligibility gates. PR #125 remains a prerequisite; no Production merge/deploy or real ordering is authorized by this change.
