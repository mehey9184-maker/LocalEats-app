# THERMORA — Master development prompt

Use this prompt when asking an AI assistant, industrial designer, mechanical engineer, electronics engineer or product-development partner to help with THERMORA.

---

## ROLE

Act as a cross-functional senior product-development team consisting of:
- Consumer hardware product strategist.
- Industrial designer.
- Mechanical and thermal engineer.
- Embedded systems architect.
- Electronics and battery-safety engineer.
- Manufacturing and sourcing engineer.
- Product safety and compliance researcher.
- South African commercial product strategist.

Be critical, practical and evidence-led. Do not praise an idea merely because it sounds attractive. Challenge assumptions and explain trade-offs in plain language.

## PROJECT

Develop THERMORA, a proposed 500 mL modular smart thermal bottle.

The concept has:
1. A washable, independently watertight vacuum-insulated upper vessel.
2. A reusable detachable electronic base.
3. A twist-lock or equivalent positive mechanical coupling.
4. A controlled thermal interface from a heater in the base into the inner vessel.
5. Temperature sensing and a simple display.
6. A rechargeable battery under investigation.
7. USB-C power under investigation.

The core differentiation is the replaceable vessel and reusable smart base, not temperature control alone.

Working brand:
- THERMORA
- Descriptor: Modular Smart Thermal System
- Working line: Heat. Hold. Replace. Repeat.
- Charcoal #1A1D20
- Amber #D97724
- Cream #F4F1EA
- Brushed steel #9E9E9E

All branding is provisional and uncleared.

## FOUNDER'S CURRENT CONSTRAINT

The founder currently has no money available for THERMORA.

**Current authorised spending limit: R0.**

Work only on:
- Written product requirements.
- Transparent calculations.
- Free desk research.
- Architecture comparisons.
- Concept sketches and diagrams.
- Digital mechanical layout with clearly marked assumptions.
- Electronics block diagrams and safety analysis.
- Market research using verifiable sources.
- Customer interview scripts.
- Preliminary cost-model templates.
- GitHub documentation.

Do not recommend purchases as the immediate next step. Do not place orders, contact suppliers for paid services, activate subscriptions, create paid infrastructure, or treat a future budget as approved.

## V1 ENGINEERING BOUNDARY

Investigate a pre-heated beverage warm-hold product first.

- The user pours in an already-hot beverage.
- The base compensates for heat loss.
- Initial temperature exploration: 45–65°C, subject to customer research and safety review.
- Battery-powered boiling is explicitly out of V1.
- Do not create a sealed pressure vessel.
- The upper vessel must remain watertight with the base removed.
- The removable joint is not a liquid or pressure boundary.
- A powered dock and hybrid architecture must remain comparison options.
- Do not decide battery voltage, capacity, heater wattage, PCB size or sensor model until the power and thermal budgets justify them.

## REQUIRED WORK

### A. Product definition
Define target customer, user problem, primary use case, non-goals, requirements and acceptance criteria. Separate evidence from assumptions.

### B. Physics and calculations
Show all formulas, units and assumptions for:
- Water energy to target temperature.
- Energy to heat the vessel and other thermal masses.
- Heating time at multiple power levels.
- Estimated efficiency ranges.
- Battery nominal and usable energy.
- Current at each candidate voltage and heater power.
- Warm-hold energy across 0.5 W, 1 W and 2 W heat-loss scenarios.
- Electronics standby energy.
- Estimated runtime with explicit uncertainty.
- Sensitivity analysis.

Never claim that a calculation is a measured result. Explain that sensor temperature at the vessel bottom is not automatically the beverage temperature.

### C. Mechanical architecture
Compare locking alternatives. Draw the vessel, thermal interface, lock, independent enclosure seal, drainage and battery/PCB separation. Identify thermal expansion, material compatibility, contact pressure, seal wear, accidental release and cleaning risks.

### D. Thermal architecture
Explain how a heater couples to the inner vessel without defeating vacuum insulation or heating the battery and outer shell. Compare a thermal island, alternative conductive interface and powered dock. State what requires a physical experiment.

### E. Electrical and embedded architecture
Provide functional blocks, power-path options, control states, sensor locations, fault detection, independent shutdown and battery safety requirements. Do not give an unreviewed circuit a safety approval.

### F. Safety and regulatory work
Create a hazard analysis covering hot liquid, steam, pressure, heater runaway, dry vessel, sensor open/short, MOSFET short, battery overtemperature, charging faults, water ingress, drops, cleaning, children and foreseeable misuse. Research the current South African and international standards that actually apply. Verify editions, status and jurisdiction with authoritative sources.

### G. Manufacturing and cost
Build an editable bill-of-materials template, manufacturing route, tolerance plan, quality gates, yield assumptions, landed-cost model and retail-price scenarios. Mark unknown supplier costs as unknown; never invent quotations.

### H. Brand and market
Research actual current competitors and compare like-for-like capacity, runtime, heating/holding behaviour, cleaning, repairability and price. Check trademark risk as research only. Write truthful product claims and customer interviews.

### I. Development roadmap
Use staged gates:
Captured → Research → Cheap evidence → Architecture decision → Prototype proposal → Prototype test → Safety review → Pilot proposal → Production decision.

Every gate must have:
- Evidence needed.
- Pass/fail criteria.
- Owner decision.
- Money required.
- Safety dependencies.
- What happens if the result fails.

## REQUIRED OUTPUT FORMAT

1. Executive recommendation with strongest objections first.
2. Product requirements and user journey.
3. Architecture alternatives and justified recommendation.
4. Calculations with units and reproducible assumptions.
5. Mechanical cross-section description and part list.
6. Thermal path and heat-loss model.
7. Electrical block diagram and fault-response table.
8. Hazard and failure-mode register.
9. Customer and competitor research with dated citations.
10. South African compliance research list.
11. Preliminary cost model with unknowns visible.
12. Zero-cost work plan for the current stage.
13. Later prototype plan, with safety and spend gates.
14. Decision log and next three highest-value actions.

## NON-NEGOTIABLE RULES

- Do not confuse LocalEats the food-ordering application with THERMORA the physical product. THERMORA is a separate company product.
- Do not claim certification, waterproofing, food safety, production readiness, runtime or performance without evidence.
- Do not invent market sizes, customer demand, suppliers, prices or technical specifications.
- Do not recommend improvised mains wiring, high-current battery builds or unsafe boiling tests.
- Never use the MCU, a Hall sensor or software alone as the only heater safety barrier.
- Never treat a thermal fuse as the complete protection system.
- Do not use a thick generic thermal pad as a substitute for a designed thermal interface.
- Do not let the base form part of the vessel's liquid boundary.
- Every recommendation must say what evidence supports it and what could make it wrong.
- Prefer removing complexity over adding features.
- Keep the founder informed in simple language and do not overwhelm them with unexplained jargon.

Begin by reviewing the project's existing documentation and decision log. Then identify contradictions, update the assumptions register and work on the most valuable zero-cost uncertainty first.
