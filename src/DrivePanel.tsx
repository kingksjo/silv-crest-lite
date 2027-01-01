import { useFrame, useSimulation, useSettings } from './hooks'
import { modes, loads, pf, capacityPercent, type Load, type Mode, type DriveState } from './controller'
import type { PartId } from './parts'
import { Icon } from './Icons'
export function DriveControls() {
  const sim = useSimulation(),
    { ac, speed, fault } = useSettings(),
    d = useFrame().drive!
  return (
    <div className="driveControls">
      <button
        id="run"
        disabled={!ac || !!fault || !!sim.drive?.interlocked}
        onClick={() => sim.speed(speed ? 0 : 2)}
      >
        {speed ? <span className="stop" /> : <Icon name="play" />}
        {speed ? 'Stop' : 'Start'}
      </button>
      <label>
        <span>
          {d.mode} · {modes[d.mode]} W
        </span>
        <Icon name="chevron" />
        <select
          aria-label="Power budget"
          id="budget"
          value={d.mode}
          onChange={(e) => sim.setMode(e.target.value as Mode)}
        >
          {(Object.keys(modes) as Mode[]).map((m) => (
            <option key={m} value={m}>
              {m} · {modes[m]} W
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>{d.load}</span>
        <Icon name="chevron" />
        <select
          id="load"
          aria-label="Bowl load"
          value={d.load}
          onChange={(e) => sim.setLoad(e.target.value as Load)}
        >
          {Object.keys(loads).map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
export function DriveNote() {
  const d = useFrame().drive!,
    { fault, ac, speed, paused } = useSettings()
  return (
    <span>
      {!ac
        ? 'Reconnect AC to precharge the bus.'
        : fault
          ? 'Select Normal to clear the fault, then start manually.'
          : d.cooldown > 0
            ? `Cooling · ${d.cooldown.toFixed(1)} s left`
            : d.charge > 0
              ? 'DC bus charging · Start is locked.'
              : !speed
                ? 'Press Start to run the two-second ramp.'
                : paused
                  ? 'Playback paused · Resume or step by 0.1 s.'
                  : d.state === 'Soft start'
                    ? `Ramping · ${d.limit} W of ${modes[d.mode]} W`
                    : d.state === 'Power limited'
                      ? `${loads[d.load]} W requested · Blade speed reduced.`
                      : `${d.watts} W input · ${modes[d.mode] - d.watts} W below the limit.`}
    </span>
  )
}
export function DriveStatus({ id, frame: d }: { id: PartId; frame: DriveState }) {
  const { fault, ac } = useSettings()
  const on = ac && fault !== 'F1',
    run = d.watts > 0
  const states: Partial<Record<PartId, string>> = {
    V1: ac ? '220 V' : 'Off',
    F1: fault === 'F1' ? 'Blown' : 'Intact',
    S0: fault === 'S0' ? 'Open' : 'Closed',
    TH1: fault === 'TH1' ? 'Hot' : d.cooldown ? 'Cooling' : 'Ready',
    RV1: on ? 'Standby' : 'Off',
    FL1: on ? 'Active' : 'Off',
    R1: d.charge ? 'Charging' : on ? 'Bypassed' : 'Off',
    U1: run ? 'PF 0.96' : on ? 'Ready' : 'Off',
    C2: !on ? 'Off' : d.charge ? 'Charging' : 'Ready',
    Q1: run ? 'Driving' : 'Disabled',
    U2: d.state,
    CS1: on ? 'Monitoring' : 'Off',
    H1: d.rpm * 4 + ' rpm',
    G1: '4∶1',
    M2: run ? 'Running' : d.rpm ? 'Coasting' : 'At rest',
    B1: fault === 'JAM' ? 'Jammed' : d.rpm + ' rpm',
    CPL1: d.rpm ? 'Turning' : 'At rest',
  }
  return <span id="status">{states[id]}</span>
}
function BatchMeter() {
  const d = useFrame().drive!
  const time = Math.floor(d.runtime + 1e-8)
  const digits = (n: number) => String(n).padStart(2, '0')
  return (
    <span className="batch" title="Cumulative motor run time and modeled input energy since reset">
      <Icon name="slow" />
      {digits(Math.floor(time / 60))}:{digits(time % 60)}
      <b>{d.wh.toFixed(2)} Wh</b>
    </span>
  )
}
export function DriveSummary() {
  const d = useFrame().drive!,
    { fault, ac } = useSettings()
  return (
    <>
      <span className={'live ' + (fault ? 'failed' : ac ? '' : 'stopped')} id="live">
        {d.state}
        {d.state === 'Cooling' ? ' ' + Math.ceil(d.cooldown) + 's' : ''}
      </span>
      <span id="topology">
        {d.mode} · {modes[d.mode]} W limit
      </span>
      <BatchMeter />
    </>
  )
}
export function PowerScope() {
  const d = useFrame().drive!,
    { paused } = useSettings()
  const x = (t: number) => 500 - Math.min(10, d.t - t) * 50
  const y = (v: number) => 105 - v / 10
  const trace = (k: 'limit' | 'watts') =>
    d.history.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p[k])).join(' ')
  return (
    <section id="scope" className="powerScope" aria-label="Modeled power and blade speed">
      <div className="row scopeHead">
        <h2>Input power</h2>
        <span id="traceMode">{paused ? 'Paused' : 'Live'}</span>
        <div className="measure">
          <span id="reading">{d.watts} W</span>
          <span className="limitKey">Limit {d.limit} W</span>
        </div>
      </div>
      <div className="chart">
        <div className="waxis">
          <span>1 kW</span>
          <span>500</span>
          <span>0 W</span>
        </div>
        <svg
          viewBox="0 0 504 110"
          preserveAspectRatio="none"
          role="img"
          aria-label="Ten seconds of input power and ramp limit"
        >
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="#d9e6f8" stopOpacity=".16" />
              <stop offset="1" stopColor="#d9e6f8" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} d={`M${i * 50} 5v100`} stroke="#2c2d2f" />
          ))}
          {[5, 30, 55, 80, 105].map((v) => (
            <path key={v} d={`M0 ${v}h500`} stroke="#363738" />
          ))}
          <path d={trace('watts') + `L500 105H${x(d.history[0].t)}Z`} fill="url(#area)" />
          <path
            d={trace('watts')}
            stroke="var(--frost)"
            strokeWidth="2.2"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={trace('limit')}
            stroke="var(--input)"
            strokeDasharray="5 4"
            fill="none"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx="500" cy={y(d.watts)} r="3" fill="var(--frost)" />
        </svg>
        <div className="axis">
          <span>−10 s</span>
          <span>−5 s</span>
          <span>Now</span>
        </div>
      </div>
      <BatchMeter />
      <div className="meters">
        {[
          ['AC current', d.amps.toFixed(2) + ' A'],
          ['At ' + pf + ' PF', Math.round(d.va) + ' VA'],
          ['Of 3.5 kVA', capacityPercent(d.watts).toFixed(1) + '%'],
          ['Blade speed', d.rpm + ' rpm'],
          ['Torque', d.torque ? d.torque.toFixed(2) + ' Nm' : '—'],
        ].map(([k, v]) => (
          <div key={k}>
            {k}
            <b>{v}</b>
          </div>
        ))}
      </div>
    </section>
  )
}
