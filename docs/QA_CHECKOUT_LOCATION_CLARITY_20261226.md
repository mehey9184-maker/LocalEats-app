# QA F3 — checkout location clarity (v4.4.4 candidate)

Scope: the existing pickup-only checkout after location eligibility changes. No
GPS override, distance, uncertainty, expiration, order-enable, pricing,
recovery, mutation or API contract changes. No live database or orders.

The application already passed only fresh, uncertainty-qualified inside-4-km
coordinates into checkout. However, it collapsed denied, out-of-area and
unverified locations into null; a catalog refresh could also temporarily remove
the shop and yield a misleading shop error. The QA adapter additionally used a
generic false can_submit quote rather than the real API's typed rejection.

The existing App location reason and already-qualified distance now give the
checkout a display-only explanation: missing/denied, expired, verifying,
uncertain boundary or confirmed outside radius. A verified absent shop still
uses the shop-unavailable path. An unavailable location with retained items
offers the existing close-to-browse action, not an automatic location request;
the basket remains saved. A typed server OUTSIDE_PICKUP_RADIUS,
OUTSIDE_PICKUP_PILOT, INVALID_COORDINATES, SHOP_LOCATION_UNAVAILABLE, or
SHOP_UNAVAILABLE rejection receives actionable wording without changing its
recovery state. An ordinary can_submit false response with an available
payment method is distinguished from location rather than treated as a GPS
failure. Price-conflict changes from the base PR remain intact.

Base: a2d76b268eacf04c568b60afb188f2305495a33b (draft Customer #238).
Production write flags and provider settings unchanged. Simulated fixture
verification is not a certification of real device GPS, live API/DB writes
or production checkout.
