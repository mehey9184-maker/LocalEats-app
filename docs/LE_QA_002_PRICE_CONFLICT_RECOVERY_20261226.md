# QA-002: Review updated pickup price
Base: Customer main c6fd09e874c142614b18de88ce25fcdc8d1a4294. QA-only customer fixture findings QA-001 (lingering success notice) and QA-003 (total-history badge) are not production defects: the production notification timeout and active pickup count already implement that behavior. Fixture corrections are outside this source commit.

Previously a typed PRICE_CHANGED 409 create rejection required manually discarding the reserved request, confirming discard, and revisiting quote details. That is unnecessarily complex, but the recovery protections are essential.

## Guarded re-review
- Only the explicit 409 PRICE_CHANGED contract rejection, same tab request and exact current basket with verified reserved key/revision can show Previous price and Updated total. The updated comparison uses a fresh verified quote for the original payment choice; no order is created.
- The user's **Review updated order** click authorizes only a guarded discard of that original reservation when it is still uncommitted. Re-read the exact server key/revision, verify account/session/basket scope, then invoke the existing authoritative recovery resolve endpoint. Existing SQL atomically refuses discarding committed requests; the client never assumes a failed discard was successful. No SQL/API changes.
- Only after confirmed clear, quote again using the current server price. Show the verified review and require a separate **Place order** action. Keep the original basket; do not remove submitted units for an uncommitted request. A second price change is reviewed again, never auto-submitted.
- Ambiguous errors, lost responses, changed accounts, changed baskets/keys/revisions, unavailable recovery reads or unconfirmed discard retain the existing recovery flow. Never erase another request or bypass idempotency.
- QA regression includes exact stale-price comparison, no additional order on the Review updated order click, explicit new Place after verified clear, retained original basket on offline/lost response, and separate previous-order recovery.

No production activation, configuration, database or real order change is made by this draft.
