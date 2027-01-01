import type { ReactNode } from 'react'
import { useFrame, useSettings } from './hooks'
import { Unit, Zone, HitArea, type Selection } from './Symbols'
import { Spindle } from './Circuit'
import type { PartId } from './parts'
import type { Net } from './circuit'
import { Glyph } from './Icons'
type Props = { ui: Selection; small: boolean }
function Gear({ x, r, angle, n }: { x: number; r: number; angle: number; n: number }) {
  return (
    <g transform={`translate(${x} 0) rotate(${angle})`}>
      <circle r={r - 1.5} stroke="currentColor" strokeWidth="4" fill="#1d1f20" />
      {Array.from({ length: n }, (_, i) => (
        <rect
          key={i}
          width="3"
          height="4"
          x="-1.5"
          y={-r - 2.8}
          fill="currentColor"
          transform={`rotate(${(360 * i) / n})`}
        />
      ))}
      <circle r={r * 0.35} fill="url(#steel)" />
    </g>
  )
}
export function BrushlessCircuit({ ui, small }: Props) {
  const { drive: d, angle, travel, bladeAngle } = useFrame(),
    { fault, ac } = useSettings()
  const run = !!d?.watts,
    bus = ac && fault !== 'F1'
  const wire = (path: string, net: Net, animate = false) => (
    <>
      <path
        d={path}
        className="wire conductor"
        data-net={
          net === 'motor' || net === 'shaft'
            ? run
              ? 'drive'
              : 'idle'
            : net === 'source'
              ? run
                ? 'drive'
                : ac
                  ? 'hot'
                  : 'idle'
              : run
                ? 'drive'
                : bus
                  ? 'hot'
                  : 'idle'
        }
      />
      {run && animate && <path d={path} className="particles" style={{ strokeDashoffset: -travel }} />}
    </>
  )
  function item(id: PartId, net: Net, x: number, name: string, w: number, body: ReactNode, y = 159) {
    return (
      <Unit ui={ui} net={net} id={id}>
        <g transform={`translate(${x} ${y})`}>
          <HitArea box={[-w / 2, -85, w, 169]} />
          <text className="mark" y="-64">
            {id}
          </text>
          {body}
          <text className="sub" y="74">
            {name}
          </text>
        </g>
      </Unit>
    )
  }
  const rect = (w: number, h = 100) => (
    <rect
      x={-w / 2}
      y={-h / 2}
      width={w}
      height={h}
      fill="#101112"
      stroke="currentColor"
      strokeWidth="2.2"
      rx="4"
    />
  )
  const symbol = (id: PartId, size = 38) => (
    <g transform={`translate(${-size / 2} ${-size / 2}) scale(${size / 24})`}>
      <Glyph name={id} />
    </g>
  )
  function signal(path: string) {
    return <path d={path} className="signal" opacity={bus ? 1 : 0.42} markerEnd="url(#feedback)" />
  }
  return (
    <g className="bldc">
      <defs>
        <marker id="feedback" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
          <path d="M0 0L6 3 0 6Z" fill="var(--input)" />
        </marker>
      </defs>
      <g transform={small ? 'translate(0 13) scale(.868)' : undefined}>
        <Zone x={21} end={395} y={48} title="01   AC INPUT & PROTECTION" />
        {small && <Zone x={403} end={518} y={48} title="02   PFC" />}
        {wire('M54 132V115H98', 'source', true)}
        {wire('M142 115H325M379 115H413M413 203H54V186', 'line', true)}
        {item(
          'V1',
          'source',
          54,
          'AC',
          69,
          <>
            <circle r="27" className="metal" />
            <path className="shape" d="M-18 0q9-23 18 0t18 0" />
          </>,
        )}
        {item(
          'F1',
          'source',
          120,
          'Fuse',
          66,
          <g transform="translate(0 -44)">
            <rect className="shape" x="-22" y="-8" width="44" height="16" />
            <path className="shape" d={fault === 'F1' ? 'M-22 0h12m20 0h12' : 'M-22 0H22'} />
          </g>,
        )}
        {item(
          'RV1',
          'line',
          190,
          'MOV',
          65,
          <>
            <path className="shape" d="M0 -44V-19m0 38V44M-9 -19h18v38H-9ZM-17 24l34-48h-7" />
            {[-44, 44].map((y) => (
              <circle key={y} cy={y} r="4" fill="currentColor" />
            ))}
          </>,
        )}
        {item(
          'FL1',
          'line',
          267,
          'EMI',
          74,
          <>
            {rect(53)}
            {symbol('FL1')}
          </>,
        )}
        {item(
          'R1',
          'line',
          352,
          'Inrush',
          84,
          <g transform="translate(0 -44)">
            <path d="M-27 0h8l5-8 8 16 9-16 8 16 6-8h10M-25 0v33h9M16 33h9V0" className="shape" />
            <path d={bus && !d?.charge ? 'M-16 33H16' : 'M-16 33L14 48'} className="shape" />
          </g>,
        )}
        {item(
          'U1',
          'line',
          456,
          'Active PFC',
          102,
          <>
            {rect(86)}
            <path
              className="shape"
              d="M-42 48L42 -48M-33 -22q7-16 14 0t14 0M4 20h28M4 28h28"
              strokeWidth="2"
            />
          </>,
        )}
        {small && (
          <>
            <path className="shape" d="M499 115h15M499 203h15" />
            <text x="525" y="119">
              +
            </text>
            <text x="525" y="207">
              −
            </text>
          </>
        )}
      </g>
      <g transform={small ? 'translate(-383 260) scale(.76)' : undefined}>
        <Zone
          x={small ? 525 : 413}
          end={751}
          y={48}
          title={small ? '03   DC & DRIVE' : '02   POWER CONVERSION'}
        />
        <Zone x={769} end={1099} y={48} title={small ? '04   MOTOR & DRIVE' : '03   MOTOR & DRIVE'} />
        {small && (
          <>
            <text x="519" y="119">
              +
            </text>
            <text x="519" y="207">
              −
            </text>
          </>
        )}
        {wire(`M${small ? 530 : 499} 115H609M609 203H${small ? 530 : 499}`, 'line', true)}
        {item(
          'C2',
          'line',
          554,
          'DC bus',
          77,
          <>
            <path className="shape" d="M0 -44V-5M-16 -5H16M-16 5H16M0 5V44" />
            {[-44, 44].map((y) => (
              <circle key={y} cy={y} r="4" fill="currentColor" />
            ))}
          </>,
        )}
        {item(
          'Q1',
          'motor',
          655,
          '3φ bridge',
          108,
          <>
            {rect(92)}
            {[-26, 0, 26].map((x, i) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <path d="M0 -44v88" stroke="#777" />
                {[-21, 21].map((y) => (
                  <rect
                    key={y}
                    x="-6"
                    y={y - 11}
                    width="12"
                    height="22"
                    rx="2"
                    fill={
                      run && y * Math.sin(((angle - 120 * i) * Math.PI) / 180) < 0
                        ? 'currentColor'
                        : '#191919'
                    }
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                ))}
              </g>
            ))}
          </>,
        )}
        {['U', 'V', 'W'].map((l, i) => (
          <g key={l} transform={`translate(0 ${133 + i * 26})`}>
            <text x="723" y="-6">
              {l}
            </text>
            <path
              d="M701 0h67"
              stroke={run ? 'var(--frost)' : '#606367'}
              strokeWidth={2.6}
              opacity={run ? 0.45 + 0.55 * Math.abs(Math.sin(((angle - 120 * i) * Math.PI) / 180)) : 1}
            />
          </g>
        ))}
        {wire('M837 156H1024M837 162H1024', 'shaft')}
        {item(
          'M2',
          'motor',
          799,
          'BLDC',
          91,
          <>
            <circle className="metal" r="42" />
            <circle
              r="34"
              fill="none"
              strokeWidth="5"
              stroke="currentColor"
              strokeDasharray="13 4.8"
              transform={`rotate(${angle})`}
            />
            <text className="mark" style={{ fontSize: 25 }} y="9">
              M
            </text>
          </>,
        )}
        {item(
          'G1',
          'shaft',
          900,
          '4∶1',
          93,
          <>
            <Gear x={-23} angle={-angle} r={8} n={8} />
            <Gear x={17} angle={bladeAngle + 5.625} r={32} n={32} />
          </>,
        )}
        {item(
          'CPL1',
          'shaft',
          979,
          'Drive',
          64,
          <path d="M-13 -16h8v32h-8ZM5 -16h8v32H5Z" className="metal" />,
        )}
        {item(
          'B1',
          'shaft',
          1059,
          'Blades',
          90,
          <g transform="scale(.8)">
            <Spindle />
          </g>,
        )}
      </g>
      {!small && <Zone x={23} end={222} y={304} title="04   FEEDBACK" />}
      {small && <Zone x={18} end={123} y={533} title="05   FEEDBACK" />}
      {small && (
        <>
          {signal('M257 607V553H151V419H147V418')}
          {signal('M186 381V501H336V598')}
          {signal('M251 401H267V478H413V598')}
        </>
      )}
      <g transform={small ? 'translate(-110 411) scale(.61)' : undefined}>
        {!small && signal('M602 310H695V210')}
        {!small && signal('M749 160V272H731V307')}
        {!small && signal('M827 192H857V307')}
        {signal('M707 330H602')}
        {signal(small ? 'M863 330H805V405H649V351H602' : 'M833 330H805V405H649V351H602')}
        {signal('M439 330H496')}
        {signal('M315 330H337V266H477V308H496')}
        {(['S0', 'TH1', 'U2', 'CS1', 'H1'] as const).map((id, i) => {
          const x = [290, 415, 549, 731, small ? 887 : 857][i],
            control = id === 'U2'
          return (
            <Unit ui={ui} id={id} net="cap" key={id}>
              <g transform={`translate(${x} 330)`}>
                <HitArea box={[control ? -65 : -53, -51, control ? 130 : 106, 121]} />
                {rect(control ? 106 : 48, control ? 74 : 46)}
                {control ? (
                  <>
                    <text y="-7" className="mark">
                      MCU
                    </text>
                    <text y="17" className="sub">
                      FOC
                    </text>
                  </>
                ) : (
                  symbol(id, 29)
                )}
                <text className="mark" y={control ? 55 : 44}>
                  {id}
                </text>
                {!control && (
                  <text className="sub" y="61">
                    {['Lid', 'Thermal', '', 'Current', 'Position'][i]}
                  </text>
                )}
              </g>
            </Unit>
          )
        })}
      </g>
    </g>
  )
}
export function Stator() {
  const { angle, drive } = useFrame()
  return (
    <g transform="translate(235 213)">
      <circle r={144} fill="url(#well)" stroke="url(#steel)" strokeWidth="10" />
      {Array.from({ length: 12 }, (_, i) => {
        const v = Math.sin(((angle - Math.floor(i / 2) * 60) * Math.PI) / 180)
        return (
          <g key={i} transform={`rotate(${i * 30})`}>
            <path d="M-13 -138H13V-92H-13Z" fill="#252525" stroke="#999" />
            {Array.from({ length: 7 }, (_, k) => (
              <rect
                key={k}
                x="-19"
                y={-133 + k * 6}
                width="38"
                height="5"
                rx={2}
                fill={drive?.watts ? (v > 0 ? 'var(--frost)' : 'var(--input)') : '#888'}
                opacity={drive?.watts ? 0.3 + 0.7 * Math.abs(v) : 0.38}
              />
            ))}
            <path d="M-19 -88H19" stroke="url(#steel)" strokeWidth={6} />
          </g>
        )
      })}
      <g transform={`rotate(${angle})`}>
        <circle r={78} fill="#242527" stroke="#bbb" strokeWidth={2} />
        <path d="M-70 0A70 70 0 0 1 70 0Z" fill="url(#steel)" />
        <path d="M-70 0A70 70 0 0 0 70 0Z" fill="var(--input)" />
        <circle r="28" fill="url(#hub)" stroke="#232323" strokeWidth="4" />
        <circle r="11" fill="#222" />
        <text y="-40" style={{ fill: '#111', fontWeight: 700 }}>
          N
        </text>
        <text y="54" style={{ fill: '#111', fontWeight: 700 }}>
          S
        </text>
      </g>
    </g>
  )
}
