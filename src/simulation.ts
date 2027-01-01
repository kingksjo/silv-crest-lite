import { stallSeconds } from './mechanics.ts'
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
  private velocity = 0
  private stallLeft = 0
  readonly optimized: boolean
  motor: Controller
  private probe: number | null = null
  private history: Sample[] = []
  private listeners = new Set<() => void>()
  private reduced: boolean
  private frame: ReturnType<Simulator['snapshot']>
  monitor: Monitor
  drive?: Controller
  constructor(reduced = false, optimized = false) {
    this.optimized = optimized
    this.motor = new Controller(optimized)
    if (optimized) this.drive = this.motor
    this.reduced = reduced
    this.settings = initial(reduced)
    this.motor.apply(this.settings, this.settings)
    this.monitor = new Monitor(this.settings, this.motor)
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
    this.motor.apply(previous, this.settings)
    this.velocity = this.motor.bladeSpeed / 1800
    this.monitor.configure(this.settings)
    this.circuit = model(this.settings)
    this.record()
    this.publish()
  }
  power() {
    this.configure({ ac: !this.settings.ac, speed: 0 })
  }
  speed(speed: Speed) {
    if (
      this.settings.ac &&
      !(
        speed &&
        (this.drive?.interlocked || this.settings.fault === 'JAM' || (this.drive && this.settings.fault))
      )
    )
      this.configure({ speed })
  }
  fault(fault: Fault) {
    if (fault === 'JAM' && this.settings.fault === 'JAM') return
    this.stallLeft = fault === 'JAM' && !this.drive && this.circuit.active ? stallSeconds : 0
    const keepContact = fault && !this.drive && (fault !== 'JAM' || this.stallLeft > 0)
    this.configure({ fault, speed: keepContact ? this.settings.speed : 0 })
  }
  setMode(mode: Mode) {
    if (this.drive) {
      this.drive.mode = mode
      this.configure({})
    }
  }
  setLoad(load: Load) {
    this.motor.load = load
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
    this.motor = new Controller(this.optimized)
    if (this.optimized) this.drive = this.motor
    this.stallLeft = 0
    this.velocity = 0
    this.history = []
    this.settings = initial(this.reduced)
    this.motor.apply(this.settings, this.settings)
    this.monitor = new Monitor(this.settings, this.motor)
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
    const duration = degrees / 225
    const targetClock = this.clock + degrees
    const n = Math.max(1, Math.ceil(duration * 120 - 1e-9))
    const advanceStep = (dt: number) => {
      this.clock += dt * 225
      this.motor.update(this.settings, dt)
      this.monitor.update(dt)
      this.velocity = this.motor.bladeSpeed / 1800
      const gear = this.drive ? reduction : 1
      this.angle = (this.angle + this.velocity * dt * 190 * gear) % (360 * gear)
      this.travel = (this.travel + dt * (this.drive ? 55 : this.circuit.voltage(this.clock) * 87)) % 28.1
    }
    for (let i = 0; i < n; i++) {
      let dt = duration / n
      if (this.stallLeft > 0) {
        const before = Math.min(this.stallLeft, dt)
        advanceStep(before)
        dt -= before
        this.stallLeft -= before
        if (this.stallLeft < 1e-10) {
          this.stallLeft = 0
          // The assumed trip releases the speed contact. All electrical
          // channels and the voltage trace switch at the very same instant.
          this.settings = { ...this.settings, speed: 0 }
          this.motor.update(this.settings, 0)
          this.circuit = model(this.settings)
          this.monitor.configure(this.settings)
          this.record()
        }
      }
      if (dt > 1e-12) advanceStep(dt)
    }
    this.clock = targetClock
    while (this.history.length > 1 && this.history[1].start < this.clock - span)
      this.history = this.history.slice(1)
    this.publish()
  }
}
export type Frame = ReturnType<Simulator['getFrame']>
