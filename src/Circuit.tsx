import { useFrame, useSettings, useSimulation } from './hooks'
import { Unit, Zone, HitArea, type Selection } from './Symbols'
import type { Net } from './circuit'
import type { PartId } from './parts'
import { tall, wide, type Layout } from './layout'
import type { ReactNode } from 'react'
function Flow({ layout }: { layout: Layout }) {
  const { travel, motor } = useFrame(),
    { circuit } = useSimulation()
  const paths = layout.wires.map(([, d, branch], i) =>
    branch === null || (branch && !circuit[branch]) ? null : <path key={i} d={d} />,
  )
  return (
    <g
      id="dots"
      className="particles"
      style={{ strokeDashoffset: -travel, opacity: Math.min(1, Math.abs(motor) * 4) }}
    >
      <g className="outlines">{paths}</g>
      {paths}
    </g>
  )
}
function RotatingRing() {
  const { angle } = useFrame()
  return (
    <g id="rotor" transform={`rotate(${angle})`}>
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 30})`}
          stroke="currentColor"
          strokeWidth={3.6}
          d="M-5 -29Q0 -30 5 -29"
        />
      ))}
    </g>
  )
}
function Coupling() {
  const { angle } = useFrame()
  return (
    <>
      <path className="shape" d="M-11 -16H-3V16H-11ZM3 -16H11V16H3Z" />
      <path
        id="shaftMark"
        d="M-10 0h6M4 0h6"
        transform={`translate(0 ${Math.sin((angle * Math.PI) / 180) * 11})`}
        stroke="currentColor"
        strokeWidth={3}
      />
    </>
  )
}
export function Spindle() {
  const { bladeAngle: angle } = useFrame()
  return (
    <g id="blades" transform={`rotate(${angle})`}>
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path
            d="M-6 -5C-23 -27 -5 -43 29 -41Q7 -31 8 -6Z"
            fill="url(#steel)"
            stroke="#ddd"
            strokeWidth=".9"
          />
          <path d="M8 -6Q7 -31 29 -41Q2 -32 3 -10Z" fill="#f7f7f7" opacity=".82" />
        </g>
      ))}
      <circle r={12} fill="url(#hub)" stroke="#111" strokeWidth="2" />
      <path fill="#333" d="M-7 0l3.5 -6h7L7 0l-3.5 6h-7Z" />
      <circle r="3" fill="currentColor" />
    </g>
  )
}
const pin = (x = 0, y = 0) => <circle cx={x} cy={y} r={4.5} className="metal" />
export function CircuitView({ ui, small }: { ui: Selection; small: boolean }) {
  const layout = small ? tall : wide
  useSettings()
  const {
    circuit: { contacts, nets },
  } = useSimulation()
  function part(id: PartId, net: Net, x: number, y: number, box: number[], body: ReactNode) {
    return (
      <Unit id={id} net={net} ui={ui}>
        <g transform={`translate(${x} ${y})`}>
          <HitArea box={box} />
          {body}
        </g>
      </Unit>
    )
  }
  const text = (y: number, t: string, x = 0, cls = 'sub') => (
    <text className={cls} x={x} y={y}>
      {t}
    </text>
  )
  const tag = (y: number, t: string, x = 0) => text(y, t, x, 'mark')
  function contact(id: 'TH1' | 'S0' | 'S1' | 'S2', x: number, y: number, net: Net, name: string) {
    const closed = contacts[id]
    const actuator =
      id === 'TH1'
        ? closed
          ? 'M-11 -16h6v-9H5v9h6'
          : 'M-11 -23h6v-7H5v7h6'
        : id === 'S0'
          ? 'M0 -5V-18m-7 0h14m-7-3v-5'
          : closed
            ? 'M-12 -17H12M0 -17V0'
            : 'M-12 -27H12M0 -27V-10'
    return part(
      id,
      net,
      x,
      y,
      [-46, -58, 92, 106],
      <>
        {tag(-39, id)}
        <path className="shape" d={actuator} strokeDasharray={id === 'S0' ? '3 3' : undefined} />
        <path id={'arm-' + id} className="shape" d={closed ? 'M-24 0H24' : 'M-24 0L24 -19'} />
        {pin(-24)}
        {pin(24)}
        {text(33, name)}
      </>,
    )
  }
  const cord = small ? 143 : 231,
    r = small ? 0.84 : 1
  return (
    <g id="electric">
      {layout.zones.map(([x, end, y, title]) => (
        <Zone key={title} {...{ x, end, y, title }} />
      ))}
      {layout.wires.map(([zone, d], i) => (
        <path key={i} className="wire conductor" data-net={nets[zone]} d={d} />
      ))}
      {layout.dots.map(([x, y, zone]) => (
        <circle key={zone} className="joint" cx={x} cy={y} data-net={nets[zone]} r={4.5} />
      ))}
      <path
        className="shape conductor"
        data-net={nets.shaft}
        d={layout.shaft}
        style={{ strokeWidth: 1.8 }}
      />
      <Flow layout={layout} />
      {part(
        'V1',
        'source',
        small ? 50 : 64,
        small ? 176 : 244,
        [-48, -64, 90, 130],
        <>
          <circle className="metal" r={28} />
          <path className="shape" d="M-18 0Q-9 -22 0 0T18 0" />
          {tag(-45, 'V1', -31)}
          {text(54, 'AC', -29)}
        </>,
      )}
      {part(
        'X1',
        'inlet',
        small ? 121 : 128,
        small ? 104 : 131,
        [-23, -46, 46, cord + 60],
        <>
          {pin()}
          {pin(0, cord)}
          {tag(-29, 'X1')}
          {text(28, 'L')}
          {text(cord - 16, 'N')}
        </>,
      )}
      {part(
        'F1',
        'line',
        196,
        small ? 104 : 131,
        [-36, -46, 72, 94],
        <>
          {tag(-29, 'F1')}
          <rect x="-21" y="-8" width="42" height="16" className="metal" />
          <path className="shape" d={contacts.F1 ? 'M-21 0H21' : 'M-21 0H-8L-4 -4M4 4L8 0H21'} />
          {text(34, 'Fuse')}
        </>,
      )}
      {part(
        'C1',
        'cap',
        small ? 265 : 252,
        small ? 188 : 249,
        [-24, -28, 92, 60],
        <>
          <path className="shape" d="M-16 -5H16M-16 5H16" />
          {tag(-2, 'C1', 40)}
          {text(18, 'EMI', 44)}
        </>,
      )}
      {contact('S0', small ? 360 : 320, small ? 104 : 131, 'guard', 'Interlock')}
      {contact('S1', small ? 341 : 465, small ? 370 : 131, 'lo', 'Low')}
      {part(
        'D1',
        'diode',
        small ? 204 : 589,
        small ? 370 : 131,
        [-44, -58, 88, 106],
        <>
          {tag(-39, 'D1')}
          <g transform={small ? 'rotate(180)' : undefined}>
            <path className="shape" d="M-24 0H24M13 -16V16" />
            <path d="M-13 -15V15L13 0Z" fill="currentColor" />
          </g>
          {text(35, 'Diode')}
        </>,
      )}
      {contact('S2', small ? 258 : 526, small ? 470 : 279, 'hi', 'High')}
      {contact('TH1', small ? 121 : 732, small ? 615 : 205, 'motor', 'Thermal')}
      {part(
        'L1',
        'motor',
        small ? 145 : 737,
        small ? 722 : 362,
        [-56, -56, 112, 98],
        <>
          {tag(-37, 'L1')}
          <path
            className="shape"
            d="M-39 0h5c0-23 17-23 17 0 0-23 17-23 17 0 0-23 17-23 17 0 0-23 17-23 17 0h5"
          />
          {text(28, 'Field coil')}
        </>,
      )}
      {part(
        'M1',
        'motor',
        small ? 237 : 855,
        small ? 642 : 205,
        [-51, -92, 101, 143],
        <>
          {tag(-71, 'M1')}
          {text(-51, 'Armature')}
          <circle r="36" className="metal" />
          <rect x="-46" y="-7" width="9" height="14" className="metal" />
          <rect x="-7" y="37" width="14" height="9" className="metal" />
          <RotatingRing />
          <text y={9} style={{ font: '600 26px Geist', fill: 'currentColor' }}>
            M
          </text>
        </>,
      )}
      {part(
        'CPL1',
        'shaft',
        small ? 311 : 930,
        small ? 642 : 205,
        [-30, -52, 60, 105],
        <>
          {tag(-34, 'CPL1')}
          <Coupling />
          {text(39, 'Drive')}
        </>,
      )}
      {part(
        'B1',
        'shaft',
        small ? 406 : 1034,
        small ? 642 : 205,
        [-(r * 67 + 5), -(r * 67 + 40), r * 134 + 10, r * 134 + 78],
        <>
          {tag(-r * 67 - 21, 'B1')}
          <g transform={`scale(${r})`}>
            {Array.from({ length: 48 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${i * 7.5})`}
                d={i % 4 ? 'M0 -67v3' : 'M0 -67v6'}
                stroke={i % 4 ? '#555' : '#aaa'}
                strokeWidth="1.3"
              />
            ))}
            <circle r="55" stroke="#545454" strokeWidth="2" fill="url(#well)" />
            <circle r="51" fill="none" stroke="#777" strokeWidth=".8" />
            <Spindle />
          </g>
          {text(r * 67 + 25, 'Four blades')}
        </>,
      )}
    </g>
  )
}
