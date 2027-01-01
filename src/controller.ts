import type { Controls } from './circuit.ts'
import { Rotor, type Load } from './mechanics.ts'
export { loads, type Load } from './mechanics.ts'

export const modes = { Eco: 400, Solar: 600, Inverter: 800, 'Heavy duty': 1000 } as const
export type Mode = keyof typeof modes

export const pf = 0.96
export const reduction = 4
export const supply = 220
export const apparent = (watts: number, factor = pf) => watts / factor
export const energy = (watts: number, minutes: number) => (watts * minutes) / 60
export const capacityPercent = (watts: number) => (100 * apparent(watts)) / 3500
export interface Point {
  t: number
  watts: number
  limit: number
}
export const workTarget = 5000
export class Controller {
  checkpoint: { time: number; wh: number } | null = null
  mode: Mode = 'Inverter'
  load: Load = 'Yam'
  private elapsed = 0
  private runtime = 0
  readonly rotor = new Rotor()
  readonly optimized: boolean
  constructor(optimized = true) {
    this.optimized = optimized
  }
  private ramp = 0
  private charge = 0
  private cooldown = 0
  private watts = 0
  private limit = 0
  private permitted = 0
  private points: Point[] = [{ t: 0, watts: 0, limit: 0 }]
  get inputWatts() {
    return this.watts
  }
  get wattHours() {
    return this.rotor.electrical / 3600
  }
  get ceiling() {
    return this.limit
  }
  get bladeSpeed() {
    return this.rotor.rpm
  }
  get interlocked() {
    return this.cooldown > 0 || this.charge > 0
  }
  apply(previous: Controls, s: Controls) {
    if (this.optimized && s.ac && !previous.ac) this.charge = 0.35
    if (!s.ac || s.fault === 'F1') this.charge = 0
    if (this.optimized && s.fault === 'TH1') this.cooldown = 5
    if (!s.speed || s.fault || !s.ac || !previous.speed) {
      this.ramp = 0
      this.watts = this.limit = this.permitted = 0
    }

    this.update(s, 0)
  }
  update(s: Controls, dt: number) {
    this.elapsed += dt
    this.charge = Math.max(0, this.charge - dt)
    if (s.fault !== 'TH1') this.cooldown = Math.max(0, this.cooldown - dt)
    const run = !!(
      s.speed &&
      s.ac &&
      (!s.fault || (s.fault === 'JAM' && !this.optimized)) &&
      !this.interlocked
    )
    const next = run ? Math.min(2, this.ramp + dt) : 0
    this.limit = (modes[this.mode] * next) / 2
    const old = Math.min(this.watts, this.permitted)
    this.permitted = run ? Math.min(this.limit, old + 500 * dt) : 0
    this.ramp = next > 2 - 1e-9 ? 2 : next
    if (run) this.runtime += dt
    const step = (duration: number, cap: number) =>
      this.rotor.step(
        duration,
        this.load,
        run ? s.speed : 0,
        this.optimized,
        s.fault === 'JAM',
        this.optimized ? cap : Infinity,
      )
    if (dt > 0) {
      const work = this.rotor.work,
        wh = this.wattHours
      step(dt, (old + this.permitted) / 2)
      if (!this.checkpoint && work < workTarget && this.rotor.work >= workTarget) {
        const fraction = (workTarget - work) / (this.rotor.work - work)
        this.checkpoint = {
          time: this.elapsed - (1 - fraction) * dt,
          wh: wh + (this.wattHours - wh) * fraction,
        }
      }
    }
    step(0, this.permitted)
    this.watts = this.rotor.watts
    if (!this.optimized) return
    if (this.elapsed - this.points.at(-1)!.t >= 0.04) {
      this.points.push(this.point())
      while (this.points.length > 2 && this.points[1].t < this.elapsed - 10) this.points.shift()
    }
  }
  private point() {
    return { t: this.elapsed, watts: Math.round(this.watts), limit: Math.round(this.limit) }
  }
  snapshot(s: Controls) {
    const point = this.point()
    const rpm = Math.round(this.bladeSpeed)
    const state = !s.ac
      ? 'Supply off'
      : s.fault
        ? { JAM: 'Jam locked', TH1: 'Overheat', S0: 'Lid open', F1: 'Fuse blown' }[s.fault]
        : this.charge > 0
          ? 'Precharge'
          : this.cooldown > 0
            ? 'Cooling'
            : !s.speed
              ? 'Stopped'
              : this.ramp < 2
                ? 'Soft start'
                : this.rotor.limited
                  ? 'Power limited'
                  : 'Running'
    const va = apparent(point.watts)
    return {
      ...point,
      state,
      runtime: this.runtime,
      wh: this.rotor.electrical / 3600,
      mode: this.mode,
      load: this.load,
      rpm,
      va,
      amps: va / supply,
      torque: this.rotor.torque,
      charge: this.charge,
      cooldown: this.cooldown,
      history: [...this.points, point],
    }
  }
}
export type DriveState = ReturnType<Controller['snapshot']>
