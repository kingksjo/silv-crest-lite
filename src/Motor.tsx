import { Stator } from './Brushless'
import { useSimulation } from './hooks'
import { useFrame } from './hooks'
import { Unit, Zone, HitArea, type Selection } from './Symbols'
import type { PartId } from './parts'
import type { ReactNode } from 'react'

const repeat = (n: number, fn: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => fn(i))
function Commutator() {
  const { angle, conducting, motor } = useFrame()
  const polarity = conducting ? (motor > 0 ? 'N' : 'S') : '–'
  const plus = conducting ? 'var(--frost)' : '#727272',
    minus = conducting ? 'var(--input)' : '#727272'
  const left = motor > 0 ? plus : minus,
    right = motor > 0 ? minus : plus
  return (
    <>
      <g id="rotorFace" transform={`rotate(${angle})`}>
        <circle r="81" fill="#414243" stroke="#aaa" strokeWidth="2" />
        {repeat(12, (i) => (
          <g key={i} transform={`rotate(${30 * i})`}>
            <path d="M-12 -76H12L8 -57H-8Z" fill="#202020" stroke="#101010" strokeWidth="1" />
            <path d="M-6 -74H6L4 -60H-4Z" fill="url(#copper)" />
          </g>
        ))}
        <circle r="54" fill="#151515" />
        {repeat(12, (i) => {
          const index = (Math.round(angle / 30) + i) % 12
          return (
            <path
              key={i}
              transform={`rotate(${30 * i})`}
              d="M-12.2 -49 A50.5 50.5 0 0 1 12.2 -49 L6 -25Q0 -27 -6 -25Z"
              fill={index === 3 ? right : index === 9 ? left : 'url(#copper)'}
            />
          )
        })}
        <circle r="24" fill="url(#steel)" />
        <path d="M-11 -7L0 -13 11 -7 11 7 0 13 -11 7Z" fill="#1f1f1f" />
        <circle r="6" fill="#b9b9b9" />
      </g>
      {repeat(2, (i) => (
        <g key={i} transform={`rotate(${180 * i})`}>
          <rect
            x="50"
            y="-13"
            width="42"
            height="26"
            fill="#313131"
            stroke="#b8b8b8"
            strokeWidth="1.5"
          />
          <path d="M56 -13v26" stroke={i ? left : right} strokeWidth="6" />
          <path
            d="M93 0h5l4 -8 6 16 6 -16 6 16 6 -16 5 8h13"
            stroke="#bcbcbc"
            fill="none"
            strokeWidth="2"
          />
          <path d="M86 -17h50v34H86" stroke="#7c7c7c" strokeWidth="2" fill="none" />
        </g>
      ))}
      <text id="north" y="-107" style={{ fill: '#101010', fontWeight: 700 }}>
        {polarity}
      </text>
      <text id="south" y="120" style={{ fill: '#101010', fontWeight: 700 }}>
        {!conducting ? '–' : polarity === 'N' ? 'S' : 'N'}
      </text>
    </>
  )
}

function Drive() {
  const { drive } = useSimulation()
  const radians = (useFrame().bladeAngle * Math.PI) / 180
  return (
    <g transform="translate(234 0)">
      <path d="M-55 67h110v58H-55Z" fill="#363636" stroke="#868686" strokeWidth="1.7" />
      <rect x="-12" y="51" width="24" height="280" rx="4" fill="url(#hub)" />
      <path d="M-54 77h34v40h-34zM20 77h34v40H20z" fill="#151515" stroke="#bebebe" strokeWidth="4" />
      {drive ? (
        <g>
          <rect x="-55" y="65" width="110" height="62" rx="6" fill="url(#steel)" />
          <text className="mark" y="101" style={{ fill: '#111' }}>
            4∶1
          </text>
        </g>
      ) : (
        [-37, 37].map((x) => <circle key={x} cx={x} cy="97" r="12" fill="url(#steel)" />)
      )}
      <rect
        x="-41"
        y="148"
        width="82"
        height="53"
        rx="6"
        fill="url(#steel)"
        stroke="#d5d5d5"
        strokeWidth="1.3"
      />
      {repeat(8, (i) => {
        const theta = radians + (i * Math.PI) / 4
        return (
          <path
            key={i}
            d="M0 153v42"
            stroke="#222"
            opacity={0.72 * Math.max(0, Math.sin(theta))}
            transform={`translate(${38 * Math.cos(theta)} 0)`}
          />
        )
      })}
      <path d="M-41 174H41" stroke="#141414" strokeWidth="3" />
      <path
        d="M-169 221L-159 324Q-158 357 -122 357H122Q158 357 159 324L169 221"
        stroke="#878787"
        strokeWidth="4"
        fill="none"
      />
      <path d="M-173 221h346" stroke="#5b5b5b" strokeWidth="5" />
      <rect x="-17" y="224" width="34" height="111" rx="6" fill="url(#hub)" />
      {repeat(4, (i) => {
        const theta = radians + (i * Math.PI) / 2,
          depth = Math.sin(theta)
        return (
          <path
            key={i}
            transform={`translate(0 ${254 + 19 * i + depth * 3}) scale(${Math.cos(theta)} 1)`}
            opacity={0.8 + depth * 0.2}
            d="M0 -4Q77 -1 137 -14Q114 1 0 6Z"
            fill="url(#steel)"
            stroke="#ccc"
            strokeWidth="1.4"
          />
        )
      })}
      <circle cy="338" r="9" fill="url(#steel)" />
    </g>
  )
}

export function MotorView({ ui, small }: { ui: Selection; small: boolean }) {
  const { drive } = useSimulation()
  function label(id: PartId, x: number, y: number, title: string, d: string) {
    return (
      <Unit ui={ui} id={id}>
        <path d={d} className="lead" />
        <g transform={`translate(${x} ${y})`}>
          <HitArea box={[-53, -26, 106, 50]} />
          <text y="-5" className="mark">
            {id}
          </text>
          <text y="15" className="sub">
            {title}
          </text>
        </g>
      </Unit>
    )
  }
  return (
    <g id="mechanical">
      <defs>
        <linearGradient id="copper">
          <stop stopColor="#575c61" />
          <stop offset=".45" stopColor="#c5ccd1" />
          <stop offset="1" stopColor="#71777f" />
        </linearGradient>
      </defs>
      <g transform={small ? '' : 'translate(41 19)'}>
        {drive ? (
          <>
            <Zone x={17} end={453} y={34} title="01   THREE-PHASE STATOR" />
            <Stator />
            {label('M2', 65, 83, 'BLDC', 'M114 86H155L176 114')}
            {label('H1', 405, 346, 'Position', 'M361 324L311 294L279 255')}
          </>
        ) : (
          <>
            {' '}
            <Zone x={17} end={453} y={34} title="01   END VIEW  /  COMMUTATOR" />
            <g transform="translate(235 213)">
              <circle r="154" fill="url(#well)" stroke="#5f5f5f" strokeWidth="3" />
              <circle r="146" stroke="#424242" fill="none" strokeWidth="5" />
              {repeat(2, (i) => (
                <g key={i} transform={`rotate(${180 * i})`}>
                  <path
                    d="M-75 -118Q0 -178 75 -118L48 -82Q0 -109 -48 -82Z"
                    fill="#3d3d3d"
                    stroke="#929292"
                    strokeWidth="2"
                  />
                  {repeat(8, (k) => (
                    <rect
                      key={k}
                      x="-56"
                      y={-134 + k * 4.8}
                      width="112"
                      height="4.6"
                      rx="2.3"
                      fill="url(#copper)"
                      stroke="#2d3235"
                      strokeWidth=".8"
                    />
                  ))}
                  <path
                    d="M-53 -88Q0 -120 53 -88L47 -75Q0 -100 -47 -75Z"
                    fill="#747474"
                    stroke="#9b9b9b"
                  />
                </g>
              ))}
              <Commutator />
            </g>
            {label('L1', 66, 84, 'Field coil', 'M115 100H144L195 108')}
            {label('M1', 401, 84, 'Armature', 'M351 100H331L287 160')}
            {label('BR1', 65, 343, 'Brushes', 'M90 319L122 288L158 225')}
            {label('K1', 405, 343, 'Copper bars', 'M368 319L318 291L269 241')}
          </>
        )}
      </g>
      {!small && <path d="M560 43V392" stroke="#444" strokeDasharray="3 6" />}
      <g transform={small ? 'translate(0 390)' : 'translate(610 19)'}>
        <Zone x={17} end={453} y={34} title="02   SIDE VIEW  /  BLADE DRIVE" />
        <Drive />
        {drive
          ? label('G1', 74, 89, 'Reduction', 'M126 90H176L196 97')
          : label('MB1', 74, 89, 'Bearing', 'M126 90H176L196 97')}
        {label('CPL1', 397, 172, 'Coupling', 'M346 172H276')}
        {label('B1', 72, 175, 'Blades', 'M94 200L145 241L207 266')}
        <text className="tiny" x="234" y="384">
          ILLUSTRATIVE ROTATION
        </text>
      </g>
    </g>
  )
}
