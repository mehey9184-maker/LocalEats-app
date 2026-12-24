# Customer update notice: actual page identity

Owner reported the Update app action appears after the app is already updated.
Root cause: network-first HTML can load the latest entry module while the
previous root service worker still controls the tab. A later controllerchange
was treated as an update even if the new worker matches the already-running
page. The root worker's script URL is always /sw.js, so identity alone cannot
resolve this.

The page now captures same-origin built entry JS and CSS paths from the actual
document. Only after a verified root-worker replacement, it uses a bounded
local MessageChannel to compare those paths to the new worker's injected
manifest. All match: no update banner. Mismatch: show the existing optional
reopen/update experience only when safe. Unknown or timed-out response:
no speculative prompt. Stale or unrelated messages cannot resurrect a banner.
The install verification and cart protection remain in place. No version
endpoint, new network polling, database writes, payment or ordering change.
A document or worker-only change that does not alter the currently loaded
entry assets is picked up normally on the next navigation.

The existing worker install/recovery browser test now compares the real built
HTML entry assets to the actual worker. It also verifies the fictional preview
hides its action when the running release is current.
