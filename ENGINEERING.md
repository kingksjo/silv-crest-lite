# SC8 Rev A · Electrical and mechanical design review

**For engineering review only.** These four sheets define candidate power paths, signal interfaces and provisional values for a replacement head. They contain lethal mains and retained DC voltages. Do not build, connect or service equipment from this study. A qualified appliance engineering team must complete component selection, detailed electrical design, protective measures and validation.

## Reading the drawings

The application includes a functional overview and a separate set of electrical sheets. Open **Optimized system → Schematic**. Select any component, select a terminal, then follow the matching net to another part. The terminal CSV uses logical connections. Terminal names do not identify package pins or physical connector positions. The PCB, manufacturer-specific support circuits, footprints and harnesses remain open. Reference designators belong to the proposed head only.

| Sheet | Electrical scope | Key review decision |
| --- | --- | --- |
| E01 | Fuse, surge clamp, metering, EMI network, charge resistor and bypass, bridge, auxiliary rails | Coordinate surge, fuse clearing, component temperature and the bypass sequence. |
| E02 | Boost inductor, switch, shunt, boost diode, storage and bypass capacitors, divider, discharge and supervision | Determine storage, ripple, transient and fault margins from real source and motor requirements. |
| E03 | Six MOSFETs, gate resistors, two phase-current sensors, motor, encoder and thermistor | Establish motor constants, rotor position strategy, peak phase current, switching losses and cooling. |
| E04 | MCU, gate driver, independent fault latch, gate permission logic, guard switch and sealed controls | Verify fail-safe states including controller failure, a stuck switch and loss of sensing. |

The overview groups the rectifier and boost stage as U1. E01 separates BR1 from the controller U1 on E02. Q1 in the overview represents the entire bridge Q1–Q6 on E03. The motor current block CS1 expands into CS1 and CS2. The K1 relay module actuates the normally open K1A bypass. U3 represents an integrated AC power transducer. U4 represents a gate-drive module with internal floating supplies, level shifting and protection. U6–U10 define functional requirements for supervisor and logic circuits. These modules still require internal design or matching catalogue parts and datasheet verification.

**Electrical boundaries.** BUS− is the hazardous rectified return. Both 15V and 3V3 share this live reference even though PS1 has an isolated output. The control rail, motor sensors and buttons require appropriate protection against user contact. No user-accessible data port is implied. The two-wire input depends on a validated insulation system. The AC source remains the only representation of the external backup supply.

## Sizing checks, all provisional

- At 220 V RMS and assumed true power factor 0.96, 800 W corresponds to 3.79 A RMS and 833 VA. At 1,000 W the figures are 4.73 A and 1,042 VA. These figures omit unrelated loads, surge margin and battery limits. The ceiling is a control objective.
- A 390 V link exceeds the 339 V peak of nominal 240 V AC. For 330 µF, stored energy at 390 V is about 25.1 J. A first-order twice-line-frequency ripple estimate at 1 kW, 50 Hz and unity PF is P/(2π f C V) ≈ 24.7 V peak-to-peak. Confirm headroom at high mains, regulation error, capacitor tolerance, ageing and transients.
- The 68 kΩ equivalent bleed network dissipates 2.24 W at 390 V. The nominal RC decay from 390 V to 60 V takes about 42 s. This calculation gives no safe handling time and may fail applicable discharge requirements. Review an active discharge circuit, redundancy and fault monitoring.
- At the 240 V AC crest, a 47 Ω charge resistor gives an idealized initial current of 7.2 A into a discharged bus. Pulse energy, repeated starts, bypass welding, timeout and thermal interruption require verification. The example 0.35 s precharge state in software does not model the electrical transient.
- A 680 µH boost choke at an illustrative 100 kHz yields approximately 1.43 A peak-to-peak ripple at 195 V instantaneous input and 390 V output in ideal continuous conduction. A 50 mΩ shunt produces 0.4 V at 8 A. Check saturation, switching transitions, current-sense thresholds and dissipation. The divider example maps 390 V to 2.50 V. Protection must remain effective on an open divider or failed controller.
- Verify EMC, switch overvoltage, snubbing, gate bias, dead time, peak fault energy, short circuit protection, isolation distances, hot surfaces, blade retention and stopping, restart prevention, ingress and abnormal operation. Establish applicable local requirements including adoption of IEC 60335-1 and IEC 60335-2-14. No certification is implied.

## Control intent and model limits

U3 supplies real line power to U2. A slower power loop would constrain torque demand while fast current control uses CS1, CS2 and H1. The PFC loop regulates the link. The gate permit combines the lid condition, drive request, bus ready and fault latch independently of normal PWM. Actual sampling, metering latency, loop bandwidth, protection timing, sensor errors, jam detection criteria and failure handling require design. Monitor DC link overvoltage during deceleration. Removing gate drive alone cannot guarantee safe blade stopping.

The simulator uses ideal averaged power limiting. It has no transistor switching solver, PFC regulation, controller firmware, thermal solver or source impedance model. Its current waveforms are normalized illustrations. Standby and precharge energy are excluded. The unverified existing machine uses a hypothetical universal motor and diode Low path. Its assumed power factors are 0.78 on High and 1/√2 on Low. A power factor affects VA and current at a given W. It does not multiply the cutting work.

## Mechanical model

All torque, speed and inertia parameters refer to the blade side. One workload table applies to both systems. Values are illustrative and have not been measured on yam or on the appliance.

| Load | Cutting torque (N·m) |
| --- | ---: |
| Empty | 0 |
| Vegetables | 0.85 |
| Meat | 2.10 |
| Yam | 3.40 |
| Dense yam | 5.10 |

With angular speed ω in rad/s, reference speed ω₀ = 60π rad/s and effective inertia J = 0.006 kg·m², the model uses

    T_drag = 0.12 + 0.16 (ω/ω₀)²
    J dω/dt = T_drive − T_cut − T_drag
    P_input = P_fixed + T_drive ω / η + k T_drive²
    W_cut = ∫ T_cut ω dt
    E_input (Wh) = ∫ P_input dt / 3600

| Profile | Torque limit (N·m) | Speed reference (rad/s) | P_fixed (W) | η | k (W/(N·m)²) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Existing Low | 6.8 | 150 | 32 | 0.82 | 25.55 |
| Existing High | 10 | 270 | 45 | 0.82 | 25.55 |
| Proposed | 7 | 60π | 22 | 0.81 | 2 |

The existing drive uses a linear torque curve from stall torque at rest to zero at its free-speed reference. The proposed speed controller requests load plus drag plus J(ω₀ − ω)/0.12, clipped between zero and 7 N·m. This idealization presumes exact load knowledge. The proposed factor 0.81 includes two assumed 90% conversion stages with a 4∶1 reduction. The coefficient k represents additional torque-dependent losses. In particular, the existing High coefficient was chosen to preserve the earlier illustrative 2,600 W stall. Neither curve establishes a physical motor efficiency advantage.

The optimized ceiling ramps from zero to the selected budget in two seconds. Upward input changes are limited to 500 W/s. Below the fixed running loss the available power goes to losses and the drive produces zero torque. A bisection solve limits torque using interval mean speed. Power and motion advance together in steps of at most 1/120 s. The model prevents backwards motion and integrates only moving time during coast-down. Both models start at rest. Rotation and AC phase are slowed for visual inspection.

A hard jam dissipates the remaining rotational energy as impact. Both shafts lock and cutting work stops. The proposal immediately disables torque. The existing drive stays energized at zero speed for an assumed 0.5 s, then releases its speed contact. The High example adds 0.361 Wh during that interval. Clearing the obstruction requires an explicit restart. There is no measured trip curve or overload diagnosis.

## Interpreting the comparison

The default replay follows Empty, Yam, Dense yam, Yam and Jam at 0, 3, 9, 15 and 20 seconds. Energy records time and input Wh when each system first reaches 5 kJ of cutting work. This interpolated checkpoint includes prior startup and idle consumption. The two systems can encounter different durations of each load before reaching the target. The Wh/kJ readout instead uses each machine’s current totals. No comparison of model outputs establishes equal texture, actual savings or Firestar compatibility.

For physical validation, establish a common food mass, piece size, starting temperature and measured final consistency. Measure synchronized real power, VA, RMS and peak current, rpm, torque and temperature under permitted duty cycles. Compare energy and time per finished batch. Use qualified supervised fixtures for fault qualification. Do not deliberately stall a household appliance. Verify supply-side logs separately for the original shutdown.
