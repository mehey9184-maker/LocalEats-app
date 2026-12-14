# THERMORA — Assumptions, risk register and decision log

**Revision:** 0.1  
**Date:** 14 December 2026  
**Status:** Open working register

## 1. Assumption register

| ID | Assumption | Confidence | How to resolve |
|---|---|---|---|
| A-01 | 500 mL is the right initial capacity | Low | Interview users and compare competitor capacities |
| A-02 | Users need active warm-hold | Low | Ask about current behaviour and passive flask satisfaction |
| A-03 | 45–65°C covers useful drinking preferences | Low | Interview and later controlled temperature evaluation |
| A-04 | A replaceable vessel is valuable | Low | Test willingness to replace vessel separately |
| A-05 | A compact battery can provide useful hold time | Unknown | Measure vessel heat loss, then calculate runtime |
| A-06 | Heat can be transferred through the base without unacceptable vacuum loss | Unknown | Thermal and vessel-construction engineering |
| A-07 | A bayonet lock can meet retention and durability needs | Design hypothesis | Tolerance design and later cycle testing |
| A-08 | THERMORA is legally available as a brand | Unknown | CIPC and broader trademark searches |
| A-09 | A premium retail price is acceptable | Unknown | Customer interviews and price testing |
| A-10 | USB-C PD is the best charging/heating input | Unknown | Compare use case, negotiated power, cable and thermal constraints |

## 2. Risk register

| ID | Risk | Severity | Current mitigation / next action |
|---|---|---|---|
| R-01 | Heater overheats or remains on after control failure | Critical | Independent hardware disconnection and thermal cutoff; qualified safety review |
| R-02 | Battery exposed to excessive heat | Critical | Physical thermal separation, pack protection and temperature monitoring |
| R-03 | Liquid enters electronics base | High | Independent liquid boundary and sealed base; ingress validation |
| R-04 | Vessel is not fully locked but heater operates | High | Positive retention plus independent lock-state interlock |
| R-05 | Bottom heating interface damages vacuum insulation | High | Treat thermal island as unresolved; model and validate vessel construction |
| R-06 | User opens cap with hot liquid or steam present | High | No boiling mode; engineered venting and misuse review |
| R-07 | False beverage temperature is displayed | High | Calibrate against liquid probes; identify estimates honestly |
| R-08 | Lock wears or unlocks accidentally | High | Positive detent, load path, cycle testing and clear alignment |
| R-09 | Battery current causes excessive wiring, connector or PCB heating | High | Power budget and rated power path; no component selection by guess |
| R-10 | Water and cleaning chemicals damage seals or finishes | Medium/High | Material compatibility and cleaning tests |
| R-11 | Product is too heavy or bulky | High | Mass and envelope budget before detailed design |
| R-12 | Customer does not value modularity | High | Interviews before tooling |
| R-13 | Cost exceeds willingness to pay | High | BOM and unit economics before production design |
| R-14 | Name conflicts with an existing trademark | Medium/High | Search before brand investment |
| R-15 | Compliance scope is misunderstood | High | Confirm classification and applicable standards with relevant bodies/lab |

Severity is preliminary and must be replaced by a formal risk assessment.

## 3. Decisions made

| Date | Decision | Reason |
|---|---|---|
| 14 Dec 2026 | THERMORA is a separate physical product venture, not a LocalEats app feature | Keeps the company portfolio and product architecture clear |
| 14 Dec 2026 | Current project stage is zero-spend desk research | Founder has no available prototype budget |
| 14 Dec 2026 | V1 investigation prioritises warm-hold, not battery-powered boiling | Battery energy and safety complexity are disproportionate for the first product |
| 14 Dec 2026 | Upper vessel must be independently watertight | Removing the base must not open or compromise the liquid chamber |
| 14 Dec 2026 | Battery, powered dock and hybrid options remain open | Need measured heat loss and customer preference before choosing |
| 14 Dec 2026 | No custom PCB, battery pack or tooling is approved | Architecture and load requirements are not validated |

## 4. Decisions not yet made

- Final vessel capacity and dimensions.
- Final locking method and angle.
- Whether the battery is in V1.
- Battery chemistry, voltage, capacity and pack supplier.
- Heater type, power and location.
- USB-C PD profile.
- Whether a desk dock is required.
- Actual target temperature and runtime.
- Display technology.
- Waterproofing or IP rating.
- Retail price, landed cost and warranty.
- Manufacturing location.
- Trademark availability and product certification route.

## 5. Decision template

For each new decision record:

- Date:
- Question:
- Options considered:
- Evidence:
- Calculation or source:
- Risks and trade-offs:
- Decision:
- What remains unknown:
- Cost authorised (ZAR):
- Owner approval:
- Next evidence gate:

## 6. Current status

THERMORA is a documented concept, not a prototype. All performance, runtime, ingress, durability, safety, market and cost claims remain unverified. Current authorised spend is R0.
