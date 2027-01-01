import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { lineCurrent, lineVoltage } from './monitor'
import type { Simulator } from './simulation'
import type { Event } from './session'
import { Icon } from './Icons'
export const graphs = ['Power demand', 'Waveform', 'Energy'] as const
export type Graph = (typeof graphs)[number]
const white = '#f1f6fc',
  blue = '#90badf',
  gray = '#9299a1'
type PlotProps = {
  selection?: number | null
  measure?: (time: number | null) => void
  machines: Simulator[]
  graph: Graph
  events?: Event[]
  large: boolean
  paused: boolean
  pause: () => void
}
const tail = (n: number) => n.toFixed(2)
const fmt = (n: number) => Number(n.toFixed(2)).toString()
const stepSize = (n: number) => {
  const magnitude = 10 ** Math.floor(Math.log10(n))
  return ([1, 2, 2.5, 5, 10].find((v) => v * magnitude >= n) ?? 10) * magnitude
}
export function GraphTabs({
  graph,
  change,
  expanded,
  toggle,
}: {
  graph: Graph
  change: (g: Graph) => void
  expanded: boolean
  toggle: () => void
}) {
  return (
    <div className="graphTools">
      <div className="graphTabs" role="group" aria-label="Graph view">
        {graphs.map((g, i) => (
          <button key={g} data-graph={i} aria-pressed={graph === g} onClick={() => change(g)}>
            {g}
          </button>
        ))}
      </div>
      <button
        className="graphExpand iconButton"
        aria-label={expanded ? 'Collapse graph' : 'Expand graph'}
        title={expanded ? 'Collapse graph (Esc)' : 'Expand graph'}
        onClick={toggle}
      >
        <Icon name={expanded ? 'exit' : 'enter'} />
      </button>
    </div>
  )
}
function metrics(width: number, large: boolean) {
  const left = large ? 60 : 48,
    right = large ? 24 : 13
  return { left, w: Math.max(1, width - left - right) }
}
function domain(graph: Graph, now: number) {
  const wave = graph === 'Waveform',
    energy = graph === 'Energy'
  const maxTime = wave ? 40 : Math.max(6, now)
  const minTime = wave || energy ? 0 : Math.max(0, maxTime - 30)
  return { minTime, maxTime }
}
function paint(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: PlotProps,
  probe: number | null,
) {
  const { graph, large, machines, events } = options
  const pair = machines.length === 2,
    wave = graph === 'Waveform',
    energy = graph === 'Energy'
  const { left, w } = metrics(width, large)
  const padY = large ? 24 : 11
  const bottom = height - (large ? 32 : 23),
    high = bottom - padY
  const now = machines[0].monitor.read().t
  const { minTime, maxTime } = domain(graph, now)
  const dx = (t: number) => left + (w * (t - minTime)) / (maxTime - minTime)
  const selected = options.selection
  const phase = wave && selected != null ? 48 + selected * 225 : machines[0].getFrame().phase
  const atPhase = (ms: number) => phase + (ms - 40) * 18
  const cursorTime =
    !wave && selected != null
      ? selected >= minTime
        ? selected
        : null
      : probe === null
        ? null
        : Math.min(wave ? 40 : now, minTime + probe * (maxTime - minTime))
  const samples = machines.map((m) =>
    wave && selected != null ? m.monitor.at(selected) : m.monitor.read(),
  )
  const series = machines.map((m) => m.monitor.history(energy))
  // Keep gain stable across the repeating cutting pulses.
  const peakBound = Math.max(...samples.map((a) => a.amps)) * 2
  const maxY = wave
    ? ([4, 8, 12, 18, 24, 32, 40].find((a) => a >= peakBound) ?? Math.ceil(peakBound))
    : energy
      ? stepSize(Math.max(0.08, ...samples.map((r) => r.wh * 1.08)) / 4) * 4
      : pair
        ? 3200
        : machines[0].drive
          ? 1200
          : 3200
  const py = (v: number) => bottom - (v / maxY) * high
  const vY = (v: number) => padY + high * (0.225 - (0.19 * v) / 320)
  const iY = (i: number) => padY + high * (0.745 - (0.24 * i) / maxY)
  ctx.clearRect(0, 0, width, height)
  ctx.font = (large ? '12' : '10.5') + 'px "Liberation Mono",monospace'
  ctx.textBaseline = 'middle'
  const text = (s: string, x: number, y: number, a: CanvasTextAlign = 'left', c = gray) => {
    ctx.textAlign = a
    ctx.fillStyle = c
    ctx.fillText(s, x, y)
  }
  const line = (a: number, b: number, c: number, d: number, color = '#292b2e', dash: number[] = []) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 1
    ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.moveTo(a, b)
    ctx.lineTo(c, d)
    ctx.stroke()
    ctx.setLineDash([])
  }
  const tick = wave
    ? width < 460
      ? 10
      : 5
    : stepSize((maxTime - minTime) / Math.max(3, Math.min(10, Math.floor(w / 68))))
  const half = tick / 2
  for (let i = Math.ceil(minTime / half); i * half <= maxTime; i++) {
    const v = i * half,
      x = Math.round(dx(v)) + 0.5
    line(x, padY, x, bottom, i % 2 ? '#202124' : '#2b2d30')
    if (i % 2 === 0) {
      const value = wave ? (v === 40 ? 'Now' : v - 40 + 'ms') : fmt(v) + 's'
      text(
        value,
        x,
        bottom + (large ? 20 : 14),
        x - left < 20 ? 'left' : left + w - x < 20 ? 'right' : 'center',
      )
    }
  }
  const axis = (y: number, label: string, strong = false) => {
    line(left, y, left + w, y, strong ? '#494d52' : '#2e3033')
    text(label, left - 8, y, 'right')
  }
  if (wave) {
    axis(vY(311), '+311V')
    axis(vY(0), '0', true)
    axis(vY(-311), '−311V')
    axis(iY(maxY), '+' + maxY + 'A')
    axis(iY(0), '0', true)
    axis(iY(-maxY), '−' + maxY + 'A')
  } else {
    for (let i = 0; i <= 4; i++) {
      const y = py((i * maxY) / 4)
      axis(y, fmt((maxY * i) / 4) + (i === 4 ? (energy ? ' Wh' : ' W') : ''), !i)
    }
  }
  if (!wave && events) {
    let prev = -Infinity
    for (const ev of events) {
      if (ev.t < minTime || ev.t > maxTime) continue
      const x = dx(ev.t)
      line(x, padY, x, bottom, '#717981', [3, 5])
      if (large && x - prev > 70 && left + w - x > 68) {
        text(ev.label, x + 5, 10, 'left', '#afb6be')
        prev = x
      }
    }
  }
  function trace(points: [number, number][], color: string, dashed = false, fill = false) {
    if (!points.length) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(left - 4, 0, w + 9, bottom + 6)
    ctx.clip()
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.strokeStyle = color
    ctx.lineWidth = dashed ? 1.25 : large ? 2.35 : 1.8
    if (dashed) ctx.setLineDash([6, 5])
    ctx.stroke()
    const last = points.at(-1)!
    if (fill) {
      ctx.lineTo(last[0], bottom)
      ctx.lineTo(points[0][0], bottom)
      const grad = ctx.createLinearGradient(0, padY, 0, bottom)
      grad.addColorStop(0, color + '20')
      grad.addColorStop(1, color + '02')
      ctx.fillStyle = grad
      ctx.fill()
    }
    if (!dashed) {
      ctx.beginPath()
      ctx.arc(last[0], last[1], large ? 3.6 : 2.5, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
    ctx.restore()
  }
  const waveTrace = (fn: (deg: number) => number, y: (v: number) => number, color: string) => {
    trace(
      Array.from({ length: 481 }, (_, i) => [dx(i / 12), y(fn(atPhase(i / 12)))]),
      color,
    )
  }
  if (wave) waveTrace((deg) => lineVoltage(deg, samples[0].ac), vY, '#a1a8b2')
  const notes: string[] = []
  const pins: [number, string][] = []
  if (wave && cursorTime !== null) {
    const v = lineVoltage(atPhase(cursorTime), samples[0].ac)
    notes.push('Supply   ' + v.toFixed(1) + ' V')
    pins.push([vY(v), gray])
  }
  for (const [idx, cur] of samples.entries()) {
    const color = idx ? blue : white
    const name = cur.profile === 'BLDC' ? 'Optimized' : 'Existing'
    const history = series[idx]
    if (wave) waveTrace((deg) => lineCurrent(cur, deg), iY, color)
    else {
      const data = [...history, cur]
      trace(
        data.map((p) => [dx(p.t), py(energy ? p.wh : p.watts)]),
        color,
        false,
        true,
      )
      if (!energy && cur.profile === 'BLDC' && !pair)
        trace(
          data.map((p) => [dx(p.t), py(p.limit)]),
          blue,
          true,
        )
    }
    if (cursorTime !== null) {
      const r = wave ? cur : machines[idx].monitor.at(cursorTime)
      const v = wave ? lineCurrent(cur, atPhase(cursorTime)) : energy ? r.wh : r.watts
      pins.push([wave ? iY(v) : py(v), color])
      notes.push(
        name + '   ' + (wave ? tail(v) + ' A' : energy ? v.toFixed(3) + ' Wh' : Math.round(v) + ' W'),
      )
    }
  }
  if (cursorTime !== null) {
    const x = dx(cursorTime)
    line(x, padY, x, bottom, '#969ba2')
    for (const [y, c] of pins) {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(x, y, 3.6, 0, Math.PI * 2)
      ctx.fill()
    }
    const boxWidth = Math.min(w - 4, large ? 178 : 153),
      boxHeight = (notes.length + 1) * (large ? 21 : 16) + 12
    const bx = Math.max(
      left,
      Math.min(left + w - boxWidth, x > left + w / 2 ? x - boxWidth - 11 : x + 11),
    )
    const by = padY + Math.max(0, Math.min(bottom - padY - boxHeight, (bottom - padY - boxHeight) / 2))
    ctx.fillStyle = '#202225f5'
    ctx.strokeStyle = '#52565b'
    ctx.beginPath()
    ctx.roundRect(bx, by, boxWidth, boxHeight, 6)
    ctx.fill()
    ctx.stroke()
    text(wave ? tail(cursorTime - 40) + ' ms' : tail(cursorTime) + ' s', bx + 10, by + 14)
    notes.forEach((s, i) => text(s, bx + 10, by + 14 + (i + 1) * (large ? 21 : 16), 'left', pins[i][1]))
  }
}

export function Plot(props: PlotProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pos, setPos] = useState<number | null>(null)
  const [pinned, pin] = useState(false)
  const { paused, large, graph } = props
  const previous = useRef(paused)
  const linked = graph !== 'Waveform' && !!props.measure
  const { minTime, maxTime } = domain(graph, props.machines[0].monitor.read().t)
  const fixed = linked ? props.selection != null : pinned
  const clear = () => {
    if (linked) props.measure!(null)
    setPos(null)
    pin(false)
  }
  const setCursor = (p: number, lock: boolean) => {
    const pos = Math.min(1, Math.max(0, p))
    if (lock && linked)
      props.measure!(Math.min(props.machines[0].monitor.read().t, minTime + pos * (maxTime - minTime)))
    else if (lock) pin(true)
    setPos(pos)
  }
  useLayoutEffect(() => {
    if (!paused && previous.current) {
      setPos(null)
      pin(false)
    }
    previous.current = paused
  }, [paused])
  const [size, setSize] = useState(0)
  useLayoutEffect(() => {
    const el = canvas.current!
    const observer = new ResizeObserver(() => setSize((n) => n + 1))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const el = canvas.current!,
      w = el.clientWidth,
      h = el.clientHeight
    if (!w || !h) return
    const ratio = Math.min(devicePixelRatio || 1, 2.5)
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
    }
    const ctx = el.getContext('2d')!
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    paint(ctx, w, h, props, pos)
  }, [size, props, pos])
  const move = (e: PointerEvent<HTMLCanvasElement>, lock: boolean) => {
    const box = e.currentTarget.getBoundingClientRect(),
      { left, w } = metrics(box.width, large)
    setCursor((e.clientX - box.left - left) / w, lock)
  }
  return (
    <div className="traceCanvas">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label={graph + '. Drag to pause and measure. Arrow keys move the probe.'}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && (fixed || pos !== null)) {
            clear()
            e.preventDefault()
            e.stopPropagation()
          }
          if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault()
            e.stopPropagation()
            if (!paused) props.pause()
            const start =
              linked && props.selection != null
                ? (props.selection - minTime) / (maxTime - minTime)
                : (pos ?? 0)
            setCursor(start + (e.key === 'ArrowLeft' ? -0.01 : 0.01), true)
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          if (!paused) props.pause()
          move(e, true)
        }}
        onPointerMove={(e) => {
          if (!fixed || e.buttons) move(e, !!e.buttons)
        }}
        onPointerLeave={() => {
          if (!fixed) setPos(null)
        }}
      />
      {fixed && (
        <button className="clearProbe" onClick={clear}>
          Clear probe <Icon name="close" />
        </button>
      )}
    </div>
  )
}
