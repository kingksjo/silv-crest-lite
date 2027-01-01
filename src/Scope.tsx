import { useLayoutEffect, useState, useRef, type PointerEvent } from 'react'
import { useFrame, useSettings, useSimulation } from './hooks'
import { channelValue, span, voltage, rmsVoltage, type Frame } from './simulation'
import type { Speed } from './circuit'
function plot(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: Frame,
  paused: boolean,
  traceColors: string[],
) {
  const current = frame.history.at(-1)!
  const layers = frame.probe !== null ? [{ ...current, start: -Infinity }] : frame.history
  const left = frame.clock - span,
    right = frame.clock
  const px = (deg: number) => 3 + ((w - 6) * (deg - left)) / span
  const amplitude = h * 0.196
  ctx.clearRect(0, 0, w, h)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#2a2b2c'
  ctx.beginPath()
  for (let i = 0; i <= 16; i++) {
    const x = Math.round(3 + ((w - 6) * i) / 16) + 0.5
    ctx.moveTo(x, 1)
    ctx.lineTo(x, h - 1)
  }
  for (let i = 0; i <= 4; i++) {
    const y = Math.floor((i * h) / 4) + 0.5
    ctx.moveTo(2, y)
    ctx.lineTo(w - 2, y)
  }
  ctx.stroke()
  ctx.strokeStyle = '#464849'
  ctx.beginPath()
  for (const y of [0.25, 0.75]) {
    ctx.moveTo(3, y * h)
    ctx.lineTo(w - 3, y * h)
  }
  ctx.stroke()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const x = px(frame.time)
  if (paused) {
    ctx.strokeStyle = '#979ca0'
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (const [row, channel] of (['input', 'output'] as const).entries()) {
    const center = h * (row * 0.5 + 0.25)
    const y = (mode: Speed, d: number) => center - amplitude * channelValue(mode, d)
    ctx.strokeStyle = traceColors[row]
    ctx.lineWidth = row ? 2.1 : 1.8
    ctx.beginPath()
    for (let i = 0; i < layers.length; i++) {
      const mode = layers[i][channel],
        from = Math.max(left, layers[i].start),
        to = Math.min(right, layers[i + 1]?.start ?? right)
      if (to < from) continue
      ctx.lineTo(px(from), y(mode, from))
      if (mode) for (let j = Math.floor(from / 3) * 3 + 3; j < to; j += 3) ctx.lineTo(px(j), y(mode, j))
      ctx.lineTo(px(to), y(mode, to))
    }
    ctx.stroke()
    ctx.fillStyle = traceColors[row]
    ctx.beginPath()
    ctx.arc(x, y(current[channel], frame.time), 3, 0, Math.PI * 2)
    ctx.fill()
  }
}
export function Scope() {
  const sim = useSimulation()
  const { paused } = useSettings()
  const frame = useFrame()
  const [rms, setRms] = useState(false)
  const modes = frame.history.at(-1)!
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<number | null>(null)
  useLayoutEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    const styles = getComputedStyle(document.documentElement)
    const colors = ['--input', '--frost'].map((k) => styles.getPropertyValue(k).trim())
    let w = 0,
      h = 0
    function paint() {
      if (w && h) plot(ctx, w, h, sim.getFrame(), sim.settings.paused, colors)
    }
    function resize() {
      const rect = el.getBoundingClientRect(),
        dpr = Math.min(3, devicePixelRatio || 1)
      w = rect.width
      h = rect.height
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    const release = sim.subscribe(paint)
    return () => {
      observer.disconnect()
      release()
    }
  }, [sim])
  const pointer = (event: PointerEvent<HTMLInputElement>) => {
    if (event.pointerId !== drag.current) return
    const r = event.currentTarget.getBoundingClientRect()
    sim.inspect(sim.getFrame().clock - span + (span * (event.clientX - r.left - 3)) / (r.width - 6))
  }
  return (
    <section id="scope" aria-label="Voltage across the motor branch">
      <div className="row scopeHead">
        <h2>Voltage trace</h2>
        <span id="traceMode">{frame.probe !== null ? 'Probe' : paused ? 'Paused' : 'Live'}</span>
        <button
          id="rms"
          aria-pressed={rms}
          aria-label="Show steady-state RMS voltage"
          title={rms ? 'Return to instantaneous volts' : 'Show RMS volts for current settings'}
          onClick={() => setRms((v) => !v)}
        >
          RMS
        </button>
        <div className="measure">
          <span id="angle">{Math.round(frame.phase)}°</span>
          <span id="direction">{frame.direction}</span>
        </div>
      </div>
      <div className="channels">
        <div className="channelNames">
          <div>
            <b>Input</b>
            <span id="inputV">{rms ? rmsVoltage(modes.input) : voltage(frame.input)}</span>
          </div>
          <div>
            <b>Motor</b>
            <span id="reading">{rms ? rmsVoltage(modes.output) : voltage(frame.motor)}</span>
          </div>
        </div>
        <div className="graph" title="Drag to inspect a phase or use arrow keys">
          <canvas ref={canvas} id="plot" aria-hidden="true" />
          <input
            id="phase"
            aria-label="Inspect electrical phase in degrees"
            type="range"
            min="0"
            max="360"
            step="1"
            value={Math.round(frame.phase)}
            onChange={(e) => {
              if (drag.current === null) sim.inspectPhase(+e.target.value)
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return
              e.preventDefault()
              e.currentTarget.focus({ preventScroll: true })
              drag.current = e.pointerId
              e.currentTarget.setPointerCapture(e.pointerId)
              pointer(e)
            }}
            onPointerMove={pointer}
            onLostPointerCapture={() => (drag.current = null)}
          />
        </div>
        <div className="axis">
          <span>−40 ms</span>
          <span>−30</span>
          <span>−20</span>
          <span>−10</span>
          <span>Now</span>
        </div>
      </div>
    </section>
  )
}
