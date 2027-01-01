import type { ReactNode } from 'react'
import { partInfo, type PartId } from './parts'
import type { Net } from './circuit'
import { useSimulation, useSettings } from './hooks'
export interface Selection {
  selected: PartId
  hovered: PartId | null
  onSelect: (id: PartId) => void
  onHover: (id: PartId | null) => void
}
export function Unit({
  id,
  net,
  ui,
  children,
}: {
  id: PartId
  net?: Net
  ui: Selection
  children: ReactNode
}) {
  const { fault } = useSettings()
  const { circuit, drive } = useSimulation()
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={id + ' ' + partInfo(id, !!drive)[0]}
      aria-pressed={ui.selected === id}
      id={(net ? 'node-' : 'mot-') + id}
      data-ref={id}
      data-net={
        fault === id || (fault === 'JAM' && id === 'B1') ? 'break' : net ? circuit.nets[net] : undefined
      }
      className={[
        'unit',
        !net ? 'mechanism' : '',
        ui.selected === id ? 'selected' : '',
        ui.hovered === id ? 'over' : '',
      ].join(' ')}
      onPointerEnter={() => ui.onHover(id)}
      onPointerLeave={() => ui.onHover(null)}
      onClick={() => ui.onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          ui.onSelect(id)
        }
      }}
    >
      {children}
    </g>
  )
}
export function Zone({ x, end, y, title }: { x: number; end: number; y: number; title: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="zline" d={`M0 0H${end - x}`} />
      <rect y="-29" width="29" height="22" rx="4" fill="#222426" stroke="#393b3d" />
      <text x="14.5" y="-13" className="index">
        {title.slice(0, 2)}
      </text>
      <text className="zone" x={40} y={-13} style={{ textAnchor: 'start' }}>
        {title.slice(2).trim()}
      </text>
    </g>
  )
}
export function Materials() {
  return (
    <defs>
      <linearGradient id="steel" x1="0" y1="0" x2="1" y2=".85">
        <stop stopColor="#f7f7f7" />
        <stop offset=".34" stopColor="#a2a2a2" />
        <stop offset=".65" stopColor="#676767" />
        <stop offset="1" stopColor="#e3e3e3" />
      </linearGradient>
      <radialGradient id="well">
        <stop stopColor="#4b4b4b" />
        <stop offset=".68" stopColor="#242424" />
        <stop offset="1" stopColor="#131313" />
      </radialGradient>
      <linearGradient id="hub">
        <stop stopColor="#939393" />
        <stop offset=".46" stopColor="#eeeeee" />
        <stop offset="1" stopColor="#767676" />
      </linearGradient>
    </defs>
  )
}

export function HitArea({ box }: { box: number[] }) {
  const [x, y, w, h] = box
  return (
    <>
      <rect className="hit" x={x} y={y} width={w} height={h} rx="3" />
      <path
        className="registration"
        d={`M${x} ${y + 10}v-7q0-3 3-3h7 M${x + w - 10} ${y}h7q3 0 3 3v7 M${x + w} ${y + h - 10}v7q0 3-3 3h-7 M${x + 10} ${y + h}h-7q-3 0-3-3v-7`}
      />
    </>
  )
}
