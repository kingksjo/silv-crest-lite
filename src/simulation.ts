import { Monitor } from './monitor.ts'
import { Controller, reduction, type Load, type Mode } from './controller.ts'
import { model, sin, type Controls, type Speed, type Fault } from './circuit.ts'
export type PlaybackRate = 0.5 | 1 | 2
export interface Settings extends Controls {
  paused: boolean
  rate: PlaybackRate
}
export interface Sample {
  start: number
  input: Speed
  output: Speed
}
export const span = 720
export const phaseOf = (degrees: number) => ((degrees % 360) + 360) % 360
export const channelValue = (mode: Speed, phase: number) =>
  mode === 0 ? 0 : mode === 1 ? Math.max(0, sin(phase)) : sin(phase)
// RMS over one complete ideal steady-state cycle at the selected setting.
const lineRms = 220
export function rmsVoltage(mode: Speed) {
  return (mode === 2 ? lineRms : mode === 1 ? +(lineRms / Math.SQRT2).toFixed(1) : 0) + ' V'
}
export function voltage(unit: number) {
  const v = Math.round(lineRms * Math.SQRT2 * unit)
  return (v > 0 ? '+' : '') + v + ' V'
}
const initial = (reduced: boolean): Settings => ({
  ac: true,
  speed: 1,
  fault: '',
  paused: reduced,
  rate: 1,
})

// The external store owns time. Control snapshots change only on user actions.
// Renderers subscribe to frame snapshots without coupling the model to React.
export class Simulator {
  settings: Settings
  circuit: ReturnType<typeof model>
  private clock = 48
  private angle = 0
  private travel = 0
  private velocity = 0.53
  private probe: number | null = null
  private history: Sample[] = []
  private listeners = new Set<() => void>()
  private reduced: boolean
  private frame: ReturnType<Simulator['snapshot']>
  monitor: Monitor
  drive?: Controller
  constructor(reduced = false, optimized = false) {
    if (optimized) {
      this.drive = new Controller()
      this.velocity = 0
    }
    this.reduced = reduced
    this.settings = initial(reduced)
    this.monitor = new Monitor(this.settings, this.drive)
    this.circuit = model(this.settings)
    this.record()
    this.frame = this.snapshot()
  }
  private snapshot() {
    const time = this.probe ?? this.clock,
      phase = phaseOf(time)
    const motor = this.circuit.voltage(phase),
      input = this.settings.ac ? sin(phase) : 0
    const conducting = Math.abs(motor) > 0.0001
    return {
      drive: this.drive?.snapshot(this.settings),
      bladeAngle: this.drive ? this.angle / reduction : this.angle,
      time,
      clock: this.clock,
      phase,
      probe: this.probe,
      angle: this.angle,
      velocity: this.velocity,
      travel: this.travel,
      input,
      motor,
      conducting,
      history: this.history,
      direction: !this.circuit.active
        ? 'No drive'
        : conducting
          ? motor > 0
            ? 'Positive half'
            : 'Negative half'
          : Math.abs(input) < 0.0001
            ? 'Zero crossing'
            : 'D1 blocking',
    }
  }
  private publish() {
    this.frame = this.snapshot()
    this.listeners.forEach((callback) => callback())
  }
  subscribe = (callback: () => void) => {
    this.listeners.add(callback)
    return () => {
      this.listeners.delete(callback)
    }
  }
  getFrame = () => this.frame
  getSettings = () => this.settings
  private record() {
    const input = this.settings.ac ? 2 : 0,
      output = this.circuit.active ? this.settings.speed : 0
    const prev = this.history.at(-1)
    if (prev && prev.input === input && prev.output === output) return
    if (this.settings.paused) this.history = []
    if (this.history.at(-1)?.start === this.clock) this.history = this.history.slice(0, -1)
    this.history = [
      ...this.history,
      { start: this.history.length ? this.clock : -Infinity, input, output },
    ]
  }
  private finishProbe() {
    if (this.probe === null) return
    this.clock = this.probe
    this.probe = null
    this.history = []
  }
  private configure(changes: Partial<Settings>) {
    this.finishProbe()
    const previous = this.settings
    this.settings = { ...previous, ...changes }
    this.drive?.apply(previous, this.settings)
    this.monitor.configure(this.settings)
    this.circuit = model(this.settings)
    this.record()
    this.publish()
  }
  power() {
    this.configure({ ac: !this.settings.ac, speed: 0 })
  }
  speed(speed: Speed) {
    if (this.settings.ac && !(speed && this.drive && (this.drive.interlocked || this.settings.fault)))
      this.configure({ speed })
  }
  fault(fault: Fault) {
    this.configure({ fault, speed: fault && !this.drive ? this.settings.speed : 0 })
  }
  setMode(mode: Mode) {
    if (this.drive) {
      this.drive.mode = mode
      this.configure({})
    }
  }
  setLoad(load: Load) {
    if (this.drive) this.drive.load = load
    this.monitor.load = load
    this.configure({})
  }
  rate(rate: PlaybackRate) {
    this.settings = { ...this.settings, rate }
    this.publish()
  }
  pause() {
    this.configure({ paused: !this.settings.paused })
  }
  reset() {
    this.probe = null
    this.clock = 48
    this.angle = this.travel = 0
    if (this.drive) {
      this.drive = new Controller()
    }
    this.velocity = this.drive ? 0 : 0.53
    this.history = []
    this.settings = initial(this.reduced)
    this.monitor = new Monitor(this.settings, this.drive)
    this.configure(this.settings)
  }
  inspect(d: number) {
    this.probe = Math.max(this.clock - span, Math.min(this.clock, d))
    if (!this.settings.paused) this.settings = { ...this.settings, paused: true }
    this.publish()
  }
  inspectPhase(deg: number) {
    let t = Math.floor(this.frame.time / 360) * 360 + deg
    if (t > this.clock) t -= 360
    if (t < this.clock - span) t += 360
    this.inspect(t)
  }
  step() {
    this.finishProbe()
    this.settings = { ...this.settings, paused: true }
    this.record()
    this.advance(this.drive ? 22.5 : 30)
  }
  tick(seconds: number) {
    if (!this.settings.paused && seconds > 0) this.advance(seconds * 225 * this.settings.rate)
  }
  private advance(degrees: number) {
    const n = Math.max(1, Math.ceil(degrees / 1.875)),
      dt = degrees / (n * 225)
    const target = this.circuit.active ? (this.circuit.low ? 0.53 : 1) : 0
    for (let i = 1; i <= n; i++) {
      if (this.drive) {
        this.drive.update(this.settings, dt)
        this.monitor.update(dt)
        this.velocity = this.drive.bladeSpeed / 1800
        this.angle = (this.angle + this.velocity * dt * 320) % (360 * reduction)
        this.travel = (this.travel + dt * 55) % 28.1
        continue
      }
      this.monitor.update(dt)
      const value = this.circuit.voltage(this.clock + (degrees * i) / n)
      this.travel = (this.travel + value * dt * 87) % 28.1
      this.velocity += (target - this.velocity) * (1 - Math.exp(-dt * (target ? 3.8 : 2.2)))
      if (!target && this.velocity < 0.01) this.velocity = 0
      this.angle = (this.angle + this.velocity * dt * 190) % 360
    }
    this.clock += degrees
    while (this.history.length > 1 && this.history[1].start < this.clock - span)
      this.history = this.history.slice(1)
    this.publish()
  }
}
export type Frame = ReturnType<Simulator['getFrame']>
