import { Studio } from './studio/Studio'
import { Schematic } from './Schematic'
import { Selector, type System } from './Selector'
import { DriveStatus, DriveNote } from './DrivePanel'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion } from 'motion/react'
import { Simulator } from './simulation'
import { SimulationContext, useClock, useSettings, useSimulation, useFrame, useMedia } from './hooks'
import { Board } from './Board'
import { Header, Registry, Controls } from './Controls'
import { Guide, type GuidePage } from './Guide'
import { Instrument } from './Instrument'
import { Session } from './session'
import { Compare } from './Compare'
import { partInfo, note, visible, type PartId, type View } from './parts'
import { Icon } from './Icons'

function PartStatus({ id }: { id: PartId }) {
  const { circuit } = useSimulation()
  const { conducting, velocity, drive } = useFrame()
  if (drive) return <DriveStatus id={id} frame={drive} />
  let text = circuit.states[id as keyof typeof circuit.states]
  if (id === 'D1' && circuit.low && circuit.active) text = conducting ? 'Passing' : 'Blocking'
  if (['CPL1', 'B1', 'K1', 'MB1'].includes(id) && !circuit.active && velocity) text = 'Coasting'
  return <span id="status">{text}</span>
}
function Inspector({ id }: { id: PartId }) {
  const { circuit, drive } = useSimulation()
  const [name, basis, description] = partInfo(id, !!drive)
  return (
    <article id="detail">
      <div className="row">
        <span id="symbol">
          <Icon name={id} />
        </span>
        <div aria-live="polite">
          <h2 id="name">{name}</h2>
          <div className="eyebrow" id="ref">
            {id} · {basis}
          </div>
        </div>
        <PartStatus id={id} />
      </div>
      <motion.p
        id="explain"
        key={id}
        initial={{ opacity: 0.55, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.14 }}
      >
        {description}
      </motion.p>
      <div className="now" id="now">
        <Icon name="fault" />
        {drive ? (
          <DriveNote />
        ) : (
          <span>{!circuit.active || ['S1', 'D1', 'S2'].includes(id) ? circuit.flow : note[id]}</span>
        )}
      </div>
    </article>
  )
}
function Workbench({ back, compare }: { back: () => void; compare: () => void }) {
  const sim = useSimulation(),
    { paused } = useSettings()
  const optimized = !!sim.drive,
    initialPart = optimized ? 'U2' : 'D1'
  const [view, setView] = useState<View>('circuit')
  const [selected, setSelected] = useState<PartId>(initialPart)
  const [hovered, onHover] = useState<PartId | null>(null)
  const [folded, fold] = useState(false)
  const [focus, setFocus] = useState(false)
  const [page, guide] = useState<GuidePage | null>(null)
  const [popup, setPopup] = useState(false)
  const [revision, bump] = useState(0)
  const small = useMedia('(max-width:900px)')
  const [sheets, setSheets] = useState(false)
  useClock(page !== null || sheets)
  function onSwitch(next: View) {
    if (next === view) return
    setView(next)
    onHover(null)
    setPopup(false)
    if (!visible(selected, next, optimized))
      setSelected(optimized ? 'M2' : next === 'motor' ? 'K1' : 'M1')
  }
  function onSelect(id: PartId) {
    if (!visible(id, view, optimized)) {
      setView(view === 'circuit' ? 'motor' : 'circuit')
      onHover(null)
    }
    setSelected(id)
    setPopup(small)
  }
  function reset() {
    setFocus(false)
    setPopup(false)
    fold(false)
    sim.reset()
    setView('circuit')
    setSelected(initialPart)
    onHover(null)
    bump((n) => n + 1)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (page || sheets || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || e.repeat) return
      if (e.key === 'Escape') {
        if (popup) setPopup(false)
        else setFocus(false)
        return
      }
      if ((e.target as HTMLElement).closest('input,select,textarea,[contenteditable=true]')) return
      if (e.key === 'f' || e.key === 'F') setFocus((v) => !v)
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        sim.step()
      }
      if (e.code === 'Space' && !(e.target as HTMLElement).closest('button,[role=button]')) {
        e.preventDefault()
        sim.pause()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [page, sim, popup, sheets])
  const ui = { selected, hovered, onHover, onSelect }
  return (
    <div
      className={[
        'workbench',
        optimized ? 'optimized' : 'existing',
        folded ? 'folded' : '',
        paused ? 'paused' : '',
        focus ? 'focus' : '',
      ].join(' ')}
    >
      <Header schematic={() => setSheets(true)} {...{ view, onSwitch, guide, reset, back }} />
      <main>
        <Registry ui={ui} folded={folded} toggle={() => fold(!folded)} />
        <section id="bench" aria-label="Food processor workbench">
          <Controls
            onFault={(fault) => {
              setPopup(false)
              setSelected(fault === 'JAM' ? 'B1' : fault || initialPart)
              setView('circuit')
              sim.fault(fault)
            }}
          />
          <Board
            key={revision + view}
            {...{ ui, view, focus }}
            onFocus={() => setFocus(!focus)}
            guide={() => guide(view === 'motor' ? 'motor' : 'legend')}
          />
          <div className="instruments">
            <Inspector id={selected} />
            <Instrument compare={compare} />
          </div>
          <footer>
            <span>
              {optimized ? 'Concept model · Estimated values' : 'Illustrative wiring · Estimated loads'}
            </span>
            <button id="more" onClick={() => guide('guide')}>
              How it works <Icon name="next" />
            </button>
          </footer>
        </section>
      </main>
      {small && popup && (
        <button
          id="mobilePart"
          aria-label="Dismiss component description"
          onClick={() => setPopup(false)}
        >
          <b>
            {selected} · {partInfo(selected, optimized)[0]} · {partInfo(selected, optimized)[1]}
          </b>
          <span>{partInfo(selected, optimized)[2]}</span>
          <Icon name="close" />
        </button>
      )}
      {sheets && <Schematic close={() => setSheets(false)} />}
      {page && <Guide page={page} close={() => guide(null)} />}
    </div>
  )
}

function Application() {
  const [system, setSystem] = useState<System | null>(null)
  const [session] = useState(() => new Session(matchMedia('(prefers-reduced-motion: reduce)').matches))
  const [studio, showStudio] = useState(() => window.location.hash === '#3d')
  useEffect(() => {
    const sync = () => {
      showStudio(window.location.hash === '#3d')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const [pair, showPair] = useState(false)
  function compare() {
    showPair(true)
    window.scrollTo(0, 0)
  }
  const [machines] = useState(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    return { existing: new Simulator(reduced), optimized: new Simulator(reduced, true) }
  })
  function choose(next: System | null) {
    setSystem(next)
    window.scrollTo(0, 0)
  }
  if (studio)
    return (
      <Studio
        back={() => {
          showStudio(false)
          if (window.location.hash === '#3d') window.location.hash = ''
        }}
      />
    )
  if (pair)
    return (
      <Compare
        session={session}
        back={() => {
          showPair(false)
          window.scrollTo(0, 0)
        }}
      />
    )
  if (!system)
    return (
      <Selector
        studio={() => {
          showStudio(true)
          window.scrollTo(0, 0)
        }}
        choose={choose}
        live={compare}
      />
    )
  return (
    <SimulationContext.Provider value={machines[system]}>
      <Workbench compare={compare} key={system} back={() => choose(null)} />
    </SimulationContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <Application />
  </MotionConfig>,
)
