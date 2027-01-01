import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion } from 'motion/react'
import { Simulator } from './simulation'
import { SimulationContext, useClock, useSettings, useSimulation, useFrame, useMedia } from './hooks'
import { Board } from './Board'
import { Header, Registry, Controls } from './Controls'
import { Guide, type GuidePage } from './Guide'
import { Scope } from './Scope'
import { parts, note, visible, type PartId, type View } from './parts'
import { Icon } from './Icons'

function PartStatus({ id }: { id: PartId }) {
  const { circuit } = useSimulation()
  const { conducting, velocity } = useFrame()
  let text = circuit.states[id]
  if (id === 'D1' && circuit.low && circuit.active) text = conducting ? 'Passing' : 'Blocking'
  if (['CPL1', 'B1', 'K1', 'MB1'].includes(id) && !circuit.active && velocity) text = 'Coasting'
  return <span id="status">{text}</span>
}
function Inspector({ id }: { id: PartId }) {
  const { circuit } = useSimulation()
  const [name, basis, description] = parts[id]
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
        <span>{!circuit.active || ['S1', 'D1', 'S2'].includes(id) ? circuit.flow : note[id]}</span>
      </div>
    </article>
  )
}
function Workbench() {
  const sim = useSimulation(),
    { paused } = useSettings()
  const [view, setView] = useState<View>('circuit')
  const [selected, setSelected] = useState<PartId>('D1')
  const [hovered, onHover] = useState<PartId | null>(null)
  const [folded, fold] = useState(false)
  const [focus, setFocus] = useState(false)
  const [page, guide] = useState<GuidePage | null>(null)
  const [popup, setPopup] = useState(false)
  const [revision, bump] = useState(0)
  const small = useMedia('(max-width:900px)')
  useClock(page !== null)
  function onSwitch(next: View) {
    if (next === view) return
    setView(next)
    onHover(null)
    setPopup(false)
    if (!visible(selected, next)) setSelected(next === 'motor' ? 'K1' : 'M1')
  }
  function onSelect(id: PartId) {
    if (!visible(id, view)) {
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
    setSelected('D1')
    onHover(null)
    bump((n) => n + 1)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (page || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || e.repeat) return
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
  }, [page, sim, popup])
  const ui = { selected, hovered, onHover, onSelect }
  return (
    <div
      className={[
        'workbench',
        folded ? 'folded' : '',
        paused ? 'paused' : '',
        focus ? 'focus' : '',
      ].join(' ')}
    >
      <Header {...{ view, onSwitch, guide, reset }} />
      <main>
        <Registry ui={ui} folded={folded} toggle={() => fold(!folded)} />
        <section id="bench" aria-label="Food processor workbench">
          <Controls
            onFault={(fault) => {
              setPopup(false)
              setSelected(fault || 'D1')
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
            <Scope key={revision} />
          </div>
          <footer>
            <span>Illustrative model · Internal wiring unverified</span>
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
            {selected} · {parts[selected][0]} · {parts[selected][1]}
          </b>
          <span>{parts[selected][2]}</span>
          <Icon name="close" />
        </button>
      )}
      {page && <Guide page={page} close={() => guide(null)} />}
    </div>
  )
}
const simulator = new Simulator(matchMedia('(prefers-reduced-motion: reduce)').matches)
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <SimulationContext.Provider value={simulator}>
      <Workbench />
    </SimulationContext.Provider>
  </MotionConfig>,
)
