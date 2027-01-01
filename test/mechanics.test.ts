import assert from 'node:assert/strict'
import test from 'node:test'
import { Simulator } from '../src/simulation.ts'
import { Session } from '../src/session.ts'
import { loads, drag, inputPower, rated } from '../src/mechanics.ts'
import { sheets, terminals } from '../src/sheets.ts'
function near(a: number, b: number, tolerance = 1e-6) {
  assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b)
}
test('Both steady operating points balance the same yam torque, with distinct drive losses', () => {
  const s = new Session()
  s.setLoad('Yam')
  s.tick(8)
  for (const sim of [s.existing, s.optimized]) {
    const m = sim.monitor.read(),
      r = sim.motor.rotor
    near(m.torque, loads.Yam + drag(r.omega))
    near(m.watts, inputPower(m.profile, m.torque, r.omega))
    const work = m.work
    sim.tick(0.5)
    near(r.work - work, loads.Yam * r.omega * 0.5)
  }
  assert.ok(s.optimized.motor.rotor.omega < rated)
  assert.notEqual(s.existing.monitor.read().rpm, s.optimized.monitor.read().rpm)
})
test('Electrical joules close against food, friction, heat, kinetic energy and jam dissipation', () => {
  const s = new Session()
  for (const dt of [1.345, 2.78, 5.324, 6.5, 4.21, 1.5]) {
    s.tick(dt)
    for (const m of [s.existing, s.optimized]) {
      const r = m.motor.rotor
      assert.ok(r.heat >= 0)
      near(m.monitor.read().wh * 3600, r.heat + r.work + r.friction + r.stored + r.impact)
      if (s.time < 3) near(r.work, 0)
    }
  }
})
test('Stall and cutoff switch voltage, shaft, current and integrated energy together at fractional steps', () => {
  for (const speed of [1, 2] as const) {
    const m = new Simulator()
    m.speed(speed)
    m.tick(1.214)
    m.fault('JAM')
    const start = m.monitor.read(),
      angle = m.getFrame().angle
    assert.equal(m.circuit.active, true)
    near(m.circuit.voltage(90), 1)
    assert.ok(start.watts > 0)
    near(start.rpm, 0)
    m.tick(0.499)
    near(m.getFrame().angle, angle)
    near(m.monitor.read().work, start.work)
    near(m.circuit.voltage(90), 1)
    m.tick(0.013)
    near(m.circuit.voltage(90), 0)
    near(m.monitor.read().amps, 0)
    near((m.monitor.read().wh - start.wh) * 3600, start.watts * 0.5)
    m.speed(2)
    assert.equal(m.circuit.active, false)
    m.fault('')
    assert.equal(m.circuit.active, false)
  }
})
test('20.1 seconds keeps existing branch energized and proposed drive inhibited', () => {
  const s = new Session()
  s.tick(20.1)
  assert.equal(s.existing.circuit.active, true)
  near(s.existing.monitor.read().watts, 2600)
  near(s.optimized.monitor.read().watts, 0)
  near(s.optimized.monitor.read().rpm, 0)
  near(s.existing.monitor.read().rpm, 0)
  s.tick(0.4)
  for (const m of [s.existing, s.optimized]) {
    near(m.circuit.voltage(90), 0)
    near(m.monitor.read().watts, 0)
    near(m.monitor.at(20.5).watts, 0)
  }
})
test('Drawing references are unique and every logical net has a peer', () => {
  const parts = sheets.flatMap((s) => s.parts)
  assert.equal(new Set(parts.map((p) => p.ref)).size, parts.length)
  for (const t of terminals)
    assert.ok(
      terminals.some((o) => o.net === t.net && o.ref !== t.ref),
      t.net,
    )
  for (const ph of ['U', 'V', 'W'])
    for (const sw of ['H', 'L']) {
      for (const start of ['P', 'D', 'G'])
        assert.equal(terminals.filter((t) => t.net === start + ph + sw).length, 2)
    }
})
test('Equal-work capture interpolates the first 5 kJ and survives coasting and a jam until reset', () => {
  const s = new Session()
  s.tick(8)
  for (const m of [s.existing, s.optimized]) assert.equal(m.motor.checkpoint, null)
  s.tick(6)
  for (const m of [s.existing, s.optimized]) {
    const mark = m.motor.checkpoint!
    assert.ok(mark.time > 9 && mark.time < 14)
    const check = new Session()
    check.tick(mark.time)
    const drive = m === s.existing ? check.existing : check.optimized
    near(drive.motor.rotor.work, 5000, 1)
    near(drive.motor.wattHours, mark.wh, 0.0005)
  }
  const checkpoint = s.existing.motor.checkpoint
  s.tick(9)
  assert.deepEqual(s.existing.motor.checkpoint, checkpoint)
  s.restart(true)
  assert.equal(s.existing.motor.checkpoint, null)
})
