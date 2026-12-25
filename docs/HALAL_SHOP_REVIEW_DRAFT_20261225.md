# Halal evidence policy — proposed Shop Review extension

Status: **draft / inactive / not an approved certification or database contract.** F4-M02's pickup-pilot trust risk is closed by withholding the unsupported customer filter. No shop has been verified by LocalEats for this capability.

## Current pilot

- Do not show the Halal category chip, filter, verified badge, certification indicator or platform-generated eligibility claim.
- Ordinary approved shops remain discoverable on the same terms as before. A lack of certification evidence is not a determination that a shop is non-Halal and must not alter pickup eligibility.
- Keep the existing dietary-support answer: the automated guide cannot confirm dietary compliance; ask the shop directly. Do not infer certification from a business name, claimed religion, merchant description, ingredient invoice, category, supplier certificate or photographic logo.
- Don't create fictitious certificate records, use issuer logos, or add an automated lookup, paid service, database table or customer-facing verification contract as part of the pickup pilot.

## Why

SANHA distinguishes an outlet's certification from its supplier's and identifies the certified premises on genuine documentation. The MJC Halaal Trust provides a certificate/business verification route and warns against using outdated supplier certificates to represent a restaurant. LocalEats should record those organisations' decisions, not make its own religious certification decision.

Official references reviewed 25 December 2026:
- [SANHA: Counterfeit Confidence](https://sanha.org.za/2026/07/15/279-counterfeit-confidence-the-abuse-of-halaal-certification/)
- [SANHA certified establishments](https://sanha.org.za/certified-establishmen/)
- [MJC Halaal Trust verification](https://mjc.org.za/halaal/)
- [MJC: Invalid certificate at a restaurant](https://mjc.org.za/2018/04/17/invalid-halaal-certificate-used-at-a-non-halaal-restaurant/)

## Minimal future workflow (only after an explicit owner approval)

The existing Local Admin Control Center already retains Shop Review as a separate review capability (Merchant/API repo `docs/LOCAL_ADMIN_OWNER_DIRECTORY_20261223.md`). Extend that existing review surface rather than adding another app or asking customers to adjudicate certificates. Compatibility of the actual Admin UI, API, authorization and database still needs a separate read-only review; no active Admin controls are introduced here.

1. A merchant can request a review, identify the issuer, and provide an evidence reference for the exact outlet. This creates **pending** evidence only. Avoid storing scans when an official lookup/current registered outlet reference is sufficient.
2. An authorized owner reviewer checks the official issuer listing or obtains direct issuer confirmation as appropriate, comparing legal business name, exact street/branch/address and certificate scope. Store a private record of reviewer decision, cited source and verification time; never treat a supplier-only letter as outlet approval.
3. Store a small owner-only evidence record per location: shop ID, issuer, certificate/reference identifier, verified legal outlet name and exact site location, scope, valid-from and valid-until (or documented issuer expiry rule), issuer status, last checked/recheck date, review status, reviewer ID, timestamp and short reason. States: pending, rejected, verified, suspended, expired, revoked, recheck-required. Merchant and Customer cannot set verified state. The existing owner review and action audit authorization must apply; this is separate from general merchant approval.
4. If later authorized, the server computes a customer-visible claim only for a wholly matched restaurant/outlet record, verified and currently effective, issuer active, and not overdue for re-check. Missing or conflicting evidence fails closed. Expiry or revocation removes the claim promptly; shop location or identity changes invalidate the old match. No client-side inference. Public response contains minimum non-sensitive status and issuer/validity wording, not certificate images, internal remarks, reviewer information, or private document links.
5. Before activating a customer filter, reproduce fixture and hosted-authorized tests; confirm the verification procedure, recheck workload, privacy and authorization with the owner. The app must attribute any future verified claim to the named issuer; do not claim LocalEats certification. Do not activate until official evidence exists for a participating outlet and the complete workflow has separate approval.

## Acceptance examples (fictional records only)

| Fixture | Future criterion | Pickup pilot now |
|---|---|---|
| No evidence | Not verified | Ordinary listing only; no filter |
| Correct issuer, wrong branch | Not verified | Ordinary listing only; no filter |
| Expired | Not verified | Ordinary listing only; no filter |
| Suspended/revoked | Not verified | Ordinary listing only; no filter |
| Supplier-only evidence | Not verified | Ordinary listing only; no filter |
| Restaurant scope, exact site, valid date, active issuer, reviewer-confirmed | Eligible only after separately approved hosted contract | Ordinary listing only; no filter |

Source checks in the pickup pilot prove the unsupported chip/branches are removed, the existing catalogue mapping retains ordinary listings and the guide cannot confirm dietary status, including hypothetical certificate fields. They do **not** prove hosted issuer lookup, Admin persistence, reviewer authorization, audit or actual merchant certification. These future checks are prerequisites for any verified badge/filter.
