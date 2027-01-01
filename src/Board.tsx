import { DriveSummary } from './DrivePanel'
import { BrushlessCircuit } from './Brushless'
import { useState, useRef, useLayoutEffect } from 'react'
import { motion } from 'motion/react'
import { Icon, type IconName } from './Icons'
import { CircuitView } from './Circuit'
import { MotorView } from './Motor'
import { Materials, type Selection } from './Symbols'
import { useFrame, useMedia, useSettings, useSimulation } from './hooks'
import type { View } from './parts'

function Torque() {
  const { conducting, velocity } = useFrame()
  return <span id="torque">{conducting ? 'Field energized' : velocity ? 'Coasting' : 'Stationary'}</span>
}
function Legend({ view, guide }: { view: View; guide: () => void }) {
  const { drive } = useSimulation()
  if (drive)
    return (
      <div className="legend" id="wires">
        {view === 'motor' ? (
          <>
            <span>
              <i className="sample loop" />
              Positive field
            </span>
            <span>
              <i className="sample feed" />
              Negative field
            </span>
            <span>
              <i className="sample shaft" />
              4∶1 reduction
            </span>
          </>
        ) : (
          <>
            <span>
              <i className="sample feed" />
              Supply
            </span>
            <span>
              <i className="sample loop" />
              Power path
            </span>
            <span>
              <i className="sample idle" />
              Inactive
            </span>
            <span>
              <i className="sample control" />
              Signal
            </span>
            <span>
              <i className="sample shaft" />
              Shaft
            </span>
            <span>
              <i className="sample flow" />
              Power flow
            </span>
          </>
        )}
        <button id="key" onClick={guide}>
          <Icon name="info" />
          Legend
        </button>
      </div>
    )
  return view === 'circuit' ? (
    <div className="legend" id="wires">
      <span>
        <i className="sample feed" />
        Supply
      </span>
      <span>
        <i className="sample loop" />
        Motor path
      </span>
      <span>
        <i className="sample idle" />
        Inactive
      </span>
      <span>
        <i className="sample shaft" />
        Shaft
      </span>
      <span>
        <i className="sample dot" />
        Junction
      </span>
      <span>
        <i className="sample flow" />
        Current
      </span>
      <button id="key" aria-label="Show connection and symbol legend" onClick={guide}>
        <Icon name="info" />
        Legend
      </button>
    </div>
  ) : (
    <div className="legend" id="motorKey">
      <span>
        <i className="sample loop" />
        Positive brush
      </span>
      <span>
        <i className="sample feed" />
        Negative brush
      </span>
      <span>
        <i className="sample shaft" />
        Mechanical link
      </span>
      <Torque />
      <button id="motorGuide" onClick={guide}>
        <Icon name="info" />
        Guide
      </button>
    </div>
  )
}
type Position = { x: number; y: number }
interface BoardProps {
  ui: Selection
  view: View
  guide: () => void
  focus: boolean
  onFocus: () => void
}
export function Board({ ui, view, guide, focus, onFocus }: BoardProps) {
  const { fault, ac } = useSettings(),
    { circuit, drive } = useSimulation()
  const small = useMedia('(max-width:700px)')
  const container = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ id: number; start: Position; origin: Position; moved: boolean } | null>(null)
  function bounded(pos: Position) {
    const vp = container.current!
    const bound = (n: number, w: number) => Math.sign(n) * Math.min(Math.abs(n), (w * (zoom - 1)) / 2)
    return { x: bound(pos.x, vp.clientWidth), y: bound(pos.y, vp.clientHeight) }
  }
  useLayoutEffect(() => {
    const vp = container.current!
    function locate() {
      const selected = vp.querySelector('.unit.selected')
      if (!selected || zoom === 1) {
        setPan({ x: 0, y: 0 })
        return
      }
      const target = selected.getBoundingClientRect(),
        frame = vp.getBoundingClientRect()
      const transform = new DOMMatrix(getComputedStyle(vp.querySelector('svg')!).transform)
      setPan(
        bounded({
          x: transform.e + frame.x + frame.width / 2 - target.x - target.width / 2,
          y: transform.f + frame.y + frame.height / 2 - target.y - target.height / 2,
        }),
      )
    }
    locate()
    const observer = new ResizeObserver(locate)
    observer.observe(vp)
    return () => observer.disconnect()
  }, [zoom, ui.selected, small, focus])
  const tool = (name: IconName, id: string, label: string, click: () => void, disabled = false) => (
    <button
      id={id}
      title={label}
      aria-label={label}
      disabled={disabled}
      className="iconButton"
      onClick={click}
    >
      <Icon name={name} />
    </button>
  )
  return (
    <section id="board" aria-label="Drawing workspace">
      <div className="boardHead">
        <div className="line">
          {drive ? (
            <DriveSummary />
          ) : (
            <>
              <span
                id="live"
                className={
                  'live ' + (!ac ? 'stopped' : fault ? 'failed' : !circuit.active ? 'stopped' : '')
                }
              >
                {circuit.summary}
              </span>
              <span id="topology">
                {view === 'motor'
                  ? 'Motor section'
                  : circuit.active
                    ? circuit.low
                      ? 'Half-wave drive'
                      : 'Full-wave drive'
                    : 'Motor disconnected'}
              </span>
            </>
          )}{' '}
        </div>
        <div className="zoom">
          {tool('minus', 'minus', 'Zoom out', () => setZoom(zoom - 0.5), zoom <= 1)}
          <button id="scale" title="Reset zoom" aria-label="Reset zoom" onClick={() => setZoom(1)}>
            {zoom * 100}%
          </button>
          {tool('plus', 'plus', 'Zoom in on selection', () => setZoom(zoom + 0.5), zoom >= 3)}
          {tool('fit', 'fit', 'Fit drawing', () => setZoom(1))}
          {tool(
            focus ? 'exit' : 'enter',
            'focus',
            focus ? 'Exit focus mode (Esc)' : 'Focus on drawing (F)',
            onFocus,
          )}
        </div>
      </div>
      <div
        ref={container}
        id="viewport"
        className={zoom > 1 ? 'expanded' : ''}
        onPointerDown={(e) => {
          if (e.button === 0 && zoom > 1)
            drag.current = {
              id: e.pointerId,
              start: { x: e.clientX, y: e.clientY },
              origin: pan,
              moved: false,
            }
        }}
        onPointerMove={(e) => {
          const grab = drag.current
          if (!grab || grab.id !== e.pointerId) return
          const dx = e.clientX - grab.start.x,
            dy = e.clientY - grab.start.y
          if (!grab.moved && Math.hypot(dx, dy) < 4) return
          grab.moved = true
          e.currentTarget.setPointerCapture(e.pointerId)
          setPan(bounded({ x: grab.origin.x + dx, y: grab.origin.y + dy }))
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onPointerLeave={() => {
          if (!drag.current?.moved) drag.current = null
        }}
      >
        <svg
          id="diagram"
          viewBox={
            small ? (drive && view === 'circuit' ? '0 0 470 685' : '0 0 470 784') : '0 0 1120 431'
          }
          role="group"
          aria-label={
            drive
              ? view === 'motor'
                ? 'Brushless motor and blade drive'
                : 'Proposed brushless circuit'
              : view === 'motor'
                ? 'Commutator and blade drive detail'
                : 'Illustrative two-speed universal motor circuit'
          }
          style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})` }}
        >
          <Materials />
          <motion.g
            key={view}
            initial={{ opacity: 0.45 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18 }}
          >
            {view === 'circuit' ? (
              drive ? (
                <BrushlessCircuit ui={ui} small={small} />
              ) : (
                <CircuitView ui={ui} small={small} />
              )
            ) : (
              <MotorView ui={ui} small={small} />
            )}
          </motion.g>
        </svg>
      </div>
      <Legend view={view} guide={guide} />
    </section>
  )
}
