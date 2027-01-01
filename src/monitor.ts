import { type Load, type Controller, pf, supply } from './controller.ts'
import type { Controls } from './circuit.ts'

export type Profile = 'Low' | 'High' | 'BLDC'
export const factors = { Low: Math.SQRT1_2, High: 0.78, BLDC: pf }
export type Reading = {
  t: number
  watts: number
  rpm: number
  torque: number
  work: number
  wh: number
  amps: number
  profile: Profile
  ac: boolean
  limit: number
  load: Load
}

// An illustrative periodic line current, normalized to unit RMS. The in-phase
// coefficient equals true power factor for a sinusoidal supply, including harmonics.
export function lineCurrent(r: Reading, phase: number) {
  const theta = (phase * Math.PI) / 180
  if (r.profile === 'Low') return r.amps * 2 * Math.max(0, Math.sin(theta))
  const c = factors[r.profile],
    q = r.profile === 'High' ? 0.46 : 0.06
  const h = Math.sqrt(1 - c * c - q * q)
  return r.amps * Math.SQRT2 * (c * Math.sin(theta) - q * Math.cos(theta) - h * Math.sin(3 * theta))
}
export const lineVoltage = (phase: number, ac: boolean) =>
  ac ? supply * Math.SQRT2 * Math.sin((phase * Math.PI) / 180) : 0

export class Monitor {
  get load() {
    return this.drive.load
  }
  private t = 0
  private samples: Reading[] = []
  private compressed: Reading[] = []
  private interval = 0.1
  private last = -1
  private state: Controls
  private drive: Controller
  constructor(settings: Controls, drive: Controller) {
    this.state = settings
    this.drive = drive
    this.configure(settings)
  }
  configure(s: Controls) {
    this.state = s
    this.record(true)
  }
  update(dt: number) {
    this.t += dt
    if (dt > 0 && this.t - this.last >= 0.032) this.record(false)
  }
  private record(force: boolean) {
    const p = this.read()
    // Startup presets are applied before any time elapses.
    if (this.t === 0) {
      this.samples = []
      this.compressed = []
    }
    if (force || this.t - this.last >= 0.032) {
      this.last = this.t
      this.samples.push(p)
      if (this.samples.length > 1350) this.samples = this.samples.filter((a) => a.t >= this.t - 31)
    }
    if (!this.compressed.length || this.t - this.compressed.at(-1)!.t >= this.interval) {
      this.compressed.push(p)
      if (this.compressed.length >= 3000) {
        this.compressed = this.compressed.filter((_, i) => i % 2 === 0)
        this.interval *= 2
      }
    }
  }
  read(): Reading {
    const profile = this.drive.optimized ? 'BLDC' : this.state.speed === 1 ? 'Low' : 'High'
    return {
      t: this.t,
      load: this.load,
      watts: this.drive.inputWatts,
      rpm: this.drive.bladeSpeed,
      torque: this.drive.rotor.torque,
      work: this.drive.rotor.work,
      wh: this.drive.wattHours,
      amps: this.drive.inputWatts / (supply * factors[profile]),
      profile,
      ac: this.state.ac,
      limit: this.drive.optimized ? this.drive.ceiling : 0,
    }
  }
  at(time: number) {
    const points = time < this.samples[0].t ? this.compressed : this.samples
    const now = this.read()
    const sample = nearest(points, time + 1e-9)
    return Math.abs(now.t - time) <= Math.abs(sample.t - time) ? now : sample
  }
  history(energy: boolean) {
    return energy ? this.compressed : this.samples
  }
}

export function nearest(points: Reading[], t: number) {
  let lo = 0,
    hi = points.length
  while (lo < hi) {
    const i = (lo + hi) >> 1
    if (points[i].t <= t) lo = i + 1
    else hi = i
  }
  return lo === 0
    ? points[0]
    : lo === points.length || t - points[lo - 1].t <= points[lo].t - t
      ? points[lo - 1]
      : points[lo]
}
