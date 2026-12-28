# THERMORA — Zero-cost research and development work plan

**Revision:** 0.1  
**Date:** 14 December 2026  
**Budget authorised:** R0  
**Stage:** Desk research only

## 1. The rule

The project currently has no spending budget. Work only with the existing laptop, internet access, GitHub, free documentation, paper calculations and tools already installed. Do not buy a bottle, battery, PCB, sensor, printer material, CAD subscription or paid research service.

The purpose of this phase is to reduce uncertainty, not to pretend that documentation is the same as a working prototype.

## 2. Free work we can do now

| Workstream | Free output | What it proves |
|---|---|---|
| Product definition | Product requirements and use cases | What the product is supposed to do |
| Physics | Editable calculation sheet and scenario model | Energy and power scale |
| Thermal research | Comparison of vessel constructions and heat paths | Which assumptions need validation |
| Mechanical concept | Dimensioned sketches and interface alternatives | Space, part boundaries and user workflow |
| Electronics concept | Block diagram and fault-response matrix | System boundaries and safety needs |
| Market research | Competitor and customer-problem evidence register | Whether the problem is meaningful |
| Branding | Naming, positioning and visual rules | A consistent design direction |
| Cost model | Editable BOM and landed-cost template | Which parts dominate cost |
| Risk review | FMEA-style risk and open-question list | What could fail and why |
| Portfolio | GitHub product workspace and decision record | Traceable company-level product development |

## 3. Work sequence

### Phase 0 — Establish the product truth

Tasks:
- Read the product brief.
- Agree that V1 is warm-hold first, not battery-powered boiling.
- Keep battery, dock and hybrid options open.
- Write down the top three customer problems to test.
- Do not claim that any performance target is achieved.

Exit gate:
- Product boundary, target customer hypotheses and V1 non-goals are explicit.

### Phase 1 — Free customer discovery

Interview 5–10 potential users informally without offering a product for sale.

Ask:
1. What do you currently use to carry tea or coffee?
2. How long does it take before the drink becomes too cold?
3. What do you do when that happens?
4. Have you bought a heated mug or temperature-controlled bottle before? Why or why not?
5. Would you rather have a battery-powered bottle, a desk heating dock, or a normal insulated bottle?
6. How often do you wash your bottle, and how?
7. Would you value being able to replace only the vessel or only the base?
8. What would make this product too heavy or inconvenient?
9. What price range would feel reasonable, and what would feel too expensive?
10. What would make you distrust or avoid a heated bottle?

Record anonymised themes, not people's private contact details. Do not lead the interview by explaining all the clever features; first understand their current behaviour.

Exit gate:
- At least five conversations, with repeated problems and objections written down.
- If users say a normal insulated flask already solves the problem, record that honestly.

### Phase 2 — Desk-based thermal model

Use the offline calculator in tools/thermora/thermal-calculator.html.

Enter multiple values for:
- Liquid volume.
- Starting and target temperatures.
- Heater power.
- Assumed heating efficiency.
- Battery voltage and capacity.
- Usable battery fraction.
- Average heat-loss scenarios.
- Warm-hold duration.
- Electronics standby power.

Exit gate:
- Results are reproducible.
- Every assumption is visible.
- The model clearly labels its outputs as estimates, not measured performance.

### Phase 3 — Architecture comparison

Draw three system diagrams:
- Battery warm-hold base.
- Powered heating dock.
- Hybrid dock + small battery.

For each, compare:
- Portability.
- Warm-hold energy.
- Mass and volume.
- Safety complexity.
- User convenience.
- Manufacturing difficulty.
- Serviceability.
- Cost drivers.
- Cleaning and ingress risk.

Exit gate:
- One preferred architecture and one fallback are recommended with reasons, while unresolved evidence is shown.

### Phase 4 — Mechanical paper design

Prepare two or three cross-sections showing:
- Inner vessel and outer vacuum wall.
- Bottom thermal interface.
- Mechanical locking lugs.
- Independent vessel liquid boundary.
- Separate electronic enclosure.
- Heater-to-vessel thermal path.
- Battery and PCB thermal isolation.

Use approximate envelope dimensions only until a reference vessel drawing or measured sample exists. Clearly label all dimensions as assumed.

Exit gate:
- No liquid boundary is created by the removable base.
- The thermal bridge and vacuum boundary are explained.
- Locking, sealing and thermal contact are treated as separate functions.

### Phase 5 — Electronics and safety paper design

Prepare:
- Functional block diagram.
- Power budget.
- Sensor placement sketch.
- Heater control state machine.
- Fault-response table.
- Battery protection requirements.
- USB-C power-path options.
- Independent shutdown concept.

Exit gate:
- Every single-point failure has an identified safe response or an explicitly open engineering action.
- No unverified component is called production-ready.

### Phase 6 — Commercial case

Prepare:
- Competitor evidence table.
- Customer segment comparison.
- Value proposition.
- Preliminary bill-of-materials template.
- Landed-cost model.
- Replacement-vessel business model.
- Warranty and repair assumptions.
- South African compliance research checklist.

Exit gate:
- The target customer, reason to buy, likely cost drivers and largest commercial uncertainties are clear.

## 4. What to test later when resources become available

These are future tests, not permission to run them now:

1. Passive heat retention of a reference vessel.
2. Beverage temperature versus vessel-bottom sensor temperature.
3. Heater-to-inner-vessel thermal resistance.
4. Outer-shell and base temperature.
5. Battery runtime under real thermal load.
6. Docking contact repeatability.
7. Lock torque, retention and cycle life.
8. Seal compression and ingress resistance.
9. Cleaning and accidental spill exposure.
10. Drop, vibration and transport durability.
11. Empty-vessel and sensor-fault shutdown.
12. Charger and battery abnormal-condition protection.
13. Thermal cycling and material ageing.
14. Product-level safety and regulatory tests.

High-power, lithium-battery, mains and hot-liquid testing must be planned and supervised by competent people with appropriate equipment. Do not improvise these experiments at home.

## 5. Proposed test acceptance framework

Do not invent numeric pass limits before the intended use and safety requirements are defined. Use this framework to record them:

| Test | Measurement | Acceptance limit | Evidence |
|---|---|---|---|
| Passive heat retention | Beverage temperature over time | To be set from customer need | Instrumented time series |
| Warm-hold stability | Actual liquid temperature | To be set after calibration | Multiple fill and ambient cases |
| Temperature accuracy | Display against calibrated probe | To be set by risk and use case | Calibration report |
| Base surface temperature | Touch points and internal zones | To be set by applicable standard and use case | Thermal survey |
| Runtime | Energy used and hours maintained | Customer-derived target | Power log |
| Lock strength | Axial retention and unlock torque | To be engineered | Force/torque record |
| Lock life | Cycles and wear | To be set from expected use | Cycle test |
| Ingress | Water exposure and post-test function | Defined rating only after standard selection | Accredited or controlled test |
| Fault response | Heater current and temperature | Heater safely de-energised | Fault-injection report |
| Cleaning | Residue, access and damage | Usability and material requirements | Cleaning protocol |

## 6. Weekly zero-cost routine

A realistic routine is:
- One session for customer problem research.
- One session for physics and calculations.
- One session for mechanical/electronics diagrams.
- One session to update GitHub documentation and decisions.

A task is complete only when its output is recorded and uncertainty is updated. Do not create deadlines that imply physical tests can happen without equipment.

## 7. When spending may be reconsidered

A separate founder decision is required before any spending. The decision record must include:
- The exact experiment.
- Why desk research cannot answer it.
- Maximum spend in ZAR.
- Expected output.
- Safety arrangements.
- What result would stop the project.
- Whether the spend is affordable without harming essential needs.

Until then, approved spend remains R0.
