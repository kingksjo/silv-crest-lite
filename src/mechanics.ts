import type { Speed } from './circuit.ts'

// All torques and inertias are referred to the blade. Unmeasured study parameters.
export const loads = { Empty: 0, Vegetables: 0.85, Meat: 2.1, Yam: 3.4, 'Dense yam': 5.1 } as const
export type Load = keyof typeof loads
export const inertia = 0.006
export const rated = (1800 * Math.PI) / 30
export const stallSeconds = 0.5
export const drag = (omega: number) => 0.12 + 0.16 * (omega / rated) ** 2
export const profiles = {
  Low: { stall: 6.8, free: 150, idle: 32, copper: 25.55, efficiency: 0.82 },
  High: { stall: 10, free: 270, idle: 45, copper: 25.55, efficiency: 0.82 },
  BLDC: { stall: 7, free: rated, idle: 22, copper: 2, efficiency: 0.9 * 0.9 },
}
export type Profile = keyof typeof profiles
export function inputPower(p: Profile, torque: number, omega: number) {
  const motor = profiles[p]
  return motor.idle + (torque * omega) / motor.efficiency + motor.copper * torque * torque
}
export class Rotor {
  omega = 0
  torque = 0
  work = 0
  heat = 0
  temperatureRise = 0
  friction = 0
  impact = 0
  electrical = 0
  watts = 0
  limited = false
  get rpm() {
    return (this.omega * 30) / Math.PI
  }
  get stored() {
    return 0.5 * inertia * this.omega ** 2
  }
  // Solve against the interval's mean speed so T × displacement and kinetic
  // energy change agree even during acceleration. A static load cannot reverse
  // the rotor. A hard jam dissipates stored kinetic energy in the obstruction.
  step(dt: number, load: Load, speed: Speed, optimized: boolean, jammed: boolean, cap: number) {
    const profile = optimized ? 'BLDC' : speed === 1 ? 'Low' : 'High'
    const motor = profiles[profile]
    if (jammed) {
      this.impact += this.stored
      this.omega = 0
    }
    const start = this.omega,
      cut = loads[load],
      loss = drag(start)
    const resistance = cut + loss
    const requested = !speed
      ? 0
      : optimized
        ? Math.min(motor.stall, Math.max(0, resistance + (inertia * (rated - start)) / 0.12))
        : Math.max(0, motor.stall * (1 - start / motor.free))
    const end = (torque: number) =>
      jammed ? 0 : Math.max(0, start + (dt * (torque - resistance)) / inertia)
    const power = (torque: number) => inputPower(profile, torque, (start + end(torque)) * 0.5)
    this.limited = !!speed && optimized && power(requested) > cap
    let torque = requested
    if (this.limited) {
      if (cap <= motor.idle) torque = 0
      else {
        let low = 0,
          high = requested
        for (let i = 0; i < 36; i++) {
          const t = (low + high) * 0.5
          if (power(t) > cap) high = t
          else low = t
        }
        torque = low
      }
    }
    this.torque = torque
    this.watts = speed ? Math.min(power(torque), cap) : 0
    this.omega = end(torque)
    // If the shaft reaches rest inside this step, only integrate moving time.
    const moving =
      this.omega === 0 && resistance > torque
        ? Math.min(dt, (start * inertia) / (resistance - torque))
        : dt
    const distance = (start + this.omega) * 0.5 * moving
    this.work += cut * distance
    this.friction += loss * distance
    this.electrical += this.watts * dt
    const waste = this.watts * dt - torque * distance
    this.heat += waste
    // Illustrative single body. Identical assumptions isolate the effect of
    // differing drive losses. Never used to trigger a protection event.
    if (dt > 0) {
      const conductance = 1.5 + (3 * (start + this.omega)) / (2 * rated)
      const response = -Math.expm1((-dt * conductance) / 400)
      this.temperatureRise += response * (waste / (dt * conductance) - this.temperatureRise)
    }
  }
}
