import { useEffect, useLayoutEffect, useState, useSyncExternalStore, useRef } from 'react'
import { Session } from './session'
import { Logo, Comparison, motors } from './Selector'
import { Icon } from './Icons'
import { factors, type Reading } from './monitor'
import { modes, loads, workTarget, type Mode, type Load } from './controller'
import { GraphTabs, Plot, type Graph } from './Plot'
import type { PlaybackRate } from './simulation'
import { useMedia } from './hooks'

export function MonitoringGuide() {
  return (
    <>
      <h3>One workload, two models</h3>
      <p>
        The replay starts with an empty bowl. It adds yam at 3 s, dense yam at 9 s, lighter resistance at
        15 s and a jam at 20 s. It pauses at 23 s. Choosing a load or stopping the motors switches to
        manual control. Replay starts a fresh test with your selected speed and budget.
      </p>
      <h3>One blade load</h3>
      <p>
        Both drives encounter the same assumed cutting torque and blade inertia (0.006 kg·m²). The blade
        accelerates when drive torque exceeds cutting torque and drag. Each drive can reach a different
        speed.
      </p>
      <table>
        <thead>
          <tr>
            <th>Load</th>
            <th>Cutting torque</th>
            <th>At 1,800 rpm</th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(loads) as Load[]).map((l) => (
            <tr key={l}>
              <td>{l}</td>
              <td>{loads[l].toFixed(2)} N·m</td>
              <td>{Math.round(loads[l] * 60 * Math.PI)} W</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Cutting work integrates cutting torque times blade speed in radians per second. Empty running
        contributes no cutting work. Wh/kJ compares electrical energy per unit of cutting work. Energy
        captures elapsed time and Wh when each shaft first delivers 5 kJ to the food, including
        electricity spent starting and idling. Neither work nor elapsed time measures food consistency.
      </p>
      <h3>Input power and stalls</h3>
      <p>
        Input power covers drive torque times angular speed, conversion losses, a torque-squared loss and
        fixed running losses. The existing drive follows an assumed torque–speed curve. The proposed
        drive targets 1,800 rpm and limits torque to stay inside a two-second power ramp. Model
        coefficients are provisional.
      </p>
      <p>
        A jam locks both shafts. The proposed bridge disables immediately. Existing High remains
        energized for an assumed 0.5 s at zero speed, dissipating 2,600 W as loss. Its speed contact then
        releases. Low has less stall torque. Clear the jam and restart manually. Protection timing and
        actual stall power are unknown.
      </p>
      <h3>Waveform</h3>
      <p>
        The upper channel is the shared 220 V RMS, 50 Hz supply. The lower channel shows line current in
        amperes on the same time axis. A 40 ms window sweeps slowly to reveal phase and distortion. The
        two cycles use the selected operating point. They are synthesized illustrations.
      </p>
      <p>
        High assumes 0.78 power factor. Low uses a resistive half-wave example with PF ≈ 0.71. The
        proposed active PFC stage assumes 0.96. High and PFC currents include a lagging component and
        third harmonic. The displayed amperes are RMS. VA equals input watts divided by power factor.
      </p>
      <h3>Energy and time</h3>
      <p>
        Energy integrates real input power in watt-hours. Drag on a plot to pause and inspect a sample.
        In live comparison, pick a point on Power demand or Energy and switch to Waveform to inspect both
        currents at that time. The cards stay at the end of the recorded trace. Resume to release the
        probe. Power shows the last 30 s and energy covers the full run. A lower total for the same time
        does not establish savings for equal chopping results. Neither model predicts a backup supply
        trip.
      </p>
    </>
  )
}
function Info({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      id="assumptions"
      ref={ref}
      onCancel={close}
      aria-labelledby="about"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modalTop">
        <h2 id="about">Model assumptions</h2>
        <button className="iconButton" onClick={close} aria-label="Close assumptions">
          <Icon name="close" />
        </button>
      </div>
      <div className="copy">
        <MonitoringGuide />
      </div>
    </dialog>
  )
}
export function clockText(t: number) {
  const n = Math.floor(t * 10 + 1e-6)
  return (
    String(Math.floor(n / 600)).padStart(2, '0') +
    ':' +
    String(Math.floor(n / 10) % 60).padStart(2, '0') +
    '.' +
    (n % 10)
  )
}
export const displayPF = (r: Reading) => (r.watts ? factors[r.profile].toFixed(2) : '—')
function Panel({ session: s, opt }: { session: Session; opt: boolean }) {
  const machine = opt ? s.optimized : s.existing
  const m = machine.monitor.read()
  const state = opt
    ? machine.getFrame().drive!.state
    : s.jammed
      ? m.watts
        ? 'Stalled'
        : 'Assumed cutoff'
      : !s.running
        ? 'Stopped'
        : s.time < 0.7
          ? 'Starting'
          : 'Running'
  return (
    <section
      className={'machine ' + (opt ? 'blue' : '')}
      aria-label={opt ? 'Optimized system' : 'Existing system'}
    >
      <div className="machineHeading">
        <img src={motors[opt ? 1 : 0]} alt="" />
        <div>
          <h3>{opt ? 'Optimized' : 'Existing'}</h3>
          <small>{state}</small>
        </div>
        {opt ? (
          <label className="pickBudget">
            {s.mode} · {modes[s.mode]} W<Icon name="chevron" />
            <select
              id="pairMode"
              aria-label="Optimized budget"
              value={s.mode}
              onChange={(e) => s.setMode(e.currentTarget.value as Mode)}
            >
              {(Object.keys(modes) as Mode[]).map((k) => (
                <option key={k} value={k}>
                  {k} · {modes[k]} W
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="pickSpeed">
            {([1, 2] as const).map((i) => (
              <button key={i} onClick={() => s.setSpeed(i)} aria-pressed={s.speed === i}>
                {i === 1 ? 'Low' : 'High'}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="machineData">
        {[
          ['Input power', Math.round(m.watts), 'W'],
          ['Current', m.amps.toFixed(2), 'A'],
          ['Blade speed', Math.round(m.rpm), 'rpm'],
          ['Energy', m.wh.toFixed(3), 'Wh'],
        ].map(([name, value, unit], i) => (
          <div key={name}>
            {name}
            <b data-stat={i}>
              {value}
              <em>{unit}</em>
            </b>
          </div>
        ))}
      </div>
      <div className="workReadout">
        <span>
          Cutting work <strong>{(m.work / 1000).toFixed(2)} kJ</strong>
        </span>
        <span title="Electrical energy per kilojoule of cutting work">
          {m.work >= 100 ? ((1000 * m.wh) / m.work).toFixed(3) + ' Wh/kJ' : '— Wh/kJ'}
        </span>
        <span>Drive {m.torque.toFixed(2)} N·m</span>
        <span>PF {displayPF(m)}</span>
      </div>
    </section>
  )
}
export function Compare({ session: s, back }: { session: Session; back: () => void }) {
  useSyncExternalStore(s.subscribe, s.version)
  const [graph, setGraph] = useState<Graph>('Power demand')
  const [expanded, expand] = useState(false)
  const [selection, measure] = useState<number | null>(null)
  useLayoutEffect(() => {
    if (!s.paused) measure(null)
  }, [s.paused])
  useLayoutEffect(() => {
    measure(null)
  }, [s.running, s.jammed, s.mode, s.speed, s.load])
  const [info, show] = useState<'help' | 'calc' | null>(null)
  const small = useMedia('(max-width:600px)')
  const [revision, restart] = useState(0)
  useEffect(() => {
    if (info || s.paused) return
    let req = 0,
      last = performance.now()
    function loop(t: number) {
      if (!document.hidden) s.tick(Math.min((t - last) / 1000, 0.2))
      last = t
      req = requestAnimationFrame(loop)
    }
    req = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(req)
  }, [info, s, s.paused])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (info || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') {
        if (expanded) expand(false)
        else back()
        return
      }
      if ((e.target as Element).closest('input,select,button')) return
      if (e.code === 'Space') {
        e.preventDefault()
        s.pause()
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        measure(null)
        s.step()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [s, expanded, info, back])
  function fresh(auto: boolean) {
    measure(null)
    s.paused = false
    s.restart(auto)
    restart((n) => n + 1)
  }
  const sample = selection != null && graph === 'Waveform' ? selection : null
  const baseline = sample == null ? s.existing.monitor.read() : s.existing.monitor.at(sample)
  const proposed = sample == null ? s.optimized.monitor.read() : s.optimized.monitor.at(sample)
  const unit = (r: Reading) =>
    graph === 'Energy'
      ? r.wh.toFixed(3) + ' Wh'
      : graph === 'Waveform'
        ? r.amps.toFixed(2) + ' A'
        : Math.round(r.watts) + ' W'
  const play = s.done ? 'Replay test' : s.paused ? 'Resume' : 'Pause'
  return (
    <div className={'comparison' + (expanded ? ' maximized' : '')}>
      <header>
        <button id="systems" onClick={back} aria-label="Back">
          <Icon name="arrow" />
          <Logo />
          <span>
            Silver Crest<small>8 L food processor</small>
          </span>
        </button>
        <div>
          <button onClick={() => show('calc')} aria-label="Energy calculator">
            <Icon name="chart" />
            <span>Energy calculator</span>
          </button>
          <button onClick={() => show('help')} aria-label="Model assumptions">
            <Icon name="book" />
            <span>Model assumptions</span>
          </button>
        </div>
      </header>
      <div className="lab">
        <div className="labTitle">
          <div>
            <h1>Live comparison</h1>
            <div className="labStatus">
              <i className={s.paused ? 'held' : ''} />
              {s.done ? 'Test complete' : s.paused ? 'Paused' : s.auto ? 'Yam test' : 'Manual'}
              <time>{clockText(s.time)}</time>
            </div>
          </div>
          <div className="transport">
            {!s.done && (
              <button
                className="replay"
                id="replay"
                title="Restart the 23-second yam test"
                onClick={() => fresh(true)}
              >
                <Icon name="reset" />
                Replay test
              </button>
            )}
            <label className="rate">
              {s.rate}×<Icon name="chevron" />
              <select
                aria-label="Playback rate"
                value={s.rate}
                onChange={(e) => s.setRate(+e.target.value as PlaybackRate)}
              >
                {[0.5, 1, 2].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </label>
            <button
              className="iconButton"
              id="pairStep"
              title="Step 0.1 s"
              aria-label="Step 0.1 s"
              disabled={s.done}
              onClick={() => {
                measure(null)
                s.step()
              }}
            >
              <Icon name="step" />
            </button>
            <button
              id="pairPause"
              title={play}
              aria-label={play}
              onClick={() => (s.done ? fresh(true) : s.pause())}
            >
              <Icon name={s.paused ? 'play' : 'pause'} />
              {s.done ? 'Replay' : play}
            </button>
          </div>
        </div>
        <div className="experiment">
          <div className="workload">
            <span>Shared load</span>
            <div className="loadKeys">
              {(Object.keys(loads) as Load[]).map((l) => (
                <button
                  key={l}
                  data-load={l}
                  disabled={s.jammed}
                  aria-pressed={!s.jammed && s.load === l}
                  onClick={() => s.setLoad(l)}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="loadActions">
              <button
                id="jam"
                disabled={!s.running && !s.jammed}
                aria-pressed={s.jammed}
                onClick={() => s.jam()}
              >
                <Icon name="fault" />
                {s.jammed ? 'Clear jam' : 'Jam blades'}
              </button>
              <button
                id="pairStop"
                disabled={s.jammed}
                onClick={() => {
                  s.toggleRun()
                  if (s.running && s.paused) s.pause()
                }}
              >
                {s.running ? 'Stop both' : 'Start both'}
              </button>
            </div>
          </div>
          <div className="graphSection">
            <GraphTabs
              graph={graph}
              change={setGraph}
              expanded={expanded}
              toggle={() => expand(!expanded)}
            />
            <div className="keys">
              {graph === 'Waveform' && (
                <span className="supplyKey">
                  <i />
                  Supply <b>220 V</b>
                </span>
              )}
              <span>
                <i />
                Existing <b>{unit(baseline)}</b>
              </span>
              <span className="blue">
                <i />
                Optimized <b>{unit(proposed)}</b>
              </span>
            </div>
            <Plot
              selection={selection}
              measure={measure}
              key={revision + graph}
              machines={[s.existing, s.optimized]}
              graph={graph}
              large={!small}
              paused={s.paused}
              pause={() => s.pause()}
              events={s.events}
            />
          </div>
          <div className="plotNote">
            {sample != null ? (
              <button className="probeTime" onClick={() => measure(null)}>
                Waveform at {sample.toFixed(2)} s · Return to current time <Icon name="close" />
              </button>
            ) : (
              <span>
                {graph === 'Waveform'
                  ? 'Top · Supply voltage     /     Bottom · Line current     /     40 ms slowed'
                  : graph === 'Energy'
                    ? 'Cumulative input energy · Equal time may produce different results'
                    : 'Real input power · 30 s window'}
              </span>
            )}
            <span className="loadNm">
              {s.jammed ? 'Shaft locked' : loads[s.load].toFixed(2) + ' N·m cutting torque'} · Drag to
              inspect
            </span>
          </div>
        </div>
        <div className="pairCards">
          <Panel session={s} opt={false} />
          <Panel session={s} opt />
        </div>
        {graph === 'Energy' && (
          <section className="milestone" aria-label="Equal cutting work">
            <div>
              <b>First {workTarget / 1000} kJ of cutting work</b>
              <small>Same mechanical work · Food texture may differ</small>
            </div>
            {[s.existing, s.optimized].map((m, i) => {
              const mark = m.motor.checkpoint,
                r = m.monitor.read()
              return (
                <div key={i}>
                  <span>{i ? 'Optimized' : 'Existing'}</span>
                  <strong>
                    {mark
                      ? mark.wh.toFixed(3) + ' Wh · ' + mark.time.toFixed(2) + ' s'
                      : (r.work / 1000).toFixed(2) + ' / 5 kJ'}
                  </strong>
                  <progress
                    aria-label={i ? 'Optimized work' : 'Existing work'}
                    max={workTarget}
                    value={Math.min(r.work, workTarget)}
                  />
                </div>
              )
            })}
          </section>
        )}
        <div className="labFooter">
          <span>
            <Icon name="info" />
            Illustrative estimates. Actual input power and jam response are unknown.
          </span>
          <button id="manual" onClick={() => fresh(false)}>
            New manual test <Icon name="arrow" />
          </button>
        </div>
      </div>
      {info === 'help' && <Info close={() => show(null)} />}
      {info === 'calc' && <Comparison close={() => show(null)} />}
    </div>
  )
}
