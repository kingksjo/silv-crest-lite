import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { Session } from '../session'
import { views, type View } from './model'
import { partInfo, type PartId } from '../parts'
import { makeStage, spots, type System3 } from './stage'
import { loads, modes, type Mode, type Load } from '../controller'
import { Logo } from '../Selector'
import { Icon, type IconName } from '../Icons'
import { clockText } from '../Compare'
import type { Fault } from '../circuit'
const info: Record<View, string> = {
  Exterior: 'Drag to orbit. Select the head or bowl to look inside.',
  Cutaway: 'The front section is removed to show the drive and four blades.',
  Exploded: 'Parts are spaced along the shaft for inspection. Playback is held.',
  Motor: 'The proposed rotor turns four times per blade revolution.',
  Blades:
    'The head and lid are hidden for viewing. Pieces split on blade contact. Motion is illustrative.',
}
const symbols: IconName[] = ['cube', 'section', 'layers', 'engine', 'B1']
const faultNames = {
  Normal: '',
  'Open lid': 'S0',
  Overheat: 'TH1',
  'Blown fuse': 'F1',
  'AC loss': 'AC',
} as const
type Trip = Exclude<Fault, 'JAM'> | 'AC'

function Readout({ s, opt }: { s: Session; opt: boolean }) {
  const m = opt ? s.optimized : s.existing
  const r = m.monitor.read(),
    state = m.getFrame().drive?.state ?? m.circuit.summary
  return (
    <section className={'live3 ' + (opt ? 'proposed3' : '')}>
      <div className="label3">
        <h3>{opt ? 'Optimized' : 'Existing'}</h3>
        <small>{state}</small>
      </div>
      <div className="stats3">
        {[
          [Math.round(r.watts), 'W'],
          [Math.round(r.rpm), 'rpm'],
          [r.torque.toFixed(2), 'N·m'],
          [r.wh.toFixed(2), 'Wh'],
          [(m.motor.rotor.work / 1000).toFixed(2), 'kJ cut'],
          ['+' + m.motor.rotor.temperatureRise.toFixed(1), '°C est.'],
        ].map(([value, unit]) => (
          <span key={unit}>
            {value} <small>{unit}</small>
          </span>
        ))}
      </div>
      {opt ? (
        <label className="select3">
          {s.mode} · {modes[s.mode]} W <Icon name="chevron" />
          <select
            aria-label="Power budget"
            value={s.mode}
            onChange={(e) => s.setMode(e.target.value as Mode)}
          >
            {Object.entries(modes).map(([k, w]) => (
              <option value={k} key={k}>
                {k} · {w} W
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div className="speed3">
          {([1, 2] as const).map((v) => (
            <button
              disabled={s.jammed}
              key={v}
              aria-pressed={s.speed === v}
              onClick={() => s.setSpeed(v)}
            >
              {v === 1 ? 'Low' : 'High'}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
function Hold({ s, trip, setTrip }: { s: Session; trip: Trip; setTrip: (t: Trip) => void }) {
  function set(t: Trip) {
    if (s.running) s.toggleRun()
    if (s.auto) s.setLoad(s.load)
    for (const m of [s.existing, s.optimized]) {
      if (trip === 'AC') m.power()
      if (t === 'AC') {
        m.fault('')
        m.power()
      } else m.fault(t)
    }
    setTrip(t)
    s.setRate(s.rate)
  }
  return (
    <label className="select3">
      {Object.entries(faultNames).find(([, k]) => k === trip)?.[0]} <Icon name="chevron" />
      <select
        value={trip}
        aria-label="Safety condition"
        disabled={s.jammed}
        onChange={(e) => set(e.target.value as Trip)}
      >
        {Object.entries(faultNames).map(([k, v]) => (
          <option value={v} key={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Studio({ back }: { back: () => void }) {
  const [s] = useState(() => new Session(matchMedia('(prefers-reduced-motion: reduce)').matches))
  useSyncExternalStore(s.subscribe, s.version)
  const [system, setSystem] = useState<System3>('Both'),
    [view, setView] = useState<View>('Cutaway')
  const [pins, toggle] = useState(false),
    [detail, showDetail] = useState<[PartId, boolean] | null>(null)
  const [ready, markReady] = useState(false)
  const [trip, setTrip] = useState<Trip>(''),
    [help, show] = useState(false),
    [error, fail] = useState(false)
  const guide = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (help) guide.current?.showModal()
  }, [help])
  const canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<ReturnType<typeof makeStage> | null>(null)
  const held = !!detail || help || view === 'Exploded' || error
  const hold = useRef(held)
  hold.current = held
  const last = useRef(0)
  useEffect(() => {
    let raf = 0
    try {
      stage.current = makeStage(canvas.current!, s, 'Both', setView)
    } catch (e) {
      console.error(e)
      fail(true)
      return
    }
    function loop(t: number) {
      if (!document.hidden && !hold.current && last.current)
        stage.current?.advance(Math.min(0.75, (t - last.current) / 1000))
      if (!last.current) markReady(true)
      last.current = t
      try {
        stage.current?.render()
      } catch (e) {
        console.error(e)
        fail(true)
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      stage.current?.dispose()
      stage.current = null
    }
  }, [s])
  useEffect(() => {
    stage.current?.change(system, view)
    stage.current?.refresh()
  }, [system, view, trip, s.speed, s.load, s.running, pins])
  useEffect(() => showDetail(null), [system, view, pins])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (help) show(false)
        else if (detail) showDetail(null)
        else back()
      }
      if ((e.target as HTMLElement).closest('button,select') || held) return
      if (e.code === 'Space') {
        e.preventDefault()
        s.pause()
      }
      if (e.key === 'ArrowRight') s.step()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [s, held, back, help, detail])
  const lock = s.optimized.drive!
  const locked = trip !== '' || s.jammed || lock.interlocked
  const waiting = trip
    ? 'Clear the condition, then start both drives.'
    : s.jammed
      ? 'Clear the jam, then restart manually.'
      : lock.interlocked
        ? 'Resume time to finish cooling or precharge.'
        : null
  const replay = () => {
    showDetail(null)
    setTrip('')
    s.paused = false
    s.restart(true)
    if (view === 'Exploded') setView('Cutaway')
  }
  return (
    <div className="studio">
      <header>
        <button id="systems" onClick={back} aria-label="Back to systems">
          <Icon name="arrow" />
          <Logo />
          <span>
            Silver Crest<small>3D studio</small>
          </span>
        </button>
        <div className="mode3">
          {(['Existing', 'Both', 'Optimized'] as const).map((k) => (
            <button key={k} aria-pressed={system === k} onClick={() => setSystem(k)}>
              {k}
            </button>
          ))}
        </div>
        <button onClick={() => show(true)} aria-label="3D guide">
          <Icon name="book" />
          <span>Model guide</span>
        </button>
      </header>
      <div className="desk3">
        <div className="stage3">
          <div className="views3">
            {views.map((k, i) => (
              <button key={k} aria-pressed={k === view} onClick={() => setView(k)}>
                <Icon name={symbols[i]} />
                {k}
              </button>
            ))}
          </div>
          <div className="viewport3">
            {!ready && !error && <div className="no3">Preparing the assemblies…</div>}
            <canvas
              ref={canvas}
              aria-label="Interactive processor assembly. Drag to rotate and scroll to zoom."
              tabIndex={0}
            />
            {error && (
              <div className="no3">
                This view requires WebGL 2. Enable hardware acceleration or try another browser.
              </div>
            )}
            {pins &&
              [false, true].map((opt) =>
                system !== 'Both' && (system === 'Optimized') !== opt
                  ? null
                  : spots(view, opt).map(([id]) => (
                      <button
                        key={id + String(opt)}
                        className="spot3"
                        data-spot={id}
                        data-unit={+opt}
                        title={partInfo(id, opt)[0]}
                        onClick={() => showDetail([id, opt])}
                      >
                        {id}
                      </button>
                    )),
              )}
            {detail && (
              <div className="part3">
                <button aria-label="Close component" onClick={() => showDetail(null)}>
                  <Icon name="close" />
                </button>
                <b>
                  {detail[0]} · {partInfo(...detail)[0]}
                </b>
                <small>{partInfo(...detail)[1]}</small>
                <p>{partInfo(...detail)[2]}</p>
              </div>
            )}
            <div className="tools3">
              <button
                title="Component labels"
                aria-label="Component labels"
                aria-pressed={pins}
                onClick={() => toggle(!pins)}
              >
                <Icon name="junction" />
              </button>
              {(['plus', 'fit', 'minus'] as const).map((k, i) => (
                <button
                  key={k}
                  aria-label={['Zoom in', 'Reset camera', 'Zoom out'][i]}
                  onClick={() =>
                    i === 1 ? stage.current?.fit() : stage.current?.scale(i === 0 ? 1.22 : 1 / 1.22)
                  }
                >
                  <Icon name={k} />
                </button>
              ))}
            </div>
          </div>
          <div className="callout3">
            <Icon name="info" />
            {info[view]}
          </div>
          <div className="play3">
            <button
              className="primary3"
              aria-label={s.done ? 'Replay' : s.paused ? 'Resume' : 'Pause'}
              disabled={held}
              onClick={() => (s.done ? replay() : s.pause())}
            >
              <Icon name={s.paused ? 'play' : 'pause'} />
            </button>
            <button aria-label="Advance 0.1 second" disabled={held || s.done} onClick={() => s.step()}>
              <Icon name="step" />
            </button>
            <div className="timeline3">
              <div>
                <b>
                  {s.done
                    ? 'Test complete'
                    : view === 'Exploded'
                      ? 'Inspection'
                      : s.auto
                        ? 'Yam test'
                        : 'Manual'}
                </b>
                <span>{s.jammed ? 'Jam' : s.load}</span>
                <time>{clockText(s.time)}</time>
              </div>
              {s.auto && (
                <div className="progress3">
                  <i style={{ width: (s.time / 23) * 100 + '%' }} />
                  {[3, 9, 15, 20].map((t) => (
                    <span key={t} style={{ left: (t / 23) * 100 + '%' }} />
                  ))}
                </div>
              )}
            </div>
            <label className="rate3">
              {s.rate}×<Icon name="chevron" />
              <select
                aria-label="Playback speed"
                value={s.rate}
                onChange={(e) => s.setRate(+e.target.value as 0.5 | 1 | 2)}
              >
                {[0.5, 1, 2].map((k) => (
                  <option key={k} value={k}>
                    {k}×
                  </option>
                ))}
              </select>
            </label>
            <button className="replay3" onClick={replay} aria-label="Replay yam test">
              <Icon name="reset" />
              <span>Replay test</span>
            </button>
          </div>
        </div>
        <div className="panel3">
          <div className="panelTitle3">
            <h2>Drive monitor</h2>
            <span>{s.paused || held ? 'Held' : 'Live'}</span>
          </div>
          <div className="cards3">
            {system !== 'Optimized' && <Readout s={s} opt={false} />}
            {system !== 'Existing' && <Readout s={s} opt />}
          </div>
          <div className="inputs3">
            <label>Shared load</label>
            <label className="select3">
              {s.load} · {loads[s.load].toFixed(2)} N·m <Icon name="chevron" />
              <select
                aria-label="Shared load"
                disabled={s.jammed}
                value={s.load}
                onChange={(e) => s.setLoad(e.target.value as Load)}
              >
                {Object.keys(loads).map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label>Safety condition</label>
            <Hold s={s} trip={trip} setTrip={setTrip} />
            <div className="act3">
              <button disabled={!s.running && !s.jammed} aria-pressed={s.jammed} onClick={() => s.jam()}>
                {s.jammed ? 'Clear jam' : 'Jam blades'}
              </button>
              <button
                disabled={locked}
                onClick={() => {
                  s.toggleRun()
                  if (s.running && s.paused) s.pause()
                }}
              >
                {s.running ? 'Stop both' : 'Start both'}
              </button>
            </div>
            {waiting && <small>{waiting}</small>}
          </div>
          <p className="basis3">
            Slowed rotation · Modeled values
            <br />
            Existing internals reconstructed. Optimized layout proposed.
          </p>
        </div>
      </div>
      {help && (
        <dialog ref={guide} className="help3" onCancel={() => show(false)}>
          <div className="modalTop">
            <h2>3D model guide</h2>
            <button className="iconButton" aria-label="Close guide" onClick={() => show(false)}>
              <Icon name="close" />
            </button>
          </div>
          <div className="copy">
            <h3>Inspect the assembly</h3>
            <p>
              Drag to orbit, scroll or pinch to zoom. Select a head or bowl to focus on it. The existing
              machine appears first, on the left or above. Toggle component labels in the zoom toolbar to
              inspect individual parts. Both drives use one clock and the same cutting resistance even in
              a single view. Exploded holds time while parts are separated.
            </p>
            <h3>Reconstructed exterior</h3>
            <p>
              The shell, handle buttons, ventilation pattern, bowl, spindle and blade stack follow your
              photos. The lid uses the packaging silhouette. The original rear label reads 8,500 W. This
              marking is unverified. The bowl stamp is a visual approximation. Dimensions, hidden
              mounting points and wire routing are approximate.
            </p>
            <h3>Inside the heads</h3>
            <p>
              The existing cutaway assumes a brushed universal motor, field windings, armature, speed
              diode, brushes and commutator. The proposed head shows a brushless rotor, coils, a 4∶1
              planetary stage and illustrative board packaging. The board groups electrical functions.
              See Schematic in the optimized workbench for terminal connections.
            </p>
            <h3>Read the drive monitor</h3>
            <p>
              Compare electrical Wh at equal cutting work (kJ). The estimated temperature rise above
              ambient uses one assumed thermal mass of 400 J/K per drive. Cooling conductance increases
              from 1.5 W/K at rest to 4.5 W/K at 1,800 blade rpm. Actual winding temperatures and safe
              run times are unknown. Overheat is a separate manual fault.
            </p>
            <h3>Run the test</h3>
            <p>
              Replay starts empty, adds yam at 3 s, increases resistance at 9 s, returns to yam at 15 s
              and locks both shafts at 20 s. Existing power cuts after an assumed 0.5 s. The proposed
              drive stops immediately. A jam reset leaves both off. Choose Normal after a fault, let
              interlocks clear, then restart.
            </p>
            <p>
              Blade motion is slowed for inspection. Each load change places a fresh batch in the bowl.
              Pieces split up to twice on contact with a moving blade. This animation follows the shaft.
              The selected resistance sets the mechanical load. Particle sizes, flow, impact forces and
              food texture are unverified. A hidden lid represents a section view. Operating the physical
              device requires all guards in place.
            </p>
          </div>
        </dialog>
      )}
    </div>
  )
}
