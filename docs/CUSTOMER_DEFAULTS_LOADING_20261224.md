# Customer loading and business defaults — 24 Dec 2026

Owner approved the isolated implementation. No production order availability,
backend, payment, consent or notification sender changes are included.

- First paint and auth restore share a neutral branded status. No imaginary home
  controls or unverified user data. Slow startup recovery is preserved.
- Catalog uses actual Home header and bottom navigation throughout. A compact
  status describes what comes next; an indeterminate track communicates work without fake percentages. Slow catalog reads explain that other tabs remain usable. Existing timeout/retry behavior is preserved; while existing
  verified catalog/cache content is retained. Lazy screens use a neutral status.
- Light is the business default independent of device appearance; a header sun/moon control and Settings share the saved theme. Save-Data follows the device unless explicitly set.
  Existing saved choices win, and explicit choices persist; Auto restores the
  device data default. Existing older persisted choices are preserved (the old
  version did not distinguish automatically saved and user-selected values).
- Order Again is enabled by default, honors opt-out, and uses only paid/collected
  pickup items belonging to the signed-in account and already loaded available
  menu items, never an old receipt price. The shortcut opens the shop menu, not
  an automatic purchase; the existing authoritative checkout remains unchanged.
- Haptics remain enabled unless disabled, and respect reduced motion. Settings
  exposes the existing control. Shop alerts remain optional, no extra polling,
  no permissions requested automatically; analytics/marketing consent unchanged.
- Rehearsal browser blocks all mutations and external traffic. Existing
  first-use journey includes delayed catalog, light default, quick theme toggle and Save-Data device
  changes, explicit override and data reset, opt-out, and 320/390/1440 layouts.
- The static preview is an isolated component demonstration with fictional data,
  no access to actual accounts/orders. It does not assert physical device push
  delivery or production readiness.
