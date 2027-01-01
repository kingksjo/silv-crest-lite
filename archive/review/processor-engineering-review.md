# Silver Crest 8 L processor | Preliminary engineering review

**Decision requested** — Is the proposed motor head worth developing, and what evidence is needed to size the drive and establish safe operation?

**Review basis** — Simulator revision `ac48135`, exterior and packaging photographs, and the reported shutdown and recovery of a 3.5 kVA Firestar backup supply after roughly three minutes processing sliced yam. The supply is treated as an external interface. Its exact model, fault history and overload capability are unknown.

**Release status** — Concept review only. No verified appliance wiring, released electrical design, demonstrated energy savings or confirmed supply compatibility.

## What the drawings establish

| Drawing | Supported scope | Unresolved items |
|---|---|---|
| Existing processor | The photos support a corded motor head, two buttons, a toothed coupling and a four-blade assembly. | The series motor, diode speed path, filter, fuse, lid interlock and thermal switch are hypotheses. Verify against the specific unit or matching service documentation. |
| Proposed head | Input protection, controlled charging, active power factor correction, DC bus, three-phase bridge, brushless drive, reduction and feedback form a plausible architecture. | Determine motor and drive ratings, electrical interfaces, energy storage, cooling, mechanical fit, fault protection and manufacturing feasibility. |
| Live comparison | Both scenarios receive the same load labels at the same simulation times. | Electrical demand is assigned separately. Equal chopping output, actual starting current and protection response remain unverified. |

## Findings for the design review

1. **Reconcile the simulated jam.** In the default comparison at 20.1 s, the existing circuit reports an inactive motor and zero applied branch voltage while the monitor reports 2,600 W. See `src/circuit.ts` and `src/monitor.ts`. Use a single state sequence for an energized stall and subsequent cutoff, or show the unknown response explicitly. The proposed drive also receives a scripted jam signal. A prototype needs a measurable detection criterion and a verified shutdown time.
2. **Define what the power limit controls.** The 800 W setting is a software ceiling in the simulation. CS1 shows motor-side feedback. Specify how real AC input power is sensed or estimated, including losses and bus charging, and how the front end and motor controller coordinate. Define averaging time, allowed transient current and independent overcurrent shutdown. Review the precharge bypass control and failure states.
3. **Establish equal work.** Dense yam requests 1,800 W on existing High and 1,300 W before limiting on the proposal. With the 800 W ceiling the simulated blade speed falls to about 1,108 rpm. These are assumptions in `src/monitor.ts` and `src/controller.ts`. Match batch mass, starting piece size and final particle-size distribution. Compare Wh per finished batch, processing time, peak current and sustained VA.
4. **Review safety before hardware.** Define accessible-part insulation, grounding strategy, gate drive and auxiliary supplies, fault shutdown independent of firmware where required, DC bus discharge, thermal protection, lid opening, blade stopping time and restart prevention. Have an appliance safety engineer confirm applicable requirements, including local adoption of IEC 60335-1 and IEC 60335-2-14.

## Evidence to collect before fixing the 3D design

| Owner | Deliverable |
|---|---|
| Appliance engineer | Identify the exact variant, document the internal layout and trace the de-energized unit using qualified personnel. Mark each drawing element confirmed, inferred or proposed. |
| Test engineer | Record voltage, RMS and peak current, real watts, VA, true power factor and Wh through startup and representative processing within the appliance's duty rating. Correlate timestamps with supply and battery logs where available. Avoid deliberate stalls on the household setup. |
| Mechanical engineer | Establish the blade torque and speed range, coupling dimensions, retention and loads, gear ratio, cooling volume, clearances and acceptable noise. Treat the 4∶1 ratio and 1,800 rpm target as provisional. |
| Power electronics and controls engineers | Produce a revision-controlled component-level schematic with rated parts, connector pinouts, power and signal references, sensing and shutdown paths, preliminary bill of materials, loss estimate and verification plan. |

**3D decision** — Proceed with an educational cutaway using clearly marked assumptions. Keep internals and dimensions adjustable. Defer committing to production geometry until the motor, coupling, reduction, board envelope, cooling and safety clearances have been reviewed together.
