# THERMORA — Engineering architecture and first-principles calculations

**Revision:** 0.1  
**Date:** 14 December 2026  
**Status:** Desk-study only; no physical measurements exist

## 1. Executive engineering position

The detachable smart base is a plausible product architecture, but the current concept tries to solve several hard problems simultaneously: heat transfer through a vacuum-insulated vessel, compact battery energy storage, a wet/dry mechanical interface, repeatable twist-lock alignment, and consumer-appliance safety.

The V1 investigation should prioritise **maintaining temperature**, not boiling water from a cold start.

The architecture must remain open until heat loss, usable battery energy, vessel geometry and customer need are better understood.

## 2. Heat required to warm 500 mL of water

For water:

- Assumed volume: 0.500 L.
- Approximate mass: 0.500 kg.
- Specific heat capacity: 4,186 J/(kg·°C).
- Assumed starting temperature: 25°C.

Energy equation:

Q = m × c × change in temperature

Convert joules to watt-hours by dividing by 3,600.

### 25°C to 55°C

Temperature increase = 30°C.

Q = 0.5 × 4,186 × 30 = 62,790 J.

62,790 / 3,600 = **17.44 Wh of heat**.

This excludes the stainless-steel vessel, heater plate, electronics and heat lost to the surroundings.

### 25°C to 95°C

Temperature increase = 70°C.

Q = 0.5 × 4,186 × 70 = 146,510 J.

146,510 / 3,600 = **40.70 Wh of heat**.

### 25°C to 100°C

Temperature increase = 75°C.

Q = 0.5 × 4,186 × 75 = 156,975 J.

156,975 / 3,600 = **43.60 Wh of heat**.

These values are thermodynamic energy requirements, not battery specifications or measured product performance.

## 3. Heating-time examples

Ideal time is energy divided by power. Actual time is longer because the heater is not 100% efficient and the system also heats metal and loses heat.

For 25°C to 55°C, using the water-only 17.44 Wh result:

| Electrical input power | Ideal water-only time |
|---:|---:|
| 20 W | 52.3 minutes |
| 30 W | 34.9 minutes |
| 45 W | 23.3 minutes |
| 60 W | 17.4 minutes |
| 100 W | 10.5 minutes |

At an illustrative 75% electrical-to-water efficiency, a 60 W input would take about 23.3 minutes for the water-only calculation. Vessel heating and losses increase this further.

For 25°C to 100°C, the ideal water-only time at 60 W is about 43.6 minutes. At 75% illustrative efficiency it is about 58.1 minutes, before vessel heating and other losses.

**Interpretation:** USB-C power may make slow controlled warming plausible, but a small battery is a poor match for repeated room-temperature-to-boiling use. Do not advertise boiling or kettle performance.

## 4. Battery energy reality

Battery nominal energy is approximately:

E = nominal voltage × amp-hour capacity.

Example only: a 2S pack at 7.4 V nominal and 5 Ah has:

7.4 × 5 = **37 Wh nominal**.

That is not 37 Wh guaranteed at the heater. Reserve, voltage sag, conversion losses, cell temperature, battery ageing, protection cut-offs and the actual discharge rate reduce usable energy.

For illustration only, assume:
- 80% of nominal energy is available to the system.
- 90% conversion efficiency from battery energy to heater energy.

Then estimated heater energy is:

37 × 0.80 × 0.90 = **26.64 Wh**.

The 25°C-to-55°C water-only warm-up already requires 17.44 Wh, before heating the vessel or replacing heat loss. That leaves little margin for a full warm-up plus long hold. The example is not a recommendation to select a 2S pack.

At 7.4 V nominal:
- 30 W requires about 4.1 A ideally.
- 60 W requires about 8.1 A ideally.
- 100 W requires about 13.5 A ideally.

Actual current is higher when voltage sags or conversion losses are present. This illustrates why high-power battery heating creates demanding cell, wiring, connector, switching and thermal requirements.

Do not select a battery, BMS or fuse from these examples alone. A qualified battery design must use the actual heater, operating envelope, cell data, pack construction and protection analysis.

## 5. Warm-hold energy scenarios

Warm-hold energy is governed by heat escaping from the vessel, not simply by the 500 mL water mass.

Until the actual vessel is measured, use scenarios rather than pretending to know its thermal loss.

| Assumed average heat loss | Heat needed over 4 hours | Electrical energy at 85% illustrative efficiency |
|---:|---:|---:|
| 0.5 W | 2 Wh | 2.35 Wh |
| 1.0 W | 4 Wh | 4.71 Wh |
| 2.0 W | 8 Wh | 9.41 Wh |

These scenarios exclude display, MCU and standby consumption. They are not a claim about the heat loss of a commercial vacuum flask.

A 0.1 W average electronics load adds 0.4 Wh over four hours. Actual electronics consumption must be measured or calculated from a defined circuit.

The central question is therefore not “How large a battery can fit?” It is “What is the measured heat loss of the chosen vessel, and how much active warming is really needed?”

## 6. Thermal system architecture options

Keep at least three architectures alive during the desk study:

### Option A — Battery warm-hold base
The removable base contains battery, heater, controls and display. The user fills the flask with a hot beverage; the base compensates for measured thermal loss.

Advantages:
- Most portable interpretation of the original concept.
- No dock required during normal use.

Difficulties:
- Battery volume, mass, heat isolation and safety.
- High current if the product also attempts fast warm-up.
- More complicated charging and ingress protection.

### Option B — Powered heating dock
A dock supplies most heating power while the vessel remains a passive insulated container. A small battery may be omitted or reserved for low-power functions.

Advantages:
- Reduces or removes the need for a large battery.
- Easier to provide sustained heating at a desk.

Difficulties:
- Less portable.
- Adds a second product assembly.
- Dock stability, cable and user workflow require validation.

### Option C — Hybrid
A dock provides warm-up or high-power operation; a smaller battery provides limited warm-hold away from the dock.

Advantages:
- Could balance desk performance and portability.

Difficulties:
- More system states and charging complexity.
- More expensive to validate.

**Current recommendation:** investigate Option A as the core concept and compare it against B before deciding. Do not freeze the battery architecture yet.

## 7. Vessel and heat-transfer architecture

A conventional vacuum flask deliberately reduces heat transfer between its inner and outer walls. A heater at the bottom of the base cannot be assumed to transfer heat efficiently into the liquid.

The design needs a deliberate thermal path to the inner vessel without creating an uncontrolled hot bridge to the outside shell or electronics.

Questions for engineering:
- How does the inner-vessel bottom couple to an external contact surface?
- Does the thermal contact compromise the vacuum boundary?
- Is there a metal-to-metal thermal island or another engineered interface?
- How is the hot interface insulated from the battery and PCB?
- How is contact pressure maintained after repeated twist cycles?
- How does the design handle expansion, contraction and manufacturing tolerances?

Do not use a generic vacuum flask drawing as proof that a heater can be fitted without affecting insulation. The actual vessel construction must be designed with its manufacturer or a qualified thermal/mechanical engineer.

## 8. Mechanical interface concept

Separate the following functions:

1. **Liquid boundary:** permanently sealed upper vessel. It remains watertight with the base removed.
2. **Mechanical retention:** bayonet or other positive lock carries the structural load.
3. **Thermal coupling:** controlled contact force between heater and vessel interface.
4. **Electronics enclosure:** an independent sealed base that is not part of the liquid chamber.

A three-lug bayonet with positive end stops and an anti-rotation detent is a promising hypothesis, not a final design.

The removable joint should be treated as a dry interface. Do not design an O-ring at the base joint as the primary liquid seal. A gasket may protect the electronic enclosure from splashes, but the vessel itself must contain the beverage independently.

Critical geometry to determine later:
- Insertion and rotation clearance.
- Lug engagement depth.
- End-stop geometry.
- Lock-state sensing position.
- Seal compression and groove tolerances.
- Contact flatness and allowable gap.
- Drainage paths and debris tolerance.
- User unlock torque and accidental release resistance.

## 9. Sensors and controls

Potential measurement locations:
- Heater plate temperature.
- Vessel-bottom/interface temperature.
- Battery-pack temperature.
- Independent calibrated probe in the beverage during validation.

The vessel-bottom temperature is not automatically the bulk liquid temperature. A calibration model must be established across different fill volumes, starting temperatures, target settings, orientations and ambient conditions.

Firmware must detect open/short sensor faults, implausible readings, missing vessel, incomplete lock, watchdog reset, brownout and abnormal heating rate. Heater shutdown must not depend on the MCU alone.

## 10. Electrical architecture — concept only

Functional blocks:
1. USB-C input and negotiated power management.
2. Battery pack, cell protection and charger (if a battery is retained).
3. Heater power switching.
4. Independent hardware temperature/power interruption.
5. MCU and temperature sensing.
6. Display and user controls.
7. Mechanical lock interlock.

Design reviews must consider:
- Heater current and connector ratings.
- MOSFET safe operating area and switching losses.
- Trace and copper temperature rise.
- Battery cell limits, matching and balancing.
- Overcurrent, overvoltage, undervoltage and reverse-polarity conditions.
- Charging temperature limits.
- Independent thermal cutoff.
- Input protection and ESD.
- Creepage, clearance and insulation for any mains-connected dock.
- Fault response when a switch fails short.
- Water ingress and condensation.

Do not fabricate or energise a heater/battery/mains circuit from this conceptual block list.

## 11. Pressure and liquid safety

V1 should not be a sealed boiling vessel. Heating near boiling in a closed bottle can create pressure and scald hazards. A vent is a safety-critical engineered feature, not simply a hole in the cap.

The simplest first-generation product is a warm-hold appliance filled with an already-hot drink, with no boiling function and no pressure-generating operating mode. The lid, venting and permissible temperature range still require professional review and appropriate testing.

## 12. Safety and standards research

Standards to investigate with a qualified compliance laboratory include:
- IEC 60335-1, general household electrical appliance safety.
- IEC 60335-2-15, particular requirements for appliances for heating liquids.
- IEC 62133-2, portable sealed lithium-ion cells and batteries.
- Applicable IEC 60529 ingress-protection testing if an IP claim is intended.
- Applicable food-contact material and product requirements.
- South African NRCS compulsory specifications and SANS adoptions that apply to the final product.

This is a research list, not a determination of which edition, national adoption or approval route legally applies. Confirm the product classification and current South African requirements before any sale.

## 13. Engineering conclusion

The core concept is plausible, but the battery, thermal interface and modular sealing architecture are unresolved. The strongest V1 hypothesis is a pre-heated beverage warm-hold bottle with a replaceable independently sealed vessel and a reusable base. The most valuable next evidence is measured passive heat loss from a reference vessel and a validated heat-transfer design—not a custom PCB.
