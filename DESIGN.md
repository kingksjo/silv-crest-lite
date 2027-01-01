# Silver Crest instrument panel

Treat the circuit and the two traces as the primary working surfaces. Keep a fixed reference rail on the left, controls in a single strip, and the inspector and scope together beneath the drawing. Each region shares an edge with its neighbors.

- Neutral matte surfaces use #0c0c0c for the stage, #121212 for panels and #202020 for controls. Separate them with #303030 rules.
- Use cool silver for the supply, frost white for the active drive, and pink-red for an open fault. Use symbols, labels and line patterns alongside color.
- Use Geist for names and labels. Use a monospaced face with stable digit widths for reference codes, scale marks and readings.
- Base spacing on 4 px increments. Use a 20 px icon field for controls and one shared drawing weight. Reference codes stay aligned. The rail collapses without affecting the electrical model.
- Show supply and drive on aligned, independent axes at the same gain. Preserve past samples on a switch. The animated state and the instrument use one clock. Pausing freezes the display. Dragging places a probe. Preserve reduced-motion start and keyboard control.
