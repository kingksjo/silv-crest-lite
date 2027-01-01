import { useLayoutEffect, useState, useRef } from 'react'
import { sheets, terminals, csv, type Part } from './sheets'
import { Icon } from './Icons'

const symbols: Record<string, string> = {
  fuse: 'M-40 0H40M-21 -8H21V8H-21Z',
  r: 'M-40 0H-22V-8H22V8H-22V0M22 0H40',
  mov: 'M-40 0H-22V-8H22V8H-22V0M22 0H40M-28 -17H-20L20 17H28',
  cap: 'M-40 0H-5M-5 -18V18M5 -18V18M5 0H40',
  polar: 'M-40 0H-5M-5 -18V18M5 -18Q-2 0 5 18M5 0H40M-21 15h10m-5 -5v10',
  switch: 'M-40 0H-20L17 -17M20 0H40',
  coil: 'M-40 0H-28a7 10 0 0 1 14 0a7 10 0 0 1 14 0a7 10 0 0 1 14 0a7 10 0 0 1 14 0H40',
  diode: 'M-40 0H-12V-14L12 0L-12 14V0M12 -14V14M12 0H40',
  mos: 'M0 -40V-17H-10M0 40V17H-10M-10 -21V-12M-10 -5V5M-10 12V21M-17 -17V17M-40 0H-17M-10 0H0V17M-4 -3L-9 0L-4 3M0 -23H15V-6M6 -6H24M15 -6L23 7H7Z M15 7V23H0',
}
function SymbolShape({ p }: { p: Part }) {
  const { kind, name, ref, vertical } = p
  if (kind === 'ic') {
    const pins = Object.entries(p.pins)
    const n = Math.max(p.left, pins.length - p.left),
      h = n * 22 + 43
    return (
      <>
        <rect x={-91} y={-h / 2} width={182} height={h} rx="4" />
        <text className="refName" y={-h / 2 + 22}>
          {ref} · {name}
        </text>
        <path className="hair" d={'M-91 ' + (-h / 2 + 33) + 'h182'} />
        {pins.map(([pin, net], i) => {
          const a = i < p.left,
            side = a ? -1 : 1,
            y = -h / 2 + 51 + 22 * (a ? i : i - p.left)
          return (
            <g key={pin} transform={'translate(0 ' + y + ')'}>
              <path d={'M' + side * 91 + ' 0h' + side * 28} />
              <circle cx={side * 119} r="2.6" />
              <text x={side * 80} y={5} textAnchor={a ? 'start' : 'end'}>
                {pin}
              </text>
              <text className="net" x={side * 127} y={5} textAnchor={a ? 'end' : 'start'}>
                {net}
              </text>
            </g>
          )
        })}
      </>
    )
  }
  if (kind === 'inlet')
    return (
      <>
        <text className="refName" y="-124">
          {ref}
        </text>
        {[-90, 90].map((y) => (
          <g key={y} transform={'translate(0 ' + y + ')'}>
            <circle r="6" />
            <path d="M6 0H40" />
            <text x="-21" y="5">
              {y < 0 ? 'L' : 'N'}
            </text>
          </g>
        ))}
        <text transform="rotate(-90)">{name}</text>
      </>
    )
  if (['filter', 'meter', 'bridge'].includes(kind))
    return (
      <>
        <rect x="-60" y="-116" width="120" height="232" rx="6" />
        <text className="refName" y="-133">
          {ref}
        </text>
        <text y="50">{name}</text>
        {[-90, 90].map((y) => (
          <g key={y} transform={'translate(0 ' + y + ')'}>
            <text x="-42" y="5">
              {kind === 'bridge' ? '~' : y < 0 ? 'L' : 'N'}
            </text>
            <text x="42" y="5">
              {kind === 'bridge' ? (y < 0 ? '+' : '−') : y < 0 ? 'L' : 'N'}
            </text>
            {kind !== 'bridge' && <path d="M-28 0H28" />}
          </g>
        ))}
        {kind === 'bridge' ? (
          <>
            <path d="M-36 18L35 -52M6 0H35M6 8H35M-37 -30q8 -17 16 0t16 0" />
          </>
        ) : kind === 'filter' ? (
          <path d="M-35 -31h5q7 -21 15 0q7 -21 15 0q7 -21 15 0q7 -21 15 0h5M-35 -18H35M-35 -12H35M-35 1h5q7 21 15 0q7 21 15 0q7 21 15 0q7 21 15 0h5" />
        ) : (
          <>
            <circle r="29" cy="-13" />
            <text y="-7">W</text>
            {['3V3', 'BUS−', 'W_DATA'].map((net, i) => (
              <g key={net} transform={'translate(' + (i - 1) * 48 + ' 116)'}>
                <path d="M0 0V17" />
                <text className="net" x={i === 2 ? 10 : 0} y="35">
                  {net}
                </text>
              </g>
            ))}
          </>
        )}
      </>
    )
  const side = vertical || kind === 'mos'
  return (
    <>
      <path transform={vertical ? 'rotate(90)' : undefined} d={symbols[kind]} />
      {kind === 'switch' && (
        <>
          <circle cx="-20" r="3" />
          <circle cx="20" r="3" />
        </>
      )}
      <g transform={side ? 'translate(32 0)' : 'translate(0 0)'} textAnchor={side ? 'start' : 'middle'}>
        <text className="refName" y={side ? -5 : -24}>
          {ref}
        </text>
        <text y={side ? 14 : 31}>{name}</text>
      </g>
    </>
  )
}
function Drawing({
  index,
  active,
  select,
}: {
  index: number
  active?: string
  select?: (p: Part) => void
}) {
  const s = sheets[index]
  return (
    <svg className="drawing" viewBox="0 0 1380 760" aria-label={s.title} textAnchor="middle">
      <text className="sheetNo" x="38" y="36" textAnchor="start">
        E0{index + 1}
      </text>
      <text className="titleText" x="105" y="36" textAnchor="start">
        {s.title}
      </text>
      <text x="1340" y="36" textAnchor="end">
        SC8 / REV A · ENGINEERING REVIEW ONLY
      </text>
      <path className="hair" d="M35 56H1345M35 693H1345" />
      {s.wires.map((d) => (
        <path key={d} d={d} />
      ))}
      {s.dots.map(([x, y]) => (
        <circle className="junction" key={x + '-' + y} cx={x} cy={y} r="4" />
      ))}
      {s.labels.map(([x, y, t]) => (
        <text className="net" key={x + '-' + y} x={x} y={y + 4}>
          {t}
        </text>
      ))}
      {s.parts.map((p) => (
        <g
          key={p.ref}
          transform={'translate(' + p.x + ' ' + p.y + ')'}
          data-part={p.ref}
          className={active === p.ref ? 'picked' : ''}
          {...(select
            ? {
                role: 'button',
                tabIndex: 0,
                'aria-label': p.ref + ' ' + p.name,
                onClick: () => select(p),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (['Enter', ' '].includes(e.key)) {
                    e.preventDefault()
                    select(p)
                  }
                },
              }
            : {})}
        >
          <title>
            {p.ref} · {p.name}
          </title>
          {symbols[p.kind] && <rect className="hit" x="-42" y="-38" width="84" height="76" />}
          <SymbolShape p={p} />
        </g>
      ))}
      <text x="38" y="721" textAnchor="start" className="footText">
        {s.note}
      </text>
      <text x="38" y="746" textAnchor="start">
        Matching net names connect across sheets. Logical terminals only. All values are provisional. Do
        not fabricate or energize from these sheets.
      </text>
      <text x="1340" y="746" textAnchor="end">
        0{index + 1} / 04
      </text>
    </svg>
  )
}
export function Schematic({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    panel = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0),
    [zoom, setZoom] = useState(1),
    [selected, pick] = useState<Part | null>(null)
  const [net, setNet] = useState('')
  useLayoutEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  useLayoutEffect(() => {
    panel.current?.scrollTo(0, 0)
  }, [index])
  function choose(p: Part | null) {
    pick(p)
    setNet('')
  }
  function go(i: number, ref?: string) {
    setIndex(i)
    choose(sheets[i].parts.find((p) => p.ref === ref) ?? null)
    if (ref)
      requestAnimationFrame(() =>
        panel.current
          ?.querySelector('[data-part="' + ref + '"]')
          ?.scrollIntoView({ block: 'center', inline: 'center' }),
      )
  }
  return (
    <dialog ref={dialog} id="schematic" aria-label="Electrical schematic" onCancel={close}>
      <div className="sheetTop">
        <button className="iconButton" aria-label="Close schematic" onClick={close}>
          <Icon name="arrow" />
        </button>
        <h2>Electrical schematic</h2>
        <span>Optimized head · Rev A</span>
        <a
          download="SC8-terminals.csv"
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv())}
        >
          Terminal list
        </a>
        <button onClick={() => window.print()}>Print</button>
      </div>
      <div className="sheetTools">
        <div>
          {sheets.map((s, i) => (
            <button key={s.short} aria-pressed={i === index} onClick={() => go(i)}>
              <b>0{i + 1}</b>
              {s.short}
            </button>
          ))}
        </div>
        <div>
          <button aria-label="Zoom out" disabled={zoom <= 0.25} onClick={() => setZoom(zoom - 0.25)}>
            −
          </button>
          <button onClick={() => setZoom(1)}>{zoom * 100 + '%'}</button>
          <button aria-label="Zoom in" disabled={zoom >= 2.5} onClick={() => setZoom(zoom + 0.25)}>
            +
          </button>
        </div>
      </div>
      <div className="sheetScroll" ref={panel}>
        <div
          className="sheetPage"
          style={{ width: zoom * 100 + '%', '--zoom': zoom } as React.CSSProperties}
        >
          <Drawing index={index} active={selected?.ref} select={choose} />
        </div>
      </div>
      <div className="sheetInfo">
        {selected ? (
          <>
            <div>
              <b>
                {selected.ref} · {selected.name}
              </b>
              <p>{selected.detail}</p>
            </div>
            <div>
              <div className="netChoices">
                {Object.entries(selected.pins).map(([pin, n]) => (
                  <button key={pin} aria-pressed={net === n} onClick={() => setNet(n)}>
                    {pin} <strong>{n}</strong>
                  </button>
                ))}
              </div>
              {net ? (
                <div className="netChoices">
                  {terminals
                    .filter((t) => t.net === net && t.ref !== selected.ref)
                    .map((t) => (
                      <button key={t.ref + t.pin} onClick={() => go(t.sheet - 1, t.ref)}>
                        E0{t.sheet} · {t.ref} / {t.pin} ↗
                      </button>
                    ))}
                  {['L', 'N'].includes(net) && 'External AC source'}
                </div>
              ) : (
                <p>Select a terminal to follow its net.</p>
              )}
            </div>
          </>
        ) : (
          <div>
            <b>Explore the four sheets</b>
            <p>
              Select a component to inspect its terminals and follow connections. This preliminary design
              contains hazardous mains and stored DC voltages. For review only.
            </p>
          </div>
        )}
      </div>
      <div className="printPages">
        {sheets.map((s, i) => (
          <Drawing key={s.short} index={i} />
        ))}
      </div>
    </dialog>
  )
}
