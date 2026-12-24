# Customer promise implementation plan

> Preview only. Owner approved the brand promise and an isolated demonstration; no privacy/consent behavior change. Preview accepted; checked code merge separately approved 24 December.

**Goal:** Show LocalEats' approved values without another popup.
**Architecture:** Share static promise copy, place the headline in the existing optional step-four welcome, and expose a native About disclosure in existing Settings. Keep privacy and cookie controls separate. Render actual components in a no-network fixture with fictional profile.
**Review:** 320/390/1440px, light and dark, readable fonts, collapsed About and expanded rows, one-click welcome skip, no extra requests, no personal information. No new dependencies. Merchant legal review remains separate; do not silently rewrite binding terms.
- [x] Add red/green render and integration tests for About and welcome copy, consent separation.
- [x] Implement smallest shared component and existing screen integrations.
- [ ] Run regression suite, typecheck and isolated fixture build; smoke responsive layouts.
- [x] Publish only the existing Cloudflare preview branch; wait for owner feedback.
