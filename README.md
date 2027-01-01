# Silver Crest 8 L food processor simulator

Open `silver-crest.html` in a modern browser. The React application, drawings, icons, typeface and licenses are embedded in this file. The simulator works offline.

## Choose a system

The opening screen offers the reconstructed two-speed processor and a proposed detachable AC replacement head for the same 8 L bowl. Use the arrow next to the Silver Crest name to return. The two simulations keep independent states until reload. Only the open workbench advances. Reset affects the current system.

**Compare energy** opens an independent calculator. Each example uses average input watts multiplied by minutes and divided by 60. Apparent power is watts divided by power factor. The 1,500 W and 0.70 PF starting values for the existing machine are illustrative. The comparison has no measurements from the physical unit. Try doubling the proposed run time to see how a lower wattage can still cost more energy per batch.

## Optimized system

1. Start with the default Inverter mode and Yam. Watch input rise to 800 W over two simulated seconds. Reset replays startup. Stop and Start preserve the cumulative time and energy counters. The step button advances 0.1 s.
2. Switch from Eco (400 W) through Solar (600 W), Inverter (800 W) and Heavy duty (1,000 W). Try vegetables and dense yam. The white trace is modeled real input and the dashed trace is the active ceiling. The 10 s chart scrolls during playback.
3. Select the controller, phase bridge or current sensor. Motor detail shows the rotating field, the permanent-magnet rotor, the reduction stage, the coupling and the blades.
4. Select Blade jam. Clear it with Normal and press Start manually. The thermal example also requires five seconds of simulated cooldown after clearing the fault. Restore AC to exercise a separate 0.35 s precharge. The timers require playback or stepping.

### Assumptions behind the optimized readings

The controller is a functional model of a proposed power-limited drive. The controls and display do not simulate individual transistor edges or solve field-oriented control equations. The source is 220 V RMS. The proposed power factor is 0.96. Displayed AC current is real power divided by voltage and power factor. Load percentage divides apparent power by 3,500 VA. This excludes other loads, transients and energy losses in the battery system. Standby and precharge energy are omitted.

At full speed the assumed requests are 95 W empty, 300 W vegetables, 550 W meat, 850 W yam and 1,300 W dense yam. A linear startup envelope and 500 W/s increase limit constrain demand. The model reduces target blade speed from 1,800 rpm in proportion to available power when demand exceeds the ceiling. An illustrative 4∶1 gearbox, 80% motor efficiency and 90% transmission efficiency give an approximate steady-state blade torque. The Wh counter integrates modeled input over simulated run time. This cannot predict finished food consistency, overload thresholds or compatibility with a particular inverter.

## Existing system

1. Start on Low. Select D1 in the component list and watch the motor voltage drop to zero while the input goes negative.
2. Select High. Both halves now reach the motor branch. Open Motor detail to see the field reverse while the shaft continues turning in the same direction.
3. Choose Off to let the blades coast. The AC feed remains connected until you switch off the source.
4. Try Lid open, Overheat or Fuse blown to interrupt the modeled circuit. Choosing Normal releases the speed buttons. This is a demonstration reset.

Select a drawing symbol or a component in the left rail to see its function and the evidence for including it. Zoom centers the selection. Drag the magnified drawing to pan. The focus button expands the drawing. The Legend and Model guide explain the symbols and assumptions.

### Existing system playback and measurements

- Space pauses and resumes when the drawing background is focused. The right arrow advances 30 electrical degrees. F toggles drawing focus and Escape closes an overlay or exits focus. Focused input controls keep their normal keyboard behavior.
- Playback rate changes how quickly you watch the simulation. At 1× a 20 ms AC cycle takes 1.6 seconds. Devices requesting reduced motion start paused.
- The scope plots 40 ms of simulated input and motor branch voltage. Switching during playback preserves earlier samples until they scroll away. Switching while paused redraws both cycles for the new settings. Drag the plot to inspect phase under the current settings. Playback resumes from that phase.
- The default readings are instantaneous. RMS shows the steady-state effective voltage for the selected configuration. At 220 V RMS input the ideal half-wave branch gives 155.6 V RMS and the full-wave branch gives 220 V RMS.

### Existing system limits

The processor's exterior and nameplate inform the controls, coupling, blades and supply. The circuit represents one possible universal motor, series field, diode speed control and protective devices. No internal wiring was traced. The external AC source is ideal. Current direction and motion are illustrative. The model omits inductance, back EMF, transients, food load and real protection thresholds. It cannot establish power consumption, diagnose the inverter shutdown or serve as a wiring or repair guide.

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

- `src/Selector.tsx` provides the full-screen chooser and comparison. `art/motors.py` creates original studio renders of an illustrative armature and brushless motor. The embedded WebP files are provided. Blender is optional for regenerating them.
- `src/controller.ts` models the proposed drive. `src/DrivePanel.tsx` displays the time series and instruments. `src/Brushless.tsx` draws the proposed power stages, control signals and stator.

- `src/circuit.ts` derives contact positions, energized paths and the ideal voltage function from supply, speed and fault inputs.
- `src/simulation.ts` owns the clock, switch history, probe, current markers and mechanical motion. It has no React dependency.
- `src/hooks.ts` connects the simulation store to React and runs one animation clock. The model guide suspends it.
- `src/parts.ts` is the component register. Each ID ties a symbol to its icon, explanation and evidence label.
- `src/Circuit.tsx`, `src/layout.ts`, `src/Symbols.tsx` and `src/Motor.tsx` render the responsive SVG views. `src/Scope.tsx` draws both channels on one high-resolution canvas.
- `src/main.tsx`, `src/Controls.tsx`, `src/Board.tsx`, `src/Guide.tsx` and `src/Icons.tsx` provide the workbench and navigation. Motion handles UI transitions. See DESIGN.md for styling.
- `test/simulation.test.ts` checks circuit and timing behavior. `verify.cjs` tests the packaged simulator in Chromium.

A future 3D renderer can share the same component IDs and subscribe to the existing Simulator instance. Read `getFrame()` for electrical phase, conduction, shaft angle in degrees and normalized speed. Use `getSettings()` for control state. Keep the clock in the workbench so a view change never resets the machine. Each system has two 2D views. Use the optimized frame’s drive data for its control state, and bladeAngle for the output shaft.
