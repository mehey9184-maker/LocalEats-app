# Customer pickup clarity: controlled test follow-up
Base: draft Customer clarity/accuracy PR #237, commit 6e47eac43e73db3bf273efb9fbd364b167426409. Original visuals and pickup-only/pay-at-shop workflow retained.

## Evidence and scope
The controlled 26 December test sent one quantity at R25, matching the earlier reviewed checkout. The founder reported having selected two, so the actual point at which their selection diverged is not proved. The previous retry screen could display a newer basket/quote while resubmitting the frozen request; the cart previously cleared only if the whole current basket matched the original request. The API quote/create client compared totals/payment/account but did not compare item quantities. This change does not change any order already sent, the 4 km limit, payment, recovery keys, server authority, or activation flags.

## Repairs
- Check exact unique item IDs and quantities against the authenticated quote and confirmed order, rejecting a mismatch without clearing the recovery request or fabricating success. Check the current cart matches the reviewed intent before allowing a fresh submit.
- Display the exact previous reserved request's count and confirmed total, clearly distinguishing an original retry from a changed basket.
- Track opaque device-local cart unit IDs; remove only units proven submitted with the exact request after verified persistence, retain later additions and unrelated/replacement baskets. The opaque snapshot is account/request scoped in the existing tab's session storage; optional remembered basket persistence still requires consent. On a legacy/cross-device recovery lacking a matching unit snapshot, do not erase an unproven cart; explain retained items.
- Show acceptance from verified preparing status (in-app, not a fabricated server event). On observed live transitions use the existing distinct confirmation and Ready tones; initial hydration is silent; sound is best effort, subject to the browser and mute preference. Existing Ready server inbox, notification click/close semantics and reminder acknowledgement remain separate. True background acceptance push would require a separately reviewed server/outbox migration and remains unimplemented.
- Render Customer pickup history, receipt and notification times in Africa/Johannesburg; acceptance status has no invented event time.
- Do not automatically deploy this exact draft branch on Vercel. Cloudflare demo uses mocked authority and fictional customer/shop only, no external writes, with connect-src none CSP.

## Acceptance
Automated unit/integration and browser fixture gates run against the isolated branch; evidence delivered separately with exact results. Physical phone native push, live public pickup ordering and a real merchant handover remain outside this repair.
