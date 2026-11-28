# UX-01C — typography, spacing, touch targets and shell investigation

## Accepted input
UX-01B exact head 3e3ab9f5fed0ed284448bebc2db89c3573ceced1. Four workflows / eleven jobs pass. All 96 measurements reviewed, no clipped text or horizontal overflow in 48 after scenarios. Password 44px and keyboard toggle verified; Merchant 408→320px at 320 viewport; cart clipped label 4→0. Issue mehey9184-maker/LocalEats-Dashboard.2#282.

## Actual component findings at 320px
Login: Forgot Password? 109×15px; Sign up 54×18px; guest browse 269×42px. Shop location-required action 149×33px (verify disabled semantics and spacing). Test-only controls excluded from production findings. Typography includes 10.875px/600 and 12.6875px/400.

## Actual shell source investigation
App.tsx uses a measured fixed Home header (headerHeight + 1rem), global cart and active-order tracker, then persistent BottomNavigation. Fixed update/status overlays and per-tab padding need joint tests. No blanket overlap verdict from a fixture.

## Execution
Audit-only workflow expands 24 existing actual-component scenarios with typography, control dimensions, center hit-testing at 0/50/100% scroll and 12 keyboard steps; outputs source inventory, metrics and screenshots. Findings are candidates until reviewed; center-point occlusion is not a general accessibility verdict. Actual full authenticated app shell remains unmounted: build a safe synthetic auth/read-only harness with no network writes before declaring full shell coverage. Test logged-in/out/closed/open, short heights, banners, cart, settings, keyboard, safe areas, kitchen mode. No application runtime files changed, no deployment/merge, no security or feature changes. R0; existing release blockers remain open.
