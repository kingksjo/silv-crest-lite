# Silver Crest 8 L · 3D studio

Open the standalone `silver-crest.html` and choose **3D studio**. A current browser with WebGL 2 and hardware acceleration is recommended. The simulator works offline. Appending `#3d` opens the studio directly.

## A first comparison

1. Start with **Both → Cutaway**. The existing design is on the left, or above on a narrow screen. The two drives share one clock and one load schedule. Changing the camera or hiding a machine keeps both calculations running.
2. Choose **Blades** as yam enters at 3 s. Watch how the two machines respond to the higher resistance at 9 s. The lighter load returns at 15 s. Select **Motor** to compare the direct drive with the proposed 4∶1 reducer.
3. At 20 s the obstruction locks both shafts. Watch blade speed and electrical demand separately. The reconstructed branch remains energized for an assumed 0.5 s. The proposed controller inhibits drive immediately. The test holds at 23 s. **Clear jam** releases the obstruction and leaves the motors off. Start both explicitly to resume.
4. Pause and advance by 0.1 s for a closer look. **Exploded** holds the clock during inspection. Switch back to **Cutaway** to reassemble. **Replay test** resets the counters and retains your speed and power budget. With reduced motion enabled, press play to start.
5. For a manual trial, change **Shared load**, choose the existing speed and the proposed power budget. Test an open lid, overheat, blown fuse or AC loss. Restore **Normal**, allow any interlock to clear, then start again. These are software scenarios. Keep the real machine guarded.

Drag to orbit, scroll or pinch to zoom, and select the motor head or bowl to isolate it. The component-label button above the zoom controls opens reference designators. Select a designator to see its function and evidence basis. The **Model guide** explains assumptions. Space toggles playback and the right arrow steps when the canvas has focus.

The studio creates a fresh session when opened. Use **Compare live** on the selection screen for synchronized power, waveform and energy plots, including the 5 kJ checkpoint. The optimized workbench contains the electrical schematic.

## What the model represents

| Feature | Evidence and interpretation |
| --- | --- |
| Exterior | The reference photographs inform the brushed sleeve, vents, arched handle, paired buttons, rear lead, coupler, grips, rim, bowl, stepped spindle and four curved blades. The lid follows the box illustration. The stamp and label are simplified. The original 8,500 W marking is unverified. |
| Existing head | A reconstruction using a brushed universal motor, diode speed selection, field coils, armature, commutator, brushes, cooling fan and direct output. No internal teardown was available. |
| Proposed head | A concept using a three-phase brushless motor, power electronics and a planetary stage. A fixed 36-tooth ring and 12-tooth sun give four motor turns per carrier turn. Board parts show functional groups. Wire paths, bearing fits, clearances and heat sinking require design validation. |
| Food and time | Rotation slows to 190 displayed degrees per second at 1,800 blade rpm. Each load change supplies a new illustrative batch. Pieces receive impulses near either blade plane and divide up to twice, conserving their approximate total volume. This visualization does not predict particle size, texture, yield or jam probability. The jam is scheduled or triggered manually. |
| Electrical demand | Torque, shaft speed, cutting work and watt-hours come from the same drive models as the graphs. The selected blade resistance is independent of rendered particles. Compare Wh at equal cutting work. Equal elapsed time can represent different work. |
| Heat | The estimate is a bulk rise above ambient. Electrical input less motor shaft work supplies heat. Both heads assume 400 J/K and cooling of 1.5 W/K plus 3 W/K times blade speed divided by 1,800 rpm. Each time step uses exponential cooling. Mechanical drag and jam impact are tracked separately. The estimate cannot establish winding temperature, duty cycle or a safe trip threshold. |

Dimensions are proportional estimates. The nominal model stands about 0.394 m high. The 8 L designation comes from the product. Capacity, material grade, protective devices and motor parameters have not been verified. These are visualization assets for discussion. Manufacturing, mains wiring and safety certification require separate engineering work. No measurements of the Firestar inverter or the processor under load were available. The cause of the shutdown remains undetermined.

## Asset guide

- **renders/** contains the exterior paired with the proposed cutaway, both cutaways together, and both exposed drive units. Existing is left in every image.
- **models/Blender/** contains three editable, lit Cycles scenes created with Blender 4.3.2. Select the active camera for the render composition. Units use 0.1 m per Blender unit. The scene files and renders are static studies. The interactive animation runs in the HTML file.
- **models/GLB/** contains five static poses for each design. Each file contains the geometry visible in its pose, with the source millimetres scaled to metres at the root. Assemblies group meshes by material. The interactive version adds procedural lettering, a lighting environment, contact shadows, labels and food. Minor grip, coupling and gear details were refined after the Blender studies.
- **Source** includes the parametric geometry, playback, tests, engineering notes and rendering scripts. All source and assets are included in this folder.

## Optional developer workflow

Use Node.js with TypeScript stripping support (22.18 or newer). From the source root, run `npm ci`, `npm run build` and `npm test`. Run `npm run dev` to serve the viewer on port 3000. Set `CHROMIUM_PATH` to your Chromium executable or install the Playwright browser, then run `npm run test:ui`.

Run `node art/export.mjs` to create the ten GLB snapshots in `generated/`. Render with `blender -b -t 4 -P art/studio.py -- hero`. Replace `hero` with `cutaway` or `motor` for the alternate compositions. The hero script expects Liberation Serif Bold at the Linux path in the script. Append `test` for a fast render without saving a scene file. Use a separate output directory for experiments if you want to keep earlier results.
