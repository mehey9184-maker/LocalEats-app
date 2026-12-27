# Local checkout to delivery

Use [one merchant dashboard](http://127.0.0.1:4722/#menu) for menu editing and kitchen orders. The original mobile and desktop navigation switch between Home, Menu and Orders. Menu drafts stay mounted while switching to Orders. The URL remembers the current view on reload. Riders opens the local rider app. Account, marketing, payments and settings are outside this exercise.

The build reads the following isolated source checkouts under `evidence`. The checkout folders, installed packages, SQLite files and generated bundles remain local.

| Folder | Source | Local use |
| --- | --- | --- |
| original-merchant | [1.0.8](https://github.com/mehey9184-maker/LocalEats-Dashboard.2/tree/568bd2f3fd8babfd905052df650e5791f623d7ea) | DashboardOverview, original desktop header tabs, MerchantMobileNavigation, MenuManagement and OrdersManagement including Original and Compact |
| original-customer | [4.4.4](https://github.com/mehey9184-maker/LocalEats-app/tree/1b19b0247075ecc691ce7940690fa553f25aa7d2) | StoreInfoScreen, QuantityModal, FloatingCartButton and CartDrawer |
| original-rider | [preparation branch](https://github.com/mehey9184-maker/LocalRider/tree/f52dc0d89346e4f744bcae930853b32ef6bf7b66) | RiderOffers, ActiveMissionView and PIN modal with simulated location |

The public HTML and asset identifiers were checked read-only. Exact hosted build parity, including the rider journey preview, is unverified. The current customer checkout is pickup-only, so the local delivery path retains CheckoutScreen and OrderTrackingScreen from the earlier customer checkout. The harness uses existing local dependencies, fallback fonts where necessary, and a synthetic customer, kitchen and rider. No live service, production flag, repository or account is changed.

## Try one order

1. Open [the dashboard menu](http://127.0.0.1:4722/#menu) and add your own available items. Open [the client](http://127.0.0.1:4721/) and refresh any older tab. Select items, choose quantities and add them to the basket. Use **View Food Cart** and **Proceed to Checkout**. Confirm the practice address, keep standard delivery, review and submit. Keep the four-digit PIN on the customer screen.
2. In the same dashboard select [Orders](http://127.0.0.1:4722/#orders), choose Accept, Mark Ready and Confirm Ready. A ready order is offered automatically.
3. In [rider missions](http://127.0.0.1:4723/), accept the delivery, confirm arrival, match the bag reference, confirm pickup and start delivery. At the customer choose Drop off and enter their PIN. Tap the active delivery bar to show the actions.
4. The customer’s active order clears, the dashboard moves it to history and the rider returns to the feed. Use the back arrow on the customer tracking screen to return to checkout.

Use synthetic details only. This is an isolated single-device exercise with no sign-in. Anyone with local access to the ports can use those roles. No payment, messaging, real GPS, online map tiles, external navigation or deployment is required. Map backgrounds may be blank offline. The local dashboard editor and customer menu share the same data. The standalone rider practice page, full account navigation and live accounts are separate.

## Local implementation

One Node 24 process serves three separate same-origin APIs sharing `connected/orders.sqlite`. The file persists across restarts. The integrated dashboard serves GET and PUT menu requests at /api/local/menu and /api/local/menu/{id}. The separate 4714 editor is optional for stock limits and tags. Merchant 1.0.8 supports prices and availability and displays tracked stock. New items have untracked stock by default. Its database at `dashboard/.local-menu/menu.sqlite` is attached to the order connection. A checkout transaction checks current item names, prices, quantities and availability, decrements tracked stock and updates revisions with the order. The integrated dashboard refreshes stock automatically. The customer menu refreshes while visible and on reconnection. Carts persist in the local browser. Remove changed items and add them again to review new prices. There is no seeded catalog or prefilled basket. The test suites use disposable databases on random ports. Do not expose the ports on a network.

| Role | API prefix | Operations |
| --- | --- | --- |
| Customer | /api/v1/client | GET menu, orders, receipt/{request}. POST checkout |
| Merchant | /api/v1/dashboard | GET orders. POST orders/{id}/preparing or ready with revision |
| Rider | /api/v1/rider | GET orders/available, orders/mine?scope=active or history, orders/{id}. POST orders/{id}/claim, picked-up, delivering or delivered |

The server checks totals, revisions, step order and handoff PIN. Customer submissions use a persistent unique request reference. A lost reply triggers a read. Screen refreshes run while visible and on reconnection. The worker does not queue delivery actions. Recheck the current step after a disconnection before submitting again.

## Run from the workspace root

Use the existing installed dependencies under client, dashboard and rider. The local harness compiles the UI from the three pinned GitHub source folders above. No network connection is needed for a rebuild.

```powershell
node connected/build.mjs
node --test connected/server.test.mjs
node connected/browser.mjs
node connected/server.mjs
```

Set CHROMIUM_PATH to the installed Chromium executable if Playwright cannot find it. Restart the server after rebuilding. The browser test creates two items in a disposable dashboard menu, adds both to the cart, reloads it, increases one quantity and checks remaining stock after delivery. It uses 390 px Chromium pages, rejects non-loopback requests, simulates HTTP 504 after committed writes, disconnects before starting delivery, reconnects and reloads, submits a wrong PIN, then verifies the same completed order and seven changes. The API tests separately restart the service with a disposable SQLite file and exercise stale updates, duplicate requests, role separation and invalid totals.
