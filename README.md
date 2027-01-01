# Silver Crest 8 L food processor simulator

Open `silver-crest.html` in a modern browser. The React application, drawings, icons, typeface and licenses are embedded in this file. The simulator works offline.

**Quick start** — Extract the ZIP, then double-click [silver-crest.html](silver-crest.html). Open [the asset library](index.html) to browse the completed renders and schematics. The library uses relative links, so keep its folders together.

The simulator runs directly from disk without a server, npm installation or Blender. The 3D workspace uses WebGL 2. A browser with hardware acceleration gives the smoothest motion. On slower computers, select one machine at a time. The [finished renders](renders/) are available on any device with a PNG viewer.

## Project map

| Location | Contents |
| --- | --- |
| [silver-crest.html](silver-crest.html) | Self-contained production app including fonts, interface artwork, simulation and 3D geometry |
| [index.html](index.html) | Offline project library with application shortcuts |
| [engineering](engineering/) | Four-sheet electrical PDF and terminal table |
| [renders](renders/) and [previews](previews/) | Finished Blender images, interface screenshots and demonstration views |
| [models/Blender](models/Blender/) and [models/GLB](models/GLB/) | Three editable scenes and five ready-to-import poses per system |
| [references](references/README.md) | Original uploads, extracted photos and detail views |
| [archive](archive/README.md) | Seven previous simulator versions, unique previews and the preliminary engineering review |
| [src](src/), [test](test/) and [art](art/) | Application source, tests, fonts, licenses, finished WebP artwork and optional creation scripts |

## Local Git setup

The ZIP contains a clean project snapshot, a dependency lockfile, binary file rules and ignore rules. No local Git configuration, remotes, account information or dependency folders are required. To start fresh, open a terminal in the extracted project root.

```sh
git init -b main
git add .
git status --short
git commit -m "Import Silver Crest 8 L simulator and project assets"
```

The original uploads and historical prototypes are included in this snapshot. Review them before publishing to a public repository. The oldest HTML version includes photographs. All individual assets fit in ordinary Git without Git LFS.

## Choose a system

The opening screen offers the reconstructed two-speed processor and a proposed detachable AC replacement head for the same 8 L bowl. Use the arrow next to the Silver Crest name to return. The workbenches keep independent states until reload. Only the open workbench advances. Reset affects the current system.

**Compare live** runs an independent pair of models. You can also use Compare beneath either drawing. Returning to a previous workbench restores its operating state.

**3D studio** opens a synchronized pair of interactive assemblies. Choose Exterior, Cutaway, Exploded, Motor or Blades and enable reference designators in the zoom toolbar. See [the studio guide](STUDIO.md) for controls, modeling assumptions, the Blender scenes and export instructions.

## Compare a shared load

Both systems start with an empty bowl, take yam at 3 s, encounter denser pieces at 9 s and return to the lighter load at 15 s. The blades jam at 20 s and the clock pauses at 23 s. Replay test resets the counters and preserves the selected speed and power budget. Use a load button to take over manually, or New manual test to start over with the current load. After a jam, clear it and start both drives explicitly.

The three graphs share a clock. In the comparison, frost white shows the existing machine and blue shows the proposal.

- **Power demand** overlays modeled input watts for the most recent 30 s. Dotted vertical markers show the workload changes.
- **Waveform** shows two slowed 50 Hz cycles. The top trace shows voltage. The lower traces show input current for the selected operating point. The legend gives RMS values and the probe reads instantaneous values.
- **Energy** integrates real power over time in watt-hours for the full session. A given duration can yield different chopping results. Comparing energy for the same batch requires a common processing endpoint.

Drag the graph to pause and measure, or focus it and use the arrow keys. In the comparison, pin a point on Power demand or Energy and select Waveform to examine both currents at that time. The cards retain the latest operating state. Resume to clear the probe. Use the expand button for a larger plot.

The machines now share one blade resistance table. The cards show blade rpm, drive torque, cutting work and electrical Wh per kJ of cutting work. Energy also shows each machine’s first 5 kJ checkpoint. A slower blade may require more time to deliver equal work. These estimates depend on assumed drive curves and load torque. See [ENGINEERING.md](ENGINEERING.md) for equations, units and limitations.

The jam locks both shafts. The existing branch retains applied voltage until an illustrative cutoff after half a second. The proposed drive inhibits immediately. The waveform assumes a power factor of 0.78 on High, an ideal half-wave current on Low, and 0.96 for the proposed drive. Actual power, jam protection, chopping performance and the cause of the inverter shutdown remain unknown.

**Compare energy** opens an independent calculator. Each example uses average input watts multiplied by minutes and divided by 60. Apparent power is watts divided by power factor. The 1,500 W and 0.70 PF starting values for the existing machine are illustrative. The comparison has no measurements from the physical unit. Try doubling the proposed run time to see how a lower wattage can still cost more energy per batch.

## Optimized system

1. Start with the default Inverter mode and Yam. Watch input rise to 800 W over two simulated seconds. Reset replays startup. Stop and Start preserve the cumulative time and energy counters. The step button advances 0.1 s.
2. Switch from Eco (400 W) through Solar (600 W), Inverter (800 W) and Heavy duty (1,000 W). Try vegetables and dense yam. The white trace is modeled real input and the dashed trace is the active ceiling. The 30 s power chart scrolls during playback.
3. Select the controller, phase bridge or current sensor. Motor detail shows the rotating field, the permanent-magnet rotor, the reduction stage, the coupling and the blades.
4. Select Blade jam. Clear it with Normal and press Start manually. The thermal example also requires five seconds of simulated cooldown after clearing the fault. Restore AC to exercise a separate 0.35 s precharge. The timers require playback or stepping.

### Assumptions behind the optimized readings

The controller is a functional model of a proposed power-limited drive. The controls and display do not simulate individual transistor edges or solve field-oriented control equations. The source is 220 V RMS. The proposed power factor is 0.96. Displayed AC current is real power divided by voltage and power factor. Load percentage divides apparent power by 3,500 VA. This excludes other loads, transients and energy losses in the battery system. Standby and precharge energy are omitted.

Both machines use the same assumed blade inertia, drag and food torque. The controller targets 1,800 blade rpm and limits drive torque using an averaged input-power calculation. A linear startup envelope and 500 W/s increase limit constrain input. The simulated plant omits detailed electromagnetic, thermal and switching behavior.

## Electrical review sheets

Open **Optimized system → Schematic**. Select a component to inspect its logical terminals, then choose a terminal to follow the named net to another component. Use the zoom controls and scroll to inspect small details. Close the drawing to resume the workbench. Print all four sheets or download the terminal list directly from this view.

- [SC8-schematic.pdf](engineering/SC8-schematic.pdf) includes AC input, DC link, bridge and control sheets for review.
- [SC8-terminals.csv](engineering/SC8-terminals.csv) lists 204 logical terminals across 52 component and module references.
- [ENGINEERING.md](ENGINEERING.md) explains preliminary sizing assumptions, open safety questions, limitations and the mechanical energy balance.

The proposed circuit requires component selection, module design, insulation engineering and physical validation before any build. The drawings include hazardous mains and retained DC energy.

## Existing system

1. Start on Low. Open Waveform and choose Motor volts. Select D1 in the component list and watch the motor voltage drop to zero while the input goes negative.
2. Select High. Both halves now reach the motor branch. Open Motor detail to see the field reverse while the shaft continues turning in the same direction.
3. Choose Off to let the blades coast. The AC feed remains connected until you switch off the source.
4. Try Lid open, Overheat or Fuse blown to interrupt the modeled circuit. Choosing Normal releases the speed buttons. This is a demonstration reset.

Select a drawing symbol or a component in the left rail to see its function and the evidence for including it. Zoom centers the selection. Drag the magnified drawing to pan. The focus button expands the drawing. The Legend and Model guide explain the symbols and assumptions.

### Existing system playback and measurements

- Space pauses and resumes when the drawing background is focused. The right arrow advances 30 electrical degrees. F toggles drawing focus and Escape closes an overlay or exits focus. Focused input controls keep their normal keyboard behavior.
- Playback rate changes how quickly you watch the simulation. At 1× a 20 ms AC cycle takes 1.6 seconds. Devices requesting reduced motion start paused.
- The Motor volts scope plots 40 ms of simulated input and motor branch voltage. Switching during playback preserves earlier samples until they scroll away. Switching while paused redraws both cycles for the new settings. Drag the plot to inspect phase under the current settings. Playback resumes from that phase.
- In Motor volts the default readings are instantaneous. RMS shows the steady-state effective voltage for the selected configuration. At 220 V RMS input the ideal half-wave branch gives 155.6 V RMS and the full-wave branch gives 220 V RMS.

### Existing system limits

The processor's exterior and nameplate inform the controls, coupling, blades and supply. The circuit represents one possible universal motor, series field, diode speed control and protective devices. No internal wiring was traced. The external AC source is ideal. Current direction and motion are illustrative. The circuit omits inductance, back EMF, electromagnetic transients and real protection thresholds. Cutting resistance is a prescribed torque. Food fragmentation, blade contact and actual motor losses remain unmeasured. It cannot establish power consumption, diagnose the inverter shutdown or serve as a wiring or repair guide.

## Development

Use Node.js 24 and npm. With a fresh copy of the project, run the following commands in the project directory.

```sh
npm ci
npm run build
npm test
```

`npm run dev` serves the simulator on port 3000 and rebuilds it when source files change. Refresh the browser to load changes. The production build checks TypeScript and bundles a standalone HTML file with esbuild.

Run `npx playwright install chromium` followed by `npm run test:ui` to verify the offline build and refresh the previews for both systems. To use a local browser instead, run `CHROMIUM_PATH=/usr/bin/chromium npm run test:ui` with the path to your executable.

## Architecture

- `src/sheets.ts` holds the component records and terminal connections. `src/Schematic.tsx` renders the interactive SVG sheets and print view. `verify-schematic.cjs` checks navigation and generates the PDF and CSV.

- `src/Selector.tsx` provides the full-screen chooser and comparison. `art/motors.py` creates original studio renders of an illustrative armature and brushless motor. The embedded WebP files are provided. Blender is optional for regenerating them.
- `src/mechanics.ts` integrates both rotors and the energy balance. `src/controller.ts` applies the drive limits and records work checkpoints. `src/DrivePanel.tsx` provides the optimized controls. `src/Brushless.tsx` draws the proposed power stages, control signals and stator.

- `src/session.ts` advances the paired simulators to identical workload boundaries. `src/Compare.tsx` handles synchronized playback and manual tests.
- `src/monitor.ts` synthesizes line current and stores power and energy histories. `src/Plot.tsx` draws the three graphs for the pair and the standalone `src/Instrument.tsx` panels.
- `src/circuit.ts` derives contact positions, energized paths and the ideal voltage function from supply, speed and fault inputs.
- `src/simulation.ts` owns the clock, switch history, probe, current markers and mechanical motion. It has no React dependency.
- `src/hooks.ts` connects the simulation store to React and runs one animation clock. The model guide suspends it.
- `src/parts.ts` is the component register. Each ID ties a symbol to its icon, explanation and evidence label.
- `src/Circuit.tsx`, `src/layout.ts`, `src/Symbols.tsx` and `src/Motor.tsx` render the responsive SVG views. `src/Scope.tsx` draws both channels on one high-resolution canvas.
- `src/main.tsx`, `src/Controls.tsx`, `src/Board.tsx`, `src/Guide.tsx` and `src/Icons.tsx` provide the workbench and navigation. Motion handles UI transitions. See DESIGN.md for styling.
- `test/simulation.test.ts` checks circuit and timing behavior. `verify.cjs` tests the packaged simulator in Chromium. The comparison tests cover clock synchronization, waveform normalization, history retention, energy integration, manual overrides and offline controls.

A future 3D renderer can share the same component IDs and subscribe to the existing Simulator instance. Read `getFrame()` for electrical phase, conduction, shaft angle in degrees and normalized speed. Use `getSettings()` for control state. Keep the clock in the workbench so a view change never resets the machine. Each system has two 2D views. Use the optimized frame’s drive data for its control state, and bladeAngle for the output shaft.
