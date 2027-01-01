import { Simulator, type PlaybackRate } from './simulation.ts'
import type { Load, Mode } from './controller.ts'
export const program = [
  [0, 'Empty'],
  [3, 'Yam'],
  [9, 'Dense yam'],
  [15, 'Yam'],
  [20, 'Jam'],
  [23, 'End'],
] as const
export type Event = { t: number; label: string }

// This isolated pair always receives the same duration and load boundaries.
// A single public snapshot is published only after both models have advanced.
export class Session {
  existing = new Simulator()
  optimized = new Simulator(false, true)
  time = 0
  mode: Mode = 'Inverter'
  speed: 1 | 2 = 2
  load: Load = 'Empty'
  rate: PlaybackRate = 1
  paused = false
  auto = true
  running = true
  jammed = false
  done = false
  events: Event[] = []
  private stage = 0
  private revision = 0
  private listeners = new Set<() => void>()
  constructor(reduced = false) {
    this.paused = reduced
    this.restart(true)
  }
  subscribe = (cb: () => void) => {
    this.listeners.add(cb)
    return () => {
      this.listeners.delete(cb)
    }
  }
  version = () => this.revision
  private send() {
    this.revision++
    this.listeners.forEach((fn) => fn())
  }
  private mark(label: string) {
    if (this.events.at(-1)?.t === this.time) this.events.pop()
    this.events.push({ t: this.time, label })
  }
  restart(auto: boolean) {
    this.existing.reset()
    this.optimized.reset()
    this.existing.speed(this.speed)
    this.optimized.setMode(this.mode)
    this.stage = 0
    this.time = 0
    this.done = this.jammed = false
    this.running = true
    this.auto = auto
    this.events = []
    this.applyLoad(auto ? 'Empty' : this.load)
    this.send()
  }
  private applyLoad(next: Load) {
    this.load = next
    this.existing.setLoad(next)
    this.optimized.setLoad(next)
    this.mark(next)
  }
  setLoad(next: Load) {
    if (this.jammed) return
    this.auto = this.done = false
    this.applyLoad(next)
    this.send()
  }
  setMode(mode: Mode) {
    this.mode = mode
    this.optimized.setMode(mode)
    this.send()
  }
  setSpeed(speed: 1 | 2) {
    this.speed = speed
    if (this.running) this.existing.speed(speed)
    this.send()
  }
  private block() {
    this.jammed = true
    this.running = false
    this.existing.fault('JAM')
    this.optimized.fault('JAM')
    this.mark('Jam')
  }
  jam() {
    if (!this.running && !this.jammed) return
    this.auto = this.done = false
    if (this.jammed) {
      this.existing.fault('')
      this.optimized.fault('')
      this.jammed = false
      this.mark('Cleared')
    } else this.block()
    this.send()
  }
  toggleRun() {
    if (this.jammed) return
    this.auto = this.done = false
    this.running = !this.running
    this.existing.speed(this.running ? this.speed : 0)
    this.optimized.speed(this.running ? 2 : 0)
    this.mark(this.running ? 'Start' : 'Stop')
    this.send()
  }
  setRate(rate: PlaybackRate) {
    this.rate = rate
    this.send()
  }
  pause() {
    if (this.done) {
      this.paused = false
      this.restart(true)
      return
    }
    this.paused = !this.paused
    this.send()
  }
  step() {
    if (this.done) return
    this.paused = true
    this.advance(0.1)
  }
  tick(dt: number) {
    if (!this.paused && dt > 0) this.advance(dt * this.rate)
  }
  private advance(dt: number) {
    const end = this.time + dt
    while (this.time < end - 1e-10) {
      const next = this.auto ? program[this.stage + 1] : undefined
      const until = next ? Math.min(next[0], end) : end
      const segment = until - this.time
      this.existing.tick(segment)
      this.optimized.tick(segment)
      this.time = until
      if (next && this.time >= next[0] - 1e-9) {
        this.time = next[0]
        this.stage++
        if (next[1] === 'End') {
          this.done = true
          this.paused = true
          break
        }
        if (next[1] === 'Jam') this.block()
        else this.applyLoad(next[1])
      }
    }
    this.send()
  }
}
