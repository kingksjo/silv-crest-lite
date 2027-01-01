import type { Controls } from './circuit.ts'

export const modes = { Eco: 400, Solar: 600, Inverter: 800, 'Heavy duty': 1000 } as const
// Representative demands for this example, not appliance measurements.
export const loads = { Empty: 95, Vegetables: 300, Meat: 550, Yam: 850, 'Dense yam': 1300 } as const
export type Mode = keyof typeof modes
export type Load = keyof typeof loads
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
export class Controller {
  mode: Mode = 'Inverter'
  load: Load = 'Yam'
  private elapsed = 0
  private runtime = 0
  private wattSeconds = 0
  private ramp = 0
  private charge = 0
  private cooldown = 0
  private watts = 0
  private limit = 0
  private rpm = 0
  private points: Point[] = [{ t: 0, watts: 0, limit: 0 }]
  get inputWatts() {
    return this.watts
  }
  get wattHours() {
    return this.wattSeconds / 3600
  }
  get ceiling() {
    return this.limit
  }
  get bladeSpeed() {
    return this.rpm
  }
  get interlocked() {
    return this.cooldown > 0 || this.charge > 0
  }
  apply(previous: Controls, s: Controls) {
    if (s.ac && !previous.ac) this.charge = 0.35
    if (!s.ac || s.fault === 'F1') this.charge = 0
    if (s.fault === 'TH1') this.cooldown = 5
    if (!s.speed || s.fault || !s.ac || !previous.speed) {
      this.ramp = 0
      this.watts = this.limit = 0
    }
    if (s.fault === 'JAM') this.rpm = 0
    this.update(s, 0)
  }
  update(s: Controls, dt: number) {
    this.elapsed += dt
    this.charge = Math.max(0, this.charge - dt)
    if (s.fault !== 'TH1') this.cooldown = Math.max(0, this.cooldown - dt)
    const run = !!(s.ac && s.speed && !s.fault && !this.interlocked)
    this.ramp = run ? Math.min(2, this.ramp + dt) : 0
    if (2 - this.ramp < 1e-8) this.ramp = 2
    const demand = loads[this.load]
    this.limit = (modes[this.mode] * this.ramp) / 2
    // Rate-limit upward commands even if the operator increases the budget mid-run.
    const before = this.watts
    this.watts = run ? Math.min(this.limit, demand, this.watts + 500 * dt) : 0
    if (run) {
      this.runtime += dt
      this.wattSeconds += 0.5 * (before + this.watts) * dt
    }
    const target = run ? (1800 * this.watts) / demand : 0
    this.rpm += (target - this.rpm) * (1 - Math.exp(-dt * (run ? 7 : 3)))
    if (!run && this.rpm < 1) this.rpm = 0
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
    const rpm = Math.round(this.rpm)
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
                : loads[this.load] > modes[this.mode]
                  ? 'Power limited'
                  : 'Running'
    const va = apparent(point.watts)
    return {
      ...point,
      state,
      runtime: this.runtime,
      wh: this.wattSeconds / 3600,
      mode: this.mode,
      load: this.load,
      rpm,
      va,
      amps: va / supply,
      torque:
        rpm > 50 && this.ramp >= 2 && Math.abs(this.rpm - (1800 * this.watts) / loads[this.load]) < 10
          ? (9.55 * this.watts * 0.8 * 0.9) / rpm
          : null,
      charge: this.charge,
      cooldown: this.cooldown,
      history: [...this.points, point],
    }
  }
}
export type DriveState = ReturnType<Controller['snapshot']>
