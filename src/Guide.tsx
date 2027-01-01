import { MonitoringGuide } from './Compare'
import { useSimulation } from './hooks'
import { useRef, useLayoutEffect } from 'react'
import { Icon } from './Icons'
const legend = [
  ['feed', 'Silver line — AC available on this feed.'],
  [
    'loop',
    'White line — selected drive path, including the return. Dots disappear when D1 blocks current.',
  ],
  ['idle', 'Gray line — inactive in this model. It does not imply a safe conductor.'],
  [
    'flow',
    'Moving dots — simplified conventional current, reversed on the negative half-cycle at high speed.',
  ],
  ['shaft', 'Parallel lines — mechanical torque transfer.'],
  ['junction', 'Filled dot — conductors joined.'],
  ['terminal', 'Open circle — terminal or switch contact.'],
  ['open', 'Separated contacts — interrupted path. A red symbol marks the simulated fault.'],
  ['D1', 'Triangle pointing toward a bar — diode. Forward current can pass toward the bar.'],
] as const
export type GuidePage = 'guide' | 'legend' | 'motor'
export function Guide({ page, close }: { page: GuidePage; close: () => void }) {
  const { drive } = useSimulation()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    if (page !== 'guide')
      el.querySelector(page === 'legend' ? '#legendTitle' : '#motorTitle')?.scrollIntoView({
        block: 'start',
      })
    return () => el.close()
  }, [page])
  return (
    <dialog
      id="guide"
      ref={dialog}
      aria-labelledby="guideTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modalTop">
        <h2 id="guideTitle">Reading the circuit</h2>
        <button id="close" onClick={close} className="iconButton" aria-label="Close guide">
          <Icon name="close" />
        </button>
      </div>
      <div className="copy">
        <h3>Workbench controls</h3>
        <p>
          Select a symbol or use the parts list to inspect it. Zoom centers the selected part. Drag to
          pan a magnified view. Press F to focus on the drawing, Esc to return, Space to pause and the
          right arrow to advance one step. The supply switch is independent of playback.
        </p>

        <h3>Graph controls</h3>
        <p>
          Choose Power demand, Waveform or Energy. The expand button opens a larger instrument. Compare
          opens an independent test with both drives. In the existing system choose Waveform, then Motor
          volts to inspect the diode.
        </p>
        <MonitoringGuide />
        {drive ? (
          <>
            <h3>Proposed replacement head</h3>
            <p>
              The AC head keeps the 8 L bowl and four blades. Power passes through the fuse, surge
              protection, EMI filter, inrush limiter, rectifier and active power factor correction (PFC).
              A DC link supplies a three-phase bridge. The controller uses field-oriented control (FOC)
              to regulate motor torque.
            </p>
            <h3>Try the yam test</h3>
            <p>
              Select Yam and Inverter. Stop, then start to see the two-second ramp to 800 W. Switch to
              Heavy duty for a 1,000 W budget or Eco for 400 W. The simulated blade speed falls if the
              budget cannot meet the requested load. The dashed trace marks the ramp limit. The timer
              shows elapsed simulated time. The Wh counter accumulates input energy across starts. Reset
              clears both and replays startup. One step advances 0.1 seconds.
            </p>
            <p>
              Assumed demands are 95 W empty, 300 W for vegetables, 550 W for meat, 850 W for yam and
              1,300 W for dense yam. The input stays within the selected budget. The current readout is
              input watts divided by 220 V and an assumed 0.96 power factor. The 3.5 kVA fraction
              excludes other loads and cannot establish compatibility.
            </p>
            <h3 id="motorTitle">Motor and reduction drive</h3>
            <p>
              The model scales a 1,800 rpm blade target by available power divided by requested power, up
              to full speed. Nominal motor efficiency is 80%. A 4∶1 reduction with 90% efficiency boosts
              torque. Torque appears only near steady speed. White and blue-gray coils illustrate
              opposite magnetic field directions. Animation is slowed for viewing.
            </p>
            <h3>Interruptions</h3>
            <p>
              A jam stops the shaft. Overheat, lid open and a blown fuse inhibit drive. Choose Normal and
              restart manually. After overheating the example requires five seconds of simulated cooling.
              Connecting AC triggers a separate 0.35 s precharge. Resume playback for timers to advance.
              Neither interval specifies safe behavior for real hardware.
            </p>
            <h3 id="legendTitle">Connection and symbol legend</h3>
            <p>
              White paths carry power. Moving dots indicate energy transfer. Silver indicates supply or
              sensing, dashed arrows carry control signals and parallel lines represent the shaft. Dots
              at branches mark connections. The three bridge legs show the phase command signs. Gate
              pulses and switching losses are omitted. The + and − terminals continue across rows on
              narrow screens.
            </p>
            <p>
              This functional diagram groups the electronics by stage. It omits auxiliary supplies,
              isolation, transistor switching, fault thresholds, losses at idle and charging current. The
              load and protection responses are examples, not measurements or a validated FOC
              implementation.
            </p>
          </>
        ) : (
          <>
            <h3>What the photos establish</h3>
            <p>
              The appliance has two handle buttons, a power cord, a removable motor head, a toothed
              coupling and a four-blade spindle. The carton specifies 8 L and two speeds. The label shows
              220 V AC, 50 Hz and the double-square Class II symbol. The printed 8,500 W is unverified.
            </p>
            <h3>What this model assumes</h3>
            <p>
              This is a teaching circuit for one possible brushed universal motor. The photos do not show
              the wiring. The actual unit could use different windings, electronic control or other
              protection. The inspector identifies which features are assumed. References are local to
              this drawing.
            </p>
            <h3>Follow one AC cycle</h3>
            <p>
              Choose Low for half-wave drive through D1 or High for a direct path through S2. The two
              modeled contacts are mutually exclusive. Selecting a speed holds that button until you
              change it. The motor has a series field, so both armature and field currents reverse
              together on High. The shaft continues turning the same way.
            </p>
            <p>
              Under Waveform, choose Motor volts. The voltage traces scroll together over a 40 ms window.
              During playback, earlier samples scroll off the display after switching. With playback
              paused, switching updates both cycles immediately. Probing redraws both cycles with the
              current settings and starts a fresh trace when you resume. Both use the same vertical
              scale. Press Space or select Pause to hold the display or drag to inspect the phase under
              the pointer using the current switch settings. Press Play to resume. Step advances by 30°.
              At 1× playback a 20 ms cycle takes 1.6 seconds. Playback rate changes only the presentation
              clock.{' '}
            </p>
            <h3>Reading the voltages</h3>
            <p>
              The default readings show instantaneous voltage. A 220 V RMS sine wave reaches about 311 V
              at its peak. Select RMS to see the effective voltage over one complete cycle at the current
              settings. The ideal motor branch receives 155.6 V RMS on Low and 220 V RMS on High. The
              traces still show the instantaneous waveforms. These values cannot determine power
              consumption or explain a supply trip.
            </p>
            <p>
              {' '}
              The trace shows ideal supply and applied voltage across the complete motor branch. Moving
              dots show conventional current in a simplified resistive approximation. Motor inductance,
              back EMF, capacitive current and transients are omitted. Coasting and rotation speed are
              illustrative.
            </p>
            <h3 id="motorTitle">Motor detail</h3>
            <p>
              The end view looks down the motor shaft. The highlighted brush faces and commutator bars
              alternate polarity as the current reverses. The pole letters show the reversal of the
              stator field. The contact patches move between bars as the rotor turns. A separate side
              view shows the shaft, a representative bearing, the coupling and the blade stack. These are
              simplified views of a possible motor, with illustrative dimensions and bar count.
            </p>
            <h3>Test a break</h3>
            <p>
              Lid open, Overheat and Fuse blown open individual series elements. These devices are
              hypothetical. Selecting Normal clears the test and releases the buttons. A real blown fuse
              cannot reset itself. Restoring the supply also starts in Off here. The appliance’s actual
              restart behavior is unknown.
            </p>
            <h3 id="legendTitle">Connection and symbol legend</h3>
            <div id="legendList">
              {legend.map(([id, description]) => (
                <div key={id}>
                  {id === 'junction' || id === 'terminal' || id === 'open' || id === 'D1' ? (
                    <Icon name={id} />
                  ) : (
                    <i className={'sample ' + id} />
                  )}
                  {description}
                </div>
              ))}
            </div>
            <h3>Drawing boundary</h3>
            <p>
              V1 represents the external source only. L and N label the conductors for this example. No
              protective earth is drawn because of the Class II marking. The drawing makes no claim about
              actual polarity or insulation integrity. Off does not isolate a plugged-in appliance.
            </p>
          </>
        )}
        <p className="warning">
          This is a functional illustration. Never use it as wiring, safety or repair documentation.
        </p>
      </div>
    </dialog>
  )
}
