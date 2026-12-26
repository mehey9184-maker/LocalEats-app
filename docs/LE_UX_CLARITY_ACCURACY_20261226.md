# LocalEats — combined clarity and accuracy programme (LE-UX-01–06)
Date: 2026-12-26. Founder principle: **See it. Understand it. Use it.**
Base: Customer main 8b80dcdaca1465edd74a46698213bc67b678b1b0 (v4.4.2).
Scope: one draft review, no Production, no real orders or payment, no service/billing changes. Preserve existing visual identity, cards, navigation, server pricing, consent, GPS quality and 4 km boundary, security and current activation flags.

## Evidence and changes
| Phase | Observed issue / change | Verification still required |
|---|---|---|
| 01 Home and location | Repetitive guest heading, subtitle and listing heading; long location recovery wording. Shortened copy without changing permission request, catalog behavior or pickup gate. | Existing isolated first-use tests; physical phone permission/accuracy recovery remains separate. |
| 02 Shop and menu | Open vs browse-only status could be confused; repeated category expand hints. Distinguish shop-open status, compact location guidance and clarify default/price sort. Existing card, images, controls, search and accessibility state retained. | Actual menu browser journey; preserve original browse-only appearance. |
| 03 Cart and checkout | Active PickupCheckoutSheet already checks authoritative quote before submission. Show verified subtotal, service fee, Promotion when confirmed zero, and existing total to pay at shop. Preserve selected payment, quote, discounts, notes, retry and place-order guards. No tax row or new delivery functionality. | Existing checkout fixture + promotion/subtotal UI assertions, no writes to real API. |
| 04 Orders | Guest entry clear; preparing/ready instructions were behind Details. Expose existing state-specific guidance on card, keeping receipt/payment/collection/cancel/reminder authority unchanged. | Authenticated mock journey, stale and failure cases, phone readability. |
| 05 Map and profile | Desktop map list filters overlapped result summary; map default location lacked clear context; guest Profile opened App Settings. Move filters into layout flow, make summary wrap, label default-area state, clarify guest Profile & settings. | New geometry assertion at 320/390/1440 plus existing privacy/theme checks. |
| 06 Validation | Define customer acceptance plan below. | Human observation with consenting actual participants — not yet run. |

## Additional observed issue
Reviews showed “Reviews unavailable right now” on the live test shop. The existing retry/failed-state remains intact; cause was not verified. Do not fabricate reviews, weaken access, or change the backend based on a UI observation. Investigate separately with verified API evidence if the issue recurs.
Desktop public guest observation did not permit checkout due to location denial; no live authenticated checkout/order test made.

## Acceptance
Existing customer-login-top-feedback workflow is triggered by App.tsx and already runs the full Node regression suite, TypeScript, build, and isolated actual-app browser fixtures. Added assertions cover map-list non-overlap, guest profile heading and the fee/total review. Local checks: Node syntax check on both edited browser scripts passed; server-quote amount helper accepted one zero-fee quote and rejected five invalid fee/total cases. Full browser and build acceptance is not yet asserted. No paid dependency added.

## LE-UX-06 — five-person first-use pilot
Use a disposable fictional shop/quote/order fixture or owner-approved controlled preview; no real order or payment, no personal data needed, no GPS spoofing in a live system. Recruit five consenting intended customers, preferably mixed device familiarity. Give tasks with no teaching: find a shop/menu, identify price and whether pickup is available, explain how to recover from denied location, review a fictional order and say total/payment location, identify preparing/ready state and collection responsibility, locate profile/help. Record task completion, wrong taps, requests for help, time, and exact misunderstanding; no names needed.
Target: all five correctly state total/pay-at-shop and distinguish order sent from shop acceptance and collection; zero accidental submissions; at least four of five complete browsing/location recovery without help. Treat the sample as formative, not a representative statistical guarantee. Escalate any payment/order confusion before real release. Retest only failed tasks and compare with baseline. Use actual results, not the initial heuristic rating, to revise GT100.

## Release decision
Draft only. Do not merge or deploy without review of exact head checks, visual evidence (including real mobile when available), and founder approval. No claim that production GPS, review service, merchant flow or actual customer adoption has been validated.
