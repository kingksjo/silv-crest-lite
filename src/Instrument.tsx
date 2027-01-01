import { useState, useEffect } from 'react'
import { useSimulation, useSettings, useFrame } from './hooks'
import { GraphTabs, Plot, type Graph } from './Plot'
import { Scope } from './Scope'
import { displayPF, clockText } from './Compare'
import { Icon } from './Icons'

export function Instrument({ compare }: { compare: () => void }) {
  const sim = useSimulation(),
    { paused } = useSettings()
  const { drive } = useFrame()
  const [graph, set] = useState<Graph>('Power demand')
  const [expanded, expand] = useState(false)
  const [motor, toggle] = useState(false)
  useEffect(() => {
    if (!expanded) return
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented) expand(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [expanded])
  const r = sim.monitor.read()
  const wave = graph === 'Waveform'
  const volts = wave && motor && !drive
  return (
    <section
      id="scope"
      className={'instrument' + (expanded ? ' bigPlot' : '')}
      aria-label="Electrical monitor"
    >
      <div className="instrumentTools">
        <GraphTabs
          graph={graph}
          change={(g) => {
            set(g)
            toggle(false)
          }}
          expanded={expanded}
          toggle={() => expand(!expanded)}
        />
        <button
          className="goCompare"
          onClick={compare}
          title="Compare both systems"
          aria-label="Compare both systems"
        >
          <Icon name="chart" />
          <span>Compare</span>
        </button>
      </div>
      <div className="miniLegend">
        <span className={'monitorStatus' + (paused ? ' held' : '')}>
          <i />
          {paused ? 'Paused' : 'Live'}
        </span>
        {wave ? (
          <>
            <span>{r.ac ? '220 V · 50 Hz' : 'AC off'}</span>
            {!drive && (
              <button id="volts" aria-pressed={volts} onClick={() => toggle(!volts)}>
                {volts ? 'Line current' : 'Motor volts'}
              </button>
            )}
          </>
        ) : (
          <>
            <span>{clockText(r.t)}</span>
            {drive && graph === 'Power demand' && (
              <span className="limitKey">{drive.limit} W limit</span>
            )}
          </>
        )}
        {!volts && (
          <b id="reading">
            {wave
              ? r.amps.toFixed(2) + ' A RMS'
              : graph === 'Energy'
                ? r.wh.toFixed(3) + ' Wh'
                : Math.round(r.watts) + ' W'}
          </b>
        )}
        {expanded && (
          <button
            className="iconButton"
            aria-label={paused ? 'Resume' : 'Pause'}
            onClick={() => sim.pause()}
          >
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        )}
      </div>
      {volts ? (
        <Scope />
      ) : (
        <>
          <Plot
            key={graph}
            machines={[sim]}
            graph={graph}
            large={expanded}
            paused={paused}
            pause={() => sim.pause()}
          />
          <div className="meters">
            {[
              ['Input', Math.round(r.watts) + ' W'],
              ['Current', r.amps.toFixed(2) + ' A'],
              ['PF', displayPF(r)],
              ['Energy', r.wh.toFixed(3) + ' Wh'],
              ...(drive
                ? [
                    ['Blade', drive.rpm + ' rpm'],
                    ['Torque', drive.torque ? drive.torque.toFixed(2) + ' Nm' : '—'],
                  ]
                : []),
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <b>{v}</b>
              </div>
            ))}
          </div>
          {expanded && (
            <div className="extraData">
              Apparent load · {Math.round(r.amps * 220)} VA · {capacityPercentFor(r.amps * 220)}% of 3.5
              kVA · Modeled values
            </div>
          )}
        </>
      )}
    </section>
  )
}
function capacityPercentFor(va: number) {
  return (va / 35).toFixed(1)
}
