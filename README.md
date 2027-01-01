# Silver Crest 8 L interactive circuit

Open silver-crest.html in a modern browser. The file contains the complete demo and works offline. It has no external scripts, photos or data requests.

## Model scope

The model describes one hypothetical two-speed brushed motor and an ideal AC supply. External photographs establish the physical controls and drive interface. No internal circuitry has been traced. The guide in the app lists assumptions and the limitations of the animation. Do not use this model to repair, wire or rate an appliance.

## Editing

Run `node build.cjs` to rebuild the standalone file after changing the source. No build dependencies are required beyond Node.js.

- `src/template.html` contains the interface, guide and accessible controls.
- `src/style.css` sets the desktop and compact layouts.
- `src/model.js` defines component references, icons, evidence labels and the state of each circuit path.
- `src/drawing.js` draws paths, symbols, the motor end view and the shaft assembly.
- `src/app.js` handles selection, transport, switching, zoom and time integration.

Run `node verify.cjs` from this folder with Playwright and Chromium installed to check layout and interactions and refresh both preview PNGs. Set CHROMIUM_PATH to use a particular browser executable.

## Extending the demonstration

Use the part references as object IDs in a 3D assembly. The circuit and motor view share the same state. The electrical phase controls the voltage and commutator indications. Mechanical angle and normalized speed are independent illustrative variables. The model does not predict physical RPM, energy consumption, faults or inverter compatibility.

## Appearance and trace controls

See DESIGN.md for the matte-black and frost-white palette, type and spacing. Geist is embedded for offline use under the SIL Open Font License in src/fonts/OFL.txt and the built HTML.

Select the panel button beside Components to fold the desktop component list. The upper voltage channel represents the supply and the lower one represents the motor. During playback the last 40 ms of simulated voltage scroll from right to left. Pause freezes the trace. Dragging moves a phase probe under the current settings. Resume starts from that phase. Step advances 30 degrees. The time base and drawing logic for both channels are in src/scope.js.
