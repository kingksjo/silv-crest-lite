import test from 'node:test'
import assert from 'node:assert/strict'
import { Simulator } from '../src/simulation.ts'
import {
  modes,
  loads,
  energy,
  apparent,
  capacityPercent,
  type Load,
  type Mode,
} from '../src/controller.ts'
function drive() {
  const s = new Simulator(false, true)
  return { s, read: () => s.getFrame().drive! }
}
test('A cold heavy-duty start reaches the specified power ceilings at half-second intervals', () => {
  const { s, read } = drive()
  s.setMode('Heavy duty')
  s.setLoad('Dense yam')
  for (const value of [0, 250, 500, 750, 1000]) {
    assert.equal(read().limit, value)
    assert.equal(read().watts, value)
    s.tick(0.5)
  }
})
test('All four budgets bound all five loads', () => {
  for (const mode of Object.keys(modes) as Mode[]) {
    for (const load of Object.keys(loads) as Load[]) {
      const { s, read } = drive()
      s.setMode(mode)
      s.setLoad(load)
      s.tick(4)
      assert.ok(read().watts > 0 && read().watts <= modes[mode])
      assert.ok(read().rpm > 0 && read().rpm <= 1800)
      if (read().state === 'Power limited') assert.equal(read().watts, modes[mode])
      else assert.ok(Math.abs(read().rpm - 1800) < 2)
      assert.ok(read().history.every((p) => p.watts <= p.limit && p.limit <= modes[mode]))
      assert.ok(read().torque! > 0)
    }
  }
})
test('At 800 W the source sees about 833 VA, 3.79 A and 23.8% of nominal capacity at 0.96 PF', () => {
  const { s, read } = drive()
  s.tick(4)
  assert.equal(Math.round(read().va), 833)
  assert.equal(read().amps.toFixed(2), '3.79')
  assert.equal(capacityPercent(800).toFixed(1), '23.8')
  assert.equal(Math.round(apparent(1000, 0.95)), 1053)
})
test('Reducing budget acts immediately and increasing demand ramps back up', () => {
  const { s, read } = drive()
  s.tick(4)
  s.setMode('Eco')
  assert.equal(read().watts, 400)
  const rpm = read().rpm
  s.tick(1)
  assert.ok(read().rpm < rpm)
  s.setMode('Heavy duty')
  s.tick(0.1)
  assert.equal(read().watts, 450)
})
test('Faults and jam clear to a stopped state. A jam arrests the shaft immediately', () => {
  for (const f of ['JAM', 'S0', 'F1', 'TH1'] as const) {
    const { s, read } = drive()
    s.tick(3)
    s.fault(f)
    s.speed(2)
    assert.equal(read().watts, 0)
    assert.equal(s.settings.speed, 0)
    if (f === 'JAM') assert.equal(read().rpm, 0)
    s.fault('')
    if (f === 'TH1') {
      s.speed(2)
      assert.equal(read().state, 'Cooling')
    }
    s.tick(6)
    assert.equal(read().state, 'Stopped')
    s.speed(2)
    s.tick(0.5)
    assert.equal(read().watts, 200)
  }
})
test('Restoring AC precharges separately, then requires Start', () => {
  const { s, read } = drive()
  s.power()
  s.power()
  assert.equal(read().state, 'Precharge')
  s.speed(2)
  s.tick(0.5)
  assert.equal(read().state, 'Stopped')
  s.speed(2)
  s.tick(0.25)
  assert.equal(read().watts, 100)
  s.power()
  s.reset()
  assert.equal(read().state, 'Soft start')
})
test('The optimized step advances a tenth of a second and preserves history when paused', () => {
  const { s, read } = drive()
  s.step()
  assert.equal(read().watts, 40)
  const frozen = read()
  s.tick(1)
  assert.equal(read(), frozen)
  s.pause()
  s.tick(12)
  assert.ok(read().history.length < 260)
})
test('Taking twice as long can reverse the comparison', () => {
  assert.equal(energy(1500, 3), 75)
  assert.equal(energy(800, 3), 40)
  assert.equal(energy(800, 6), 80)
})
test('The Wh meter integrates the two-second ramp, excludes stops and clears on reset', () => {
  const { s, read } = drive()
  s.tick(2)
  assert.ok(Math.abs(read().wh - 800 / 3600) < 1e-7)
  s.tick(178)
  assert.ok(Math.abs(read().wh - (800 * 179) / 3600) < 1e-6)
  const total = read().wh
  s.speed(0)
  s.tick(6)
  assert.equal(read().wh, total)
  s.reset()
  assert.equal(read().wh, 0)
  assert.equal(read().runtime, 0)
})
