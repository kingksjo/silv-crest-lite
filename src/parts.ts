export const groups = [
  ['Supply', ['V1', 'X1', 'C1']],
  ['Protection', ['F1', 'S0', 'TH1']],
  ['Speed control', ['S1', 'D1', 'S2']],
  ['Motor & drive', ['L1', 'M1', 'BR1', 'K1', 'MB1', 'CPL1', 'B1']],
] as const
export const upgradedGroups = [
  ['Input', ['V1', 'F1', 'RV1', 'FL1', 'R1']],
  ['Power conversion', ['U1', 'C2', 'Q1']],
  ['Control', ['U2', 'CS1', 'H1', 'TH1', 'S0']],
  ['Motor & drive', ['M2', 'G1', 'CPL1', 'B1']],
] as const
export const parts = {
  RV1: [
    'Surge suppressor',
    'Proposed',
    'A varistor across the fused input diverts short voltage surges. It cannot prevent supply sag or sustained overload.',
  ],
  FL1: [
    'EMI filter',
    'Proposed',
    'A two-line filter reduces switching noise conducted back to the supply. It passes AC to the precharge stage.',
  ],
  R1: [
    'Inrush limiter',
    'Proposed',
    'The limiter controls charging of the DC bus when AC is connected. Motor soft start is a separate step after the bus is ready.',
  ],
  U1: [
    'Active PFC',
    'Proposed',
    'BR1 and the active power factor correction stage on E02 shape input current as they feed the DC bus. Higher power factor reduces VA at the same input watts.',
  ],
  C2: [
    'DC bus',
    'Proposed',
    'The link capacitor smooths the rectified supply for the three-phase bridge. Its stored energy can remain dangerous after disconnection.',
  ],
  Q1: [
    'Three-phase bridge',
    'Proposed',
    'Three pairs of switching devices drive the U, V and W windings. The controller adjusts the phase currents to regulate torque.',
  ],
  U2: [
    'Motor controller',
    'Proposed',
    'U2 receives line power from U3. The model ramps the limit over two seconds. When cutting resistance rises it reduces speed to stay within the selected budget.',
  ],
  CS1: [
    'Current sensor',
    'Proposed',
    'CS1 and CS2 sense phase currents for torque control. U3 measures real AC input power separately. The displayed AC current is calculated from input watts, voltage and power factor.',
  ],
  H1: [
    'Rotor sensor',
    'Proposed',
    'Rotor angle and speed feedback allow field-oriented control to steer the stator field. A stalled shaft under load triggers a shutdown.',
  ],
  M2: [
    'Brushless motor',
    'Proposed',
    'A permanent-magnet rotor follows the rotating field of three stator windings. Electronic switching replaces the brushes and commutator.',
  ],
  G1: [
    'Reduction drive',
    'Proposed',
    'The example 4∶1 reduction turns four motor revolutions into one blade revolution. With 90% transmission efficiency, blade torque is about 3.6 times motor torque.',
  ],

  V1: [
    'AC source',
    'Nameplate',
    'The external supply is represented by a single sinusoidal source. One 50 Hz cycle takes 20 milliseconds. Its actual waveform was not measured.',
  ],
  X1: [
    'Power cord',
    'Visible',
    'The cord brings power to the detachable motor head. The two terminal circles mark the electrical boundary of the processor. L and N are illustrative conductor labels.',
  ],
  C1: [
    'EMI capacitor',
    'Assumed',
    'An across-line capacitor can limit electrical noise from the brushes. It sits in parallel with the motor circuit. Only voltage is indicated here. Its small reactive current is omitted.',
  ],
  F1: [
    'Input fuse',
    'Assumed',
    'An input fuse can open the circuit during excessive current. The fault selector demonstrates a blown fuse. No current threshold or clearing time is assumed.',
  ],
  S0: [
    'Lid interlock',
    'Assumed',
    'A mechanical switch could interrupt the motor circuit when the head is lifted. The exterior photos cannot establish whether this safety device exists.',
  ],
  TH1: [
    'Thermal switch',
    'Assumed',
    'A normally closed thermal protector could open if the motor overheats. The overheat test opens it directly. Temperature and cooling time are unknown.',
  ],
  S1: [
    'Low button',
    'Button visible',
    'The upper branch represents the first speed button. Closing S1 routes the supply through D1. The actual internal contacts and branch wiring are unknown.',
  ],
  D1: [
    'Speed diode',
    'Assumed',
    'On Low, the diode passes the positive half of each AC cycle and blocks the negative half. On High, S2 bypasses the diode and both halves reach the motor.',
  ],
  S2: [
    'High button',
    'Button visible',
    'The second speed button selects a direct path around D1. The drive receives both halves of the AC waveform. This example releases S1 whenever S2 closes.',
  ],
  L1: [
    'Field winding',
    'Assumed',
    'In a universal motor the field winding is in series with the armature. Reversing the current reverses both magnetic fields, keeping the torque in the same direction.',
  ],
  M1: [
    'Armature',
    'Assumed',
    'This example uses a brushed motor. Brushes feed the rotating commutator, which switches the armature coils as the rotor turns. The motor type has not been verified.',
  ],
  BR1: [
    'Brush pair',
    'Assumed',
    'Spring pressure holds two stationary carbon brushes against the spinning commutator. Their contact faces transfer current into and out of the rotating armature.',
  ],
  K1: [
    'Commutator',
    'Assumed',
    'Insulated copper bars turn under the stationary brushes. This mechanical switching changes which rotor coils carry current as the armature moves.',
  ],
  MB1: [
    'Shaft bearing',
    'Assumed',
    'A bearing supports the rotor shaft and keeps it aligned with the drive. The number, type and position of the actual bearings are unknown.',
  ],
  CPL1: [
    'Coupling',
    'Visible',
    'The toothed socket under the motor head engages the spindle. The twin lines show mechanical transfer. Actual gearing and the shaft speed are unknown.',
  ],
  B1: [
    'Blade assembly',
    'Visible',
    'Four curved blades rotate together at different heights in the bowl. The plan view shows the shaft turning and coasting. Direction, speed and inertia are illustrative.',
  ],
} as const
export type PartId = keyof typeof parts
export const note: Partial<Record<PartId, string>> = {
  V1: 'The upper trace shows the supply voltage.',
  X1: 'Off releases both contacts. It does not unplug the cord.',
  C1: 'The filter is across the input, outside the speed selector.',
  F1: 'Test Fuse blown to disconnect everything downstream.',
  S0: 'Test Lid open to interrupt both speed paths.',
  TH1: 'Test Overheat to open the contact ahead of M1.',
  S1: 'Select I · Low to close the upper contact.',
  S2: 'Select II · High to bypass the diode.',
  D1: 'Use the step button to inspect the blocked half-cycle.',
  L1: 'The field and the armature carry the same current.',
  BR1: 'The brush faces change color with current direction.',
  K1: 'Watch the highlighted copper bars pass under each brush.',
  MB1: 'The outer housing stays still as the shaft rotates.',
  M1: 'The armature rotates inside the field winding.',
  CPL1: 'The marks on the coupling move with the rotor.',
  B1: 'Choose Off to watch the spindle coast to rest.',
}
export const compactNames: Partial<Record<PartId, string>> = {
  RV1: 'Surge guard',
  Q1: 'Phase bridge',
  U2: 'Controller',
  CS1: 'Current',
  H1: 'Rotor sensor',
  M2: 'BLDC motor',
  G1: 'Gearbox',
  R1: 'Inrush limiter',
  C1: 'EMI filter',
  TH1: 'Thermal switch',
  D1: 'Speed diode',
  L1: 'Field coil',
  MB1: 'Bearing',
  B1: 'Blade set',
  CPL1: 'Coupling',
  BR1: 'Brushes',
}
export const motorIds: readonly PartId[] = ['L1', 'M1', 'BR1', 'K1', 'MB1', 'CPL1', 'B1']
export const motorOnly: readonly PartId[] = ['BR1', 'K1', 'MB1']
export type View = 'circuit' | 'motor'
export function partInfo(id: PartId, optimized: boolean) {
  if (optimized) {
    if (id === 'F1')
      return [
        'Input fuse',
        'Proposed',
        'The series fuse interrupts the input during a fault. Electronic current limiting is a separate control function.',
      ] as const
    if (id === 'TH1')
      return [
        'Thermal sensor',
        'Proposed',
        'An overtemperature signal disables drive. Clear the fault and wait for the simulated cooldown before restarting.',
      ] as const
    if (id === 'S0')
      return [
        'Lid interlock',
        'Proposed',
        'Opening S0 inhibits the gate driver through U9 and trips U8. Reclosing the lid does not automatically restart the machine.',
      ] as const
    if (id === 'CPL1')
      return [
        'Coupling',
        'Retained',
        'The proposed head would engage the original blade spindle. The coupling still needs torque and fit testing.',
      ] as const
  }
  return parts[id]
}
export function visible(id: PartId, view: View, optimized = false) {
  if (optimized) return view === 'circuit' || ['M2', 'G1', 'H1', 'CPL1', 'B1'].includes(id)

  return view === 'motor' ? motorIds.includes(id) : !motorOnly.includes(id)
}
