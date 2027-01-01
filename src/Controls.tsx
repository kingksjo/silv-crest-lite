import { useEffect, useState } from 'react'
import { loads, type Load } from './controller'
import { Logo } from './Selector'
import { DriveControls } from './DrivePanel'
import { motion } from 'motion/react'
import { useMedia, useSettings, useSimulation } from './hooks'
import { Icon } from './Icons'
import type { Fault } from './circuit'
import type { PlaybackRate } from './simulation'
import { groups, upgradedGroups, partInfo, compactNames, type View } from './parts'
import type { Selection } from './Symbols'
import type { GuidePage } from './Guide'
interface HeaderProps {
  schematic: () => void
  back: () => void
  view: View
  onSwitch: (v: View) => void
  reset: () => void
  guide: (page: GuidePage) => void
}
export function Header({ view, onSwitch, reset, guide, back, schematic }: HeaderProps) {
  const { drive } = useSimulation()
  return (
    <header>
      <div className="brand">
        <button id="systems" onClick={back} title="Choose a system" aria-label="Choose a system">
          <Icon name="arrow" />
          <Logo />
          <span>
            Silver Crest<small>{drive ? 'Optimized system' : 'Existing system'}</small>
          </span>
        </button>
      </div>
      <div className="tabs" role="group" aria-label="Drawing view">
        {(['circuit', 'motor'] as const).map((id) => (
          <button
            key={id}
            id={id === 'motor' ? 'detailTab' : 'circuitTab'}
            onClick={() => onSwitch(id)}
            aria-pressed={view === id}
          >
            <Icon name={id === 'motor' ? 'engine' : 'scheme'} />
            {id === 'motor' ? 'Motor detail' : 'Circuit'}
            {view === id && (
              <motion.i
                layoutId="active-view"
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              />
            )}
          </button>
        ))}
      </div>
      <div className="actions">
        {drive && (
          <button
            id="showSheets"
            title="Electrical schematic"
            aria-label="Electrical schematic"
            onClick={schematic}
          >
            <Icon name="scheme" />
            <span>Schematic</span>
          </button>
        )}
        <button id="notes" aria-label="Model guide" onClick={() => guide('guide')}>
          <Icon name="book" />
          <span>Model guide</span>
        </button>
        <button
          className="iconButton"
          id="reset"
          aria-label="Reset demonstration"
          title="Reset demonstration"
          onClick={reset}
        >
          <Icon name="reset" />
        </button>
      </div>
    </header>
  )
}
export function Registry({
  ui,
  folded,
  toggle,
}: {
  ui: Selection
  folded: boolean
  toggle: () => void
}) {
  const { fault } = useSettings()
  const { drive } = useSimulation()
  const compact = useMedia('(max-width:900px)')
  const list = drive ? upgradedGroups : groups
  const [closed, setClosed] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const activeIds = new Set<string>([ui.selected])
    if (fault === 'JAM') activeIds.add('B1')
    else if (fault) activeIds.add(fault)
    setClosed((prev) => {
      let changed = false
      const next = { ...prev }
      for (const [groupName, ids] of list) {
        if (prev[groupName] && ids.some((id) => activeIds.has(id))) {
          next[groupName] = false
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [ui.selected, fault, list])

  const label = folded ? 'Expand components' : 'Collapse components'
  return (
    <aside>
      <div className="asideHead">
        <h2>Components</h2>
        <button
          id="fold"
          className="iconButton"
          aria-expanded={!folded}
          aria-controls="inventory"
          aria-label={label}
          title={label}
          onClick={toggle}
        >
          <Icon name="panel" />
        </button>
      </div>
      <nav id="inventory" aria-label="Component key">
        {list.map(([groupLabel, ids]) => {
          const isClosed = !folded && !compact && !!closed[groupLabel]
          return (
            <details key={groupLabel} open={!isClosed} className={isClosed ? 'groupClosed' : ''}>
              <summary
                className="groupToggle"
                onClick={(e) => {
                  e.preventDefault()
                  setClosed((prev) => ({ ...prev, [groupLabel]: !prev[groupLabel] }))
                }}
              >
                <span>{groupLabel}</span>
                <span className="groupMeta">
                  {isClosed && <span className="groupCount">{ids.length}</span>}
                  <Icon name="chevron" />
                </span>
              </summary>
              <div className="groupItems">
                {ids.map((id) => {
                  const [name, basis] = partInfo(id, !!drive)
                  return (
                    <button
                      key={id}
                      id={'item-' + id}
                      data-id={id}
                      title={name + ' · ' + basis}
                      aria-label={name + ', ' + id + ', ' + basis}
                      aria-pressed={ui.selected === id}
                      className={[
                        'partItem',
                        id === fault || (fault === 'JAM' && id === 'B1') ? 'tripped' : '',
                        ui.hovered === id ? 'hovered' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => ui.onSelect(id)}
                      onPointerEnter={() => ui.onHover(id)}
                      onPointerLeave={() => ui.onHover(null)}
                    >
                      <Icon name={id} />
                      <span>{compactNames[id] || name}</span>
                      <code>{id}</code>
                    </button>
                  )
                })}
              </div>
            </details>
          )
        })}
      </nav>
    </aside>
  )
}
const conditions = { '': 'Normal', S0: 'Lid open', TH1: 'Overheat', F1: 'Fuse blown' } as const
export function Controls({ onFault }: { onFault: (f: Fault) => void }) {
  const sim = useSimulation(),
    { ac, speed, fault, paused, rate } = useSettings()
  const playLabel = paused ? 'Resume playback' : 'Pause playback'
  return (
    <section className="command" aria-label="Simulation controls">
      <button
        id="power"
        role="switch"
        aria-checked={ac}
        aria-label="AC supply"
        onClick={() => sim.power()}
      >
        <span className="toggle">
          <Icon name="power" />
        </span>
        <span>
          <b>AC supply</b>
          <small>220 V · 50 Hz</small>
        </span>
      </button>
      {sim.drive ? (
        <DriveControls />
      ) : (
        <div className="speeds" role="group" aria-label="Motor speed">
          {([0, 1, 2] as const).map((n) => (
            <button
              key={n}
              data-speed={n}
              disabled={(!ac || fault === 'JAM') && n !== 0}
              aria-pressed={speed === n}
              onClick={() => sim.speed(n)}
            >
              {n !== 0 && <i className={n === 2 ? 'level high' : 'level'} />}
              {['Off', 'Low', 'High'][n]}
            </button>
          ))}
        </div>
      )}
      {!sim.drive && (
        <label className="existingLoad">
          {sim.monitor.load}
          <Icon name="chevron" />
          <select
            id="load"
            aria-label="Bowl load"
            value={sim.monitor.load}
            onChange={(e) => sim.setLoad(e.target.value as Load)}
          >
            {Object.keys(loads).map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      )}
      <label className={'fault ' + (fault ? 'failed' : '')} title="Simulate a circuit interruption">
        <span>
          <Icon name="fault" />
        </span>
        <span id="scenario">{fault === 'JAM' ? 'Blade jam' : conditions[fault]}</span>
        <span>
          <Icon name="chevron" />
        </span>
        <select
          id="fault"
          aria-label="Test a circuit condition"
          value={fault}
          onChange={(e) => onFault(e.target.value as Fault)}
        >
          {Object.entries({ ...conditions, JAM: 'Blade jam' }).map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      </label>
      <div className="play">
        <label className="rate" title="Animation playback rate">
          <span>{rate}×</span>
          <Icon name="chevron" />
          <select
            aria-label="Playback rate"
            value={rate}
            onChange={(e) => sim.rate(+e.target.value as PlaybackRate)}
          >
            {[0.5, 1, 2].map((n) => (
              <option key={n} value={n}>
                {n}× playback
              </option>
            ))}
          </select>
        </label>
        <button
          id="pause"
          className="iconButton"
          onClick={() => sim.pause()}
          title={playLabel + ' (Space)'}
          aria-label={playLabel}
          aria-pressed={paused}
        >
          <Icon name={paused ? 'play' : 'pause'} />
        </button>
        <button
          id="step"
          className="iconButton"
          onClick={() => sim.step()}
          title={sim.drive ? 'Advance by 0.1 s (→)' : 'Advance by 30 electrical degrees (→)'}
          aria-label={sim.drive ? 'Advance by 0.1 s' : 'Pause and advance by 30 electrical degrees'}
        >
          <Icon name="step" />
        </button>
      </div>
    </section>
  )
}
