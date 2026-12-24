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

## Release versioning and honest update feedback
The former internal 4.0 label becomes Customer **4.1.0**, a minor release because
it adds visible version history and target-worker release notes. This is the
first formal version ledger. The 4.0.0 baseline normalises the previous internal 4.0 label and documents only the verified PR #217 release; no earlier history was invented. Version is
source-controlled in the customer release ledger and checked against package
and lock. The baseline PR gate enforces a higher version and preserves previous
entries whenever runtime source changes. Documentation-only changes do not
require a release bump. Major = incompatible changes; minor = new backward-
compatible features; patch = fixes. Each independently deployed app has its own
version.

The new worker supplies the actual target release's bounded text notes before
its cache checks. Notes describe what is included; ticks on the notes are not
claims that individual features were tested on a customer's device. The
verification percent remains actual cached-file counts, and success appears
only after all files pass. Missing metadata remains quiet for old workers.
Users can reread notes in Settings. Existing install gate retains the old
worker on failed candidate download/format checks. This is not a complete
post-activation crash rollback guarantee: release rollback/promotion and
compatibility rehearsal remain a separate owner-approved reliability task.

## Final visual simplification and last-moment safety
Release notes are an open-text feed instead of a nested bordered card. The
short, plain-language lines enter and exit gently (no movement for reduced
motion). The real progress meter stays separate. The verified worker identity
is checked again at both the success animation and immediately before
reopening; an intervening update or cancellation cannot trigger a refresh.

Cross-page audit: Discover's text introduction and empty-result helper do not
need card frames; pagination uses a divider, retaining all touch targets.
Home catalog and Tracking/History loading now show neutral status, without
inventing any card counts. Settings release history uses a simple expandable
text row. Shop/product/order cards, price and payment status separation,
action/consent controls, error and offline warnings remain unchanged.
