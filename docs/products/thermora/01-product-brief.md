# THERMORA — Product brief and requirements

**Revision:** 0.1  
**Date:** 14 December 2026  
**Status:** Concept-stage working specification

## 1. Product vision

Develop a premium-looking, practical 500 mL thermal bottle whose electronic functionality is concentrated in a reusable detachable base while the drinking vessel remains independently washable and replaceable.

The product should feel like a good everyday bottle first and a smart device second. The display, buttons and technology must not make normal drinking, cleaning or carrying harder.

## 2. User problem to investigate

Potential problems include:

- A drink cools before the user finishes it.
- Users want a beverage at a preferred temperature rather than simply “as hot as possible”.
- Smart drinkware can be difficult to clean or expensive to repair when electronics are integrated with the vessel.
- A damaged or worn vessel should not necessarily make a functioning electronic base worthless.
- Users may want different vessel styles while keeping one compatible electronic module.

These are **customer hypotheses**, not established market facts. Interviews are needed before treating them as proven needs.

## 3. Target user hypotheses

Initial segments to investigate in South Africa:

1. Office and desk workers who sip tea or coffee over several hours.
2. Students and people studying away from a kitchen.
3. Commuters and people travelling with a drink.
4. People who prefer washable, replaceable and repairable components.
5. Buyers of practical premium gifts.

Do not assume all segments need the same product. Portability, weight, cleaning, battery runtime and price preferences may conflict.

## 4. Proposed user experience

1. The user fills the upper vessel with a hot beverage.
2. The user places the vessel into the base and turns it to a positive locked position.
3. The system confirms that the vessel is correctly seated.
4. The user selects a target temperature or one of a small number of clear presets.
5. The product displays a temperature estimate and battery status.
6. The base supplies only the heat needed to compensate for measured heat loss.
7. When the user wants to wash the bottle, they unlock and remove the vessel. The electronic base remains closed and is not washed or immersed.
8. If the base is empty, discharged or faulty, the upper vessel remains usable as an ordinary insulated bottle.

The display must distinguish a measured sensor temperature from an estimated beverage temperature. Do not label the latter as an accurate liquid reading until validated.

## 5. Preliminary V1 requirements

| ID | Requirement | Status / acceptance approach |
|---|---|---|
| PR-01 | Nominal capacity around 500 mL | Design target; confirm usable fill volume and headspace |
| PR-02 | Independently watertight upper vessel | Mandatory architecture requirement |
| PR-03 | Removable electronic base | Core concept; retention and wear need validation |
| PR-04 | User-removable vessel without tools | Usability hypothesis; verify with representative users |
| PR-05 | Warm-hold target range initially around 45–65°C | Working range only; validate safe use and temperature accuracy |
| PR-06 | Battery supports temperature maintenance | Runtime must be measured; no promise yet |
| PR-07 | USB-C power input considered | Electrical architecture and input-power negotiation unresolved |
| PR-08 | Heater stays off unless vessel is correctly docked | Safety requirement; must be enforced by independent means where practicable |
| PR-09 | Abnormal temperature causes safe shutdown | Safety requirement; detailed limits need hazard analysis |
| PR-10 | Electronics base is protected from foreseeable splashes | Target only; ingress rating requires formal testing |
| PR-11 | No app or wireless connection required for core use | V1 simplicity decision |
| PR-12 | Vessel remains useful without the base | Core product promise |
| PR-13 | Product does not create a pressurised boiling chamber | Non-negotiable concept boundary |
| PR-14 | Clear indication of faults, charging and low battery | UI requirement |
| PR-15 | Easy-to-clean geometry without liquid traps | Requires cleaning and user testing |

## 6. V1 non-goals

Do not include these in the initial concept:

- Battery-powered boiling or kettle replacement.
- Sealed pressure operation.
- Smartphone app, Wi-Fi or cloud account.
- Multiple vessel sizes before one interface is proven.
- Wireless charging before wired charging is proven.
- Complex touchscreen interface.
- Claims of dishwasher safety for an unspecified vessel.
- A claim that the entire assembled product can be immersed or washed.
- Medical, infant-feeding or food-preservation claims.
- Commercial production tooling.

## 7. Key design principles

### Safety before features
The heater defaults to off. A software state, Hall sensor or display message must never be the sole safety barrier against uncontrolled heating.

### Vessel independence
The liquid boundary belongs entirely to the vessel. Removing the base must not open the liquid chamber, expose an internal electrical contact to liquid or compromise a pressure boundary.

### Serviceability
Wear items such as seals and mechanical locking features should be replaceable where practical. The base should not be permanently bonded to the vessel.

### Honest temperature information
The system may initially measure heater-plate and vessel-bottom temperatures. These are not automatically the bulk liquid temperature. The UI must not imply more accuracy than the sensors and validation support.

### Simple daily use
The bottle must be comfortable to hold, not top-heavy, easy to clean and simple to lock. The base should not require a phone to operate.

## 8. Questions that remain open

- Does the customer want active warm-hold, or does a good passive flask already solve the problem?
- Is the base intended to be carried all day, or mostly used at a desk?
- Does the customer value a detachable base enough to accept added diameter, mass and cost?
- Is a battery essential, or would a powered coaster solve the problem more safely and cheaply?
- What beverage temperatures do users actually prefer?
- What maximum total product mass is acceptable?
- How many hours of useful warm-hold are necessary?
- What retail price would the intended customer genuinely pay?
- Would users buy replacement vessels separately?
- What cleaning method do users expect?

No requirement should be marked final until it has evidence or an explicit product-owner decision.
